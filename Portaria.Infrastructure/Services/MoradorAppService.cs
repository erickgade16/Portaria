using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.MoradorApp;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

// Dados que o morador vê no aplicativo. Tudo parte do morador logado
// (token); nenhum id de morador ou apartamento vem do aplicativo.
public class MoradorAppService
{
    private readonly PortariaDbContext _context;
    private readonly IUsuarioLogado _usuarioLogado;
    private readonly PasswordHasher<Usuario> _hasher = new();

    public MoradorAppService(
        PortariaDbContext context,
        IUsuarioLogado usuarioLogado)
    {
        _context = context;
        _usuarioLogado = usuarioLogado;
    }

    private async Task<Usuario> ObterMoradorAsync()
    {
        var morador = await _context.Usuarios
            .AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Apartamento)
            .FirstOrDefaultAsync(x => x.Id == _usuarioLogado.UsuarioId);

        if (morador is null ||
            !morador.Ativo ||
            morador.Perfil != PerfilUsuario.Morador ||
            morador.ApartamentoId is null ||
            morador.CondominioId is null)
        {
            throw new UnauthorizedAccessException();
        }

        return morador;
    }

    public async Task<MoradorPerfilResponse> ObterPerfilAsync()
    {
        var morador = await ObterMoradorAsync();

        var configuracao = await _context.ConfiguracoesCondominio
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.CondominioId == morador.CondominioId);

        return new MoradorPerfilResponse
        {
            Id = morador.Id,
            Nome = morador.Nome,
            Email = morador.Email,
            WhatsApp = morador.WhatsApp,
            NomeCondominio = morador.Condominio?.Nome,
            Bloco = morador.Apartamento?.Bloco,
            NumeroApartamento = morador.Apartamento?.Numero,
            TipoUnidade = morador.Apartamento?.Tipo,
            HorarioAbertura = configuracao?.HorarioAbertura
                ?? ConfiguracaoCondominio.HorarioAberturaPadrao,
            HorarioFechamento = configuracao?.HorarioFechamento
                ?? ConfiguracaoCondominio.HorarioFechamentoPadrao,
            ModulosDesativados =
                morador.Condominio?.ListarModulosDesativados() ?? new List<string>()
        };
    }

    // O morador altera só o próprio nome e WhatsApp. O e-mail é o login e
    // o apartamento é definido pela portaria.
    public async Task<MoradorPerfilResponse> AtualizarDadosAsync(
        AtualizarDadosMoradorRequest request)
    {
        var nome = request.Nome?.Trim() ?? string.Empty;
        var whatsApp = NormalizarWhatsApp(request.WhatsApp);

        if (nome.Length < 3 || nome.Length > 100)
        {
            throw new ArgumentException("Informe seu nome completo.");
        }

        if (whatsApp == null)
        {
            throw new ArgumentException(
                "WhatsApp inválido. Use DDD + número.");
        }

        var atual = await ObterMoradorAsync();

        // Mesma regra do cadastro: o número pode repetir dentro do mesmo
        // apartamento, mas não em outro apartamento ou na equipe.
        var mesmoNumero = await _context.Usuarios
            .AsNoTracking()
            .Where(x => x.WhatsApp == whatsApp && x.Id != atual.Id)
            .Select(x => x.ApartamentoId)
            .ToListAsync();

        if (mesmoNumero.Any(x => x != atual.ApartamentoId))
        {
            throw new InvalidOperationException(
                "Este WhatsApp já pertence a outro apartamento ou à equipe.");
        }

        var usuario = await _context.Usuarios
            .FirstAsync(x => x.Id == atual.Id);

        usuario.Nome = nome;
        usuario.WhatsApp = whatsApp;

        await _context.SaveChangesAsync();

        return await ObterPerfilAsync();
    }

    // O e-mail é o login do aplicativo. Troca só com a senha atual.
    public async Task<MoradorPerfilResponse> AlterarEmailAsync(
        AlterarEmailMoradorRequest request)
    {
        var novoEmail = request.NovoEmail?.Trim().ToLowerInvariant()
            ?? string.Empty;

        if (novoEmail.Length > 150 ||
            !System.Text.RegularExpressions.Regex.IsMatch(
                novoEmail,
                @"^[^\s@]+@[^\s@]+\.[^\s@]+$"))
        {
            throw new ArgumentException("Informe um e-mail válido.");
        }

        var atual = await ObterMoradorAsync();

        if (string.Equals(
                atual.Email,
                novoEmail,
                StringComparison.OrdinalIgnoreCase))
        {
            throw new ArgumentException(
                "O novo e-mail é igual ao atual.");
        }

        var usuario = await _context.Usuarios
            .FirstAsync(x => x.Id == atual.Id);

        var resultado = _hasher.VerifyHashedPassword(
            usuario,
            usuario.SenhaHash,
            request.SenhaAtual ?? string.Empty);

        if (resultado == PasswordVerificationResult.Failed)
        {
            throw new ArgumentException("A senha atual está incorreta.");
        }

        var emUso = await _context.Usuarios
            .AnyAsync(x => x.Id != usuario.Id && x.Email == novoEmail);

        if (emUso)
        {
            throw new InvalidOperationException(
                "Este e-mail já está em uso por outra conta.");
        }

        var pedidoPendente = await _context.SolicitacoesCadastro
            .AnyAsync(x =>
                x.Email == novoEmail &&
                x.Status == StatusSolicitacao.Pendente);

        if (pedidoPendente)
        {
            throw new InvalidOperationException(
                "Já existe um pedido de cadastro aguardando para este e-mail.");
        }

        usuario.Email = novoEmail;

        await _context.SaveChangesAsync();

        return await ObterPerfilAsync();
    }

    public async Task AlterarSenhaAsync(AlterarSenhaMoradorRequest request)
    {
        if ((request.NovaSenha ?? string.Empty).Length < 6)
        {
            throw new ArgumentException(
                "A nova senha deve ter pelo menos 6 caracteres.");
        }

        var atual = await ObterMoradorAsync();

        var usuario = await _context.Usuarios
            .FirstAsync(x => x.Id == atual.Id);

        var resultado = _hasher.VerifyHashedPassword(
            usuario,
            usuario.SenhaHash,
            request.SenhaAtual ?? string.Empty);

        if (resultado == PasswordVerificationResult.Failed)
        {
            throw new ArgumentException("A senha atual está incorreta.");
        }

        if (usuario.DeveTrocarSenha &&
            request.NovaSenha == request.SenhaAtual)
        {
            throw new ArgumentException(
                "Escolha uma senha diferente da senha provisória.");
        }

        usuario.SenhaHash = _hasher.HashPassword(usuario, request.NovaSenha);
        usuario.DeveTrocarSenha = false;

        await _context.SaveChangesAsync();
    }

    public async Task RegistrarPushAsync(string? token)
    {
        token = token?.Trim();

        if (string.IsNullOrEmpty(token) ||
            token.Length > 200 ||
            !(token.StartsWith("ExponentPushToken[") ||
              token.StartsWith("ExpoPushToken[")))
        {
            throw new ArgumentException("Token de notificação inválido.");
        }

        var morador = await ObterMoradorAsync();

        var existente = await _context.DispositivosPush
            .FirstOrDefaultAsync(x => x.Token == token);

        if (existente == null)
        {
            _context.DispositivosPush.Add(new DispositivoPush
            {
                UsuarioId = morador.Id,
                Token = token,
                DataAtualizacao = DateTime.UtcNow
            });
        }
        else
        {
            // O aparelho trocou de conta: o token passa para quem entrou.
            existente.UsuarioId = morador.Id;
            existente.DataAtualizacao = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
    }

    public async Task RemoverPushAsync(string? token)
    {
        token = token?.Trim();

        if (string.IsNullOrEmpty(token))
        {
            return;
        }

        var morador = await ObterMoradorAsync();

        var existente = await _context.DispositivosPush
            .FirstOrDefaultAsync(x =>
                x.Token == token && x.UsuarioId == morador.Id);

        if (existente != null)
        {
            _context.DispositivosPush.Remove(existente);

            await _context.SaveChangesAsync();
        }
    }

    // Guarda só os dígitos (DDD + número), sem o 55 do país.
    private static string? NormalizarWhatsApp(string? valor)
    {
        var digitos = System.Text.RegularExpressions.Regex
            .Replace(valor ?? string.Empty, @"\D", "");

        if (digitos.StartsWith("55") && digitos.Length > 11)
        {
            digitos = digitos[2..];
        }

        return digitos.Length is 10 or 11 ? digitos : null;
    }

    // Encomendas do apartamento do morador (quem mora junto vê as mesmas).
    public async Task<List<MoradorEncomendaResponse>> ListarEncomendasAsync()
    {
        var morador = await ObterMoradorAsync();

        var itens = await _context.Encomendas
            .AsNoTracking()
            .Where(x =>
                x.CondominioId == morador.CondominioId &&
                x.ApartamentoId == morador.ApartamentoId)
            .OrderByDescending(x => x.DataRecebimento)
            .Take(100)
            .Select(x => new
            {
                x.Id,
                x.Ano,
                x.Sequencial,
                x.Transportadora,
                x.CodigoRastreio,
                x.Observacao,
                x.CodigoRetirada,
                x.Status,
                NomeMorador = x.Morador.Nome,
                x.DataRecebimento,
                x.DataRetirada
            })
            .ToListAsync();

        return itens
            .Select(x => new MoradorEncomendaResponse
            {
                Id = x.Id,
                Numero = x.Sequencial > 0
                    ? $"{x.Ano}-{x.Sequencial:0000}"
                    : null,
                Transportadora = x.Transportadora,
                CodigoRastreio = x.CodigoRastreio,
                Observacao = x.Observacao,
                CodigoRetirada = x.Status == StatusEncomenda.AguardandoRetirada
                    ? x.CodigoRetirada
                    : null,
                Status = x.Status switch
                {
                    StatusEncomenda.Retirada => "Retirada",
                    StatusEncomenda.Contestada => "Contestada",
                    _ => "Aguardando"
                },
                NomeMorador = x.NomeMorador,
                DataRecebimento = x.DataRecebimento,
                DataRetirada = x.DataRetirada
            })
            .ToList();
    }

    // Avisos e comunicados que a portaria enviou para este morador, mais os
    // avisos de encomenda (chegada e lembrete) feitos em Encomendas/Paradas.
    public async Task<List<MoradorAvisoResponse>> ListarAvisosAsync()
    {
        var morador = await ObterMoradorAsync();

        var itens = await _context.AvisosMoradores
            .AsNoTracking()
            .Where(x => x.MoradorId == morador.Id)
            .OrderByDescending(x => x.DataEnvio)
            .Take(50)
            .Select(x => new
            {
                x.Id,
                x.Tipo,
                x.Descricao,
                x.Mensagem,
                x.ComunicadoId,
                NomeEnviadoPor = x.EnviadoPor.Nome,
                x.DataEnvio
            })
            .ToListAsync();

        // Só nome e tipo dos anexos; o conteúdo é baixado quando o morador abre.
        var comunicadoIds = itens
            .Where(x => x.ComunicadoId != null)
            .Select(x => x.ComunicadoId!.Value)
            .Distinct()
            .ToList();

        var anexosPorComunicado = comunicadoIds.Count == 0
            ? new Dictionary<int, List<AnexoAvisoResponse>>()
            : (await _context.ComunicadoAnexos
                    .AsNoTracking()
                    .Where(a => comunicadoIds.Contains(a.ComunicadoId))
                    .OrderBy(a => a.Ordem)
                    .Select(a => new { a.Id, a.ComunicadoId, a.Nome, a.Tipo })
                    .ToListAsync())
                .GroupBy(a => a.ComunicadoId)
                .ToDictionary(
                    g => g.Key,
                    g => g.Select(a => new AnexoAvisoResponse
                    {
                        Id = a.Id,
                        Nome = a.Nome,
                        Tipo = a.Tipo
                    }).ToList());

        var avisos = itens
            .Select(x => new MoradorAvisoResponse
            {
                Id = x.Id,
                Tipo = x.Tipo.ToString(),
                Descricao = LimparSaudacao(x.Descricao),
                Mensagem = LimparSaudacao(x.Mensagem ?? x.Descricao),
                NomeEnviadoPor = x.NomeEnviadoPor,
                DataEnvio = x.DataEnvio,
                Anexos = x.ComunicadoId != null &&
                         anexosPorComunicado.TryGetValue(
                             x.ComunicadoId.Value, out var lista)
                    ? lista
                    : new List<AnexoAvisoResponse>()
            })
            .ToList();

        var notificacoes = await _context.Notificacoes
            .AsNoTracking()
            .Where(n =>
                // Avisos de encomenda valem para quem mora na unidade.
                n.Encomenda.ApartamentoId == morador.ApartamentoId &&
                n.DataEnvio != null &&
                (n.Status == StatusNotificacao.Enviada ||
                 n.Status == StatusNotificacao.Confirmada) &&
                (n.Tipo == TipoNotificacao.EncomendaRecebida ||
                 n.Tipo == TipoNotificacao.Lembrete) &&
                n.Encomenda.CondominioId == morador.CondominioId)
            .OrderByDescending(n => n.DataEnvio)
            .Take(50)
            .Select(n => new
            {
                n.Id,
                n.Tipo,
                n.DataEnvio,
                n.Encomenda.Transportadora
            })
            .ToListAsync();

        avisos.AddRange(notificacoes.Select(n =>
        {
            var origem = string.IsNullOrWhiteSpace(n.Transportadora)
                ? string.Empty
                : $" ({n.Transportadora.Trim()})";

            return new MoradorAvisoResponse
            {
                // Negativo para não colidir com o id dos avisos rápidos.
                Id = -n.Id,
                Tipo = "Encomenda",
                Descricao = n.Tipo == TipoNotificacao.Lembrete
                    ? $"Lembrete: sua encomenda{origem} continua aguardando retirada na portaria."
                    : $"Chegou uma encomenda{origem} para você na portaria.",
                DataEnvio = n.DataEnvio!.Value
            };
        }));

        return avisos
            .OrderByDescending(x => x.DataEnvio)
            .Take(50)
            .ToList();
    }

    // Conteúdo de um anexo, só para o morador que recebeu o comunicado.
    public async Task<AnexoArquivoResponse?> ObterAnexoAsync(int anexoId)
    {
        var morador = await ObterMoradorAsync();

        var anexo = await _context.ComunicadoAnexos
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == anexoId);

        if (anexo == null)
        {
            return null;
        }

        var recebeu = await _context.AvisosMoradores
            .AsNoTracking()
            .AnyAsync(x =>
                x.MoradorId == morador.Id &&
                x.ComunicadoId == anexo.ComunicadoId);

        if (!recebeu)
        {
            return null;
        }

        return new AnexoArquivoResponse
        {
            Nome = anexo.Nome,
            Tipo = anexo.Tipo,
            Base64 = Convert.ToBase64String(anexo.Conteudo)
        };
    }

    // Comunicados antigos foram guardados como "Olá, ! Aviso...".
    private static string? LimparSaudacao(string? texto)
    {
        return texto == null
            ? null
            : System.Text.RegularExpressions.Regex.Replace(
                texto,
                @"^\s*(?:ol[aá]|oi)[,\s]*!\s*",
                "",
                System.Text.RegularExpressions.RegexOptions.IgnoreCase);
    }
}
