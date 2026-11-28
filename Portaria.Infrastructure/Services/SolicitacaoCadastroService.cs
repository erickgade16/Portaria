using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.Solicitacoes;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

// Acesso do morador ao aplicativo: pedido de cadastro (aprovado pela
// portaria) e redefinição de senha.
public class SolicitacaoCadastroService
{
    private const int TamanhoMinimoSenha = 6;

    private readonly PortariaDbContext _context;
    private readonly IUsuarioLogado _usuarioLogado;
    private readonly PasswordHasher<Usuario> _hasher = new();

    public SolicitacaoCadastroService(
        PortariaDbContext context,
        IUsuarioLogado usuarioLogado)
    {
        _context = context;
        _usuarioLogado = usuarioLogado;
    }

    private bool EhSuperAdmin =>
        _usuarioLogado.Perfil == nameof(PerfilUsuario.SuperAdmin);

    private bool TemAcesso(int condominioId) =>
        EhSuperAdmin || _usuarioLogado.CondominioId == condominioId;

    // ----- Público (sem login) -----

    private static string? Limpar(string? valor) =>
        string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();

    // Confere se existe um condomínio ativo nesse endereço.
    public async Task<CondominioEncontradoResponse?> BuscarCondominioAsync(
        BuscarCondominioRequest request)
    {
        var condominio = await LocalizarCondominioAsync(
            request.Endereco,
            request.Numero,
            request.Cidade);

        return condominio == null
            ? null
            : new CondominioEncontradoResponse
            {
                Nome = condominio.Nome,
                TipoUnidade = condominio.Tipo.UnidadePadrao()
            };
    }

    private async Task<Condominio?> LocalizarCondominioAsync(
        string? endereco,
        string? numero,
        string? cidade)
    {
        var rua = NormalizarEndereco(endereco);
        var num = NormalizarTexto(numero);
        var cid = NormalizarTexto(cidade);

        if (rua.Length == 0 || num.Length == 0 || cid.Length == 0)
        {
            return null;
        }

        var ativos = await _context.Condominios
            .AsNoTracking()
            .Where(x => x.Ativo)
            .ToListAsync();

        var achados = ativos
            .Where(x =>
                NormalizarEndereco(x.Endereco) == rua &&
                NormalizarTexto(x.Numero) == num &&
                NormalizarTexto(x.Cidade) == cid)
            .ToList();

        return achados.Count == 1 ? achados[0] : null;
    }

    // Minúsculas, sem acento nem pontuação.
    private static string NormalizarTexto(string? valor)
    {
        var decomposto = (valor ?? string.Empty)
            .Trim()
            .ToLowerInvariant()
            .Normalize(System.Text.NormalizationForm.FormD);

        var limpo = new System.Text.StringBuilder();

        foreach (var c in decomposto)
        {
            if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) ==
                System.Globalization.UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            limpo.Append(char.IsLetterOrDigit(c) ? c : ' ');
        }

        return Regex.Replace(limpo.ToString(), @"\s+", " ").Trim();
    }

    // Também ignora o tipo da via: "Rua das Flores" = "R. das Flores".
    private static string NormalizarEndereco(string? valor)
    {
        var texto = NormalizarTexto(valor);

        return Regex.Replace(
            texto,
            @"^(rua|r|avenida|av|alameda|al|travessa|tv|praca|pca|estrada|est|rodovia|rod)\s+",
            "");
    }

    public async Task CriarAsync(CriarSolicitacaoRequest request)
    {
        var nome = request.Nome?.Trim() ?? string.Empty;
        var email = request.Email?.Trim() ?? string.Empty;
        var whatsApp = NormalizarWhatsApp(request.WhatsApp);
        var bloco = string.IsNullOrWhiteSpace(request.Bloco)
            ? null
            : request.Bloco.Trim();
        var numero = request.NumeroApartamento?.Trim() ?? string.Empty;

        if (nome.Length < 3 || nome.Length > 100)
        {
            throw new ArgumentException("Informe seu nome completo.");
        }

        if (email.Length > 150 ||
            !Regex.IsMatch(email, @"^[^\s@]+@[^\s@]+\.[^\s@]+$"))
        {
            throw new ArgumentException("Informe um e-mail válido.");
        }

        if (whatsApp == null)
        {
            throw new ArgumentException(
                "Informe um WhatsApp válido, com DDD.");
        }

        if (numero.Length == 0 || numero.Length > 20 ||
            (bloco?.Length ?? 0) > 20)
        {
            throw new ArgumentException("Informe o bloco e o apartamento.");
        }

        if ((request.Senha ?? string.Empty).Length < TamanhoMinimoSenha)
        {
            throw new ArgumentException(
                $"A senha deve ter pelo menos {TamanhoMinimoSenha} caracteres.");
        }

        var condominio = await LocalizarCondominioAsync(
            request.EnderecoCondominio,
            request.NumeroCondominio,
            request.CidadeCondominio);

        if (condominio == null)
        {
            throw new ArgumentException(
                "Condomínio não encontrado. Confira o endereço, o número e a cidade.");
        }

        if (await _context.Usuarios.AnyAsync(x => x.Email == email))
        {
            throw new InvalidOperationException(
                "Já existe um cadastro com este e-mail. " +
                "Se esqueceu a senha, use \"Esqueci minha senha\".");
        }

        var emailMinusculo = email.ToLower();

        var pendentes = await _context.SolicitacoesCadastro
            .Where(x => x.Status == StatusSolicitacao.Pendente &&
                        (x.Email.ToLower() == emailMinusculo ||
                         x.WhatsApp == whatsApp))
            .Select(x => new { x.Email, x.WhatsApp })
            .ToListAsync();

        if (pendentes.Any(x => x.Email.ToLower() == emailMinusculo))
        {
            throw new InvalidOperationException(
                "Já existe uma solicitação aguardando aprovação da portaria para este e-mail.");
        }

        if (pendentes.Count > 0)
        {
            throw new InvalidOperationException(
                "Já existe uma solicitação aguardando aprovação da portaria para este WhatsApp.");
        }

        _context.SolicitacoesCadastro.Add(new SolicitacaoCadastro
        {
            CondominioId = condominio.Id,
            Nome = nome,
            Email = email,
            WhatsApp = whatsApp,
            Bloco = bloco,
            NumeroApartamento = numero,
            Andar = Limpar(request.Andar),
            Lote = Limpar(request.Lote),
            Ocupante = Limpar(request.Ocupante),
            NomeLoja = Limpar(request.NomeLoja),
            SenhaHash = _hasher.HashPassword(new Usuario(), request.Senha!),
            Status = StatusSolicitacao.Pendente,
            DataSolicitacao = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
    }

    public async Task RedefinirSenhaAsync(RedefinirSenhaMoradorRequest request)
    {
        var mensagem =
            "Não foi possível redefinir a senha. Confira o e-mail e o WhatsApp informados.";

        var email = request.Email?.Trim() ?? string.Empty;
        var whatsApp = NormalizarWhatsApp(request.WhatsApp);

        if ((request.NovaSenha ?? string.Empty).Length < TamanhoMinimoSenha)
        {
            throw new ArgumentException(
                $"A senha deve ter pelo menos {TamanhoMinimoSenha} caracteres.");
        }

        if (email.Length == 0 || whatsApp == null)
        {
            throw new ArgumentException(mensagem);
        }

        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(x => x.Email == email);

        if (usuario == null ||
            !usuario.Ativo ||
            usuario.Perfil != PerfilUsuario.Morador ||
            NormalizarWhatsApp(usuario.WhatsApp) != whatsApp)
        {
            throw new ArgumentException(mensagem);
        }

        usuario.SenhaHash = _hasher.HashPassword(usuario, request.NovaSenha!);

        await _context.SaveChangesAsync();
    }

    // ----- Portaria -----

    public async Task<List<SolicitacaoResponse>> ListarAsync(
        StatusSolicitacao? status)
    {
        var consulta = _context.SolicitacoesCadastro
            .AsNoTracking()
            .Include(x => x.Condominio)
            .AsQueryable();

        if (!EhSuperAdmin)
        {
            var condominioId = _usuarioLogado.CondominioId;

            consulta = consulta.Where(x => x.CondominioId == condominioId);
        }

        if (status.HasValue)
        {
            consulta = consulta.Where(x => x.Status == status.Value);
        }

        var itens = await consulta
            .OrderByDescending(x => x.DataSolicitacao)
            .ToListAsync();

        return itens.Select(Mapear).ToList();
    }

    public async Task<SolicitacaoResponse?> AprovarAsync(int id)
    {
        var solicitacao = await ObterPendenteAsync(id);

        if (solicitacao == null)
        {
            return null;
        }

        if (await _context.Usuarios.AnyAsync(x => x.Email == solicitacao.Email))
        {
            throw new InvalidOperationException(
                "Já existe um usuário com este e-mail.");
        }

        var apartamento = await _context.Apartamentos.FirstOrDefaultAsync(x =>
            x.CondominioId == solicitacao.CondominioId &&
            x.Numero == solicitacao.NumeroApartamento &&
            x.Bloco == solicitacao.Bloco);

        if (apartamento != null && !apartamento.Ativo)
        {
            throw new InvalidOperationException(
                "O apartamento está inativo. Ative-o na tela de Apartamentos.");
        }

        // O mesmo WhatsApp só pode repetir dentro do mesmo apartamento.
        var conflito = await _context.Usuarios.AnyAsync(x =>
            x.WhatsApp == solicitacao.WhatsApp &&
            (apartamento == null || x.ApartamentoId != apartamento.Id));

        if (conflito)
        {
            throw new InvalidOperationException(
                "Este WhatsApp já pertence a um usuário de outro apartamento ou da equipe.");
        }

        apartamento ??= new Apartamento
        {
            CondominioId = solicitacao.CondominioId,
            Bloco = solicitacao.Bloco,
            Numero = solicitacao.NumeroApartamento,
            Tipo = (solicitacao.Condominio?.Tipo ?? TipoCondominio.Residencial)
                .UnidadePadrao(),
            Andar = solicitacao.Andar,
            Lote = solicitacao.Lote,
            Ocupante = solicitacao.Ocupante,
            NomeLoja = solicitacao.NomeLoja,
            Ativo = true
        };

        _context.Usuarios.Add(new Usuario
        {
            CondominioId = solicitacao.CondominioId,
            Apartamento = apartamento,
            Nome = solicitacao.Nome,
            Email = solicitacao.Email,
            WhatsApp = solicitacao.WhatsApp,
            SenhaHash = solicitacao.SenhaHash,
            Perfil = PerfilUsuario.Morador,
            Ativo = true,
            DataCadastro = DateTime.UtcNow
        });

        solicitacao.Status = StatusSolicitacao.Aprovada;
        solicitacao.DataResposta = DateTime.UtcNow;
        solicitacao.RespondidaPorId = _usuarioLogado.UsuarioId;

        await _context.SaveChangesAsync();

        return Mapear(solicitacao);
    }

    public async Task<SolicitacaoResponse?> RecusarAsync(
        int id,
        string? motivo)
    {
        var solicitacao = await ObterPendenteAsync(id);

        if (solicitacao == null)
        {
            return null;
        }

        var texto = string.IsNullOrWhiteSpace(motivo) ? null : motivo.Trim();

        if ((texto?.Length ?? 0) > 200)
        {
            throw new ArgumentException(
                "O motivo deve ter no máximo 200 caracteres.");
        }

        solicitacao.Status = StatusSolicitacao.Recusada;
        solicitacao.Motivo = texto;
        solicitacao.DataResposta = DateTime.UtcNow;
        solicitacao.RespondidaPorId = _usuarioLogado.UsuarioId;

        await _context.SaveChangesAsync();

        return Mapear(solicitacao);
    }

    private async Task<SolicitacaoCadastro?> ObterPendenteAsync(int id)
    {
        var solicitacao = await _context.SolicitacoesCadastro
            .Include(x => x.Condominio)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (solicitacao == null || !TemAcesso(solicitacao.CondominioId))
        {
            return null;
        }

        if (solicitacao.Status != StatusSolicitacao.Pendente)
        {
            throw new InvalidOperationException(
                "Esta solicitação já foi respondida.");
        }

        return solicitacao;
    }

    private static SolicitacaoResponse Mapear(SolicitacaoCadastro x) => new()
    {
        Id = x.Id,
        CondominioId = x.CondominioId,
        CondominioNome = x.Condominio?.Nome ?? string.Empty,
        Nome = x.Nome,
        Email = x.Email,
        WhatsApp = x.WhatsApp,
        Bloco = x.Bloco,
        NumeroApartamento = x.NumeroApartamento,
        Andar = x.Andar,
        Lote = x.Lote,
        Ocupante = x.Ocupante,
        NomeLoja = x.NomeLoja,
        TipoUnidade = (x.Condominio?.Tipo ?? TipoCondominio.Residencial)
            .UnidadePadrao(),
        Status = x.Status.ToString(),
        DataSolicitacao = x.DataSolicitacao,
        DataResposta = x.DataResposta,
        Motivo = x.Motivo
    };

    // Só os dígitos, sem o 55: 10 ou 11 números.
    private static string? NormalizarWhatsApp(string? valor)
    {
        var digitos = Regex.Replace(valor ?? string.Empty, @"\D", "");

        if (digitos.StartsWith("55") && digitos.Length > 11)
        {
            digitos = digitos[2..];
        }

        return digitos.Length is 10 or 11 ? digitos : null;
    }
}
