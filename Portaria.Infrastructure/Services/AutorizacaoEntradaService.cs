using Portaria.Application.DTO.Autorizacoes;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Services;

public class AutorizacaoEntradaService
{
    private const int DiasDeHistorico = 30;
    private const int MaximoDiasDeValidade = 90;

    private readonly IAutorizacaoEntradaRepository _repository;
    private readonly IUsuarioRepository _usuarios;
    private readonly IUsuarioLogado _usuarioLogado;

    public AutorizacaoEntradaService(
        IAutorizacaoEntradaRepository repository,
        IUsuarioRepository usuarios,
        IUsuarioLogado usuarioLogado)
    {
        _repository = repository;
        _usuarios = usuarios;
        _usuarioLogado = usuarioLogado;
    }

    private bool EhSuperAdmin =>
        _usuarioLogado.Perfil == nameof(PerfilUsuario.SuperAdmin);

    private bool TemAcesso(int condominioId) =>
        EhSuperAdmin || _usuarioLogado.CondominioId == condominioId;

    // Data de hoje no horário de Brasília.
    private static DateTime Hoje => DateTime.UtcNow.AddHours(-3).Date;

    public async Task<List<AutorizacaoResponse>> ListarAsync()
    {
        var hoje = Hoje;

        var itens = await _repository.ListarAsync(
            EhSuperAdmin ? null : _usuarioLogado.CondominioId,
            hoje.AddDays(-DiasDeHistorico));

        return itens.Select(x => Mapear(x, hoje)).ToList();
    }

    public async Task<AutorizacaoResponse> CriarAsync(
        CriarAutorizacaoRequest request)
    {
        if (request.MoradorId <= 0)
        {
            throw new ArgumentException("O morador é obrigatório.");
        }

        var nome = request.NomeVisitante?.Trim() ?? string.Empty;

        if (nome.Length < 2 || nome.Length > 100)
        {
            throw new ArgumentException(
                "Informe o nome do visitante (2 a 100 caracteres).");
        }

        if (!Enum.IsDefined(typeof(TipoAutorizacao), request.Tipo))
        {
            throw new ArgumentException("Tipo de autorização inválido.");
        }

        var documento = string.IsNullOrWhiteSpace(request.Documento)
            ? null
            : request.Documento.Trim();

        var observacao = string.IsNullOrWhiteSpace(request.Observacao)
            ? null
            : request.Observacao.Trim();

        if ((documento?.Length ?? 0) > 30)
        {
            throw new ArgumentException(
                "O documento deve ter no máximo 30 caracteres.");
        }

        if ((observacao?.Length ?? 0) > 200)
        {
            throw new ArgumentException(
                "A observação deve ter no máximo 200 caracteres.");
        }

        var hoje = Hoje;
        var validaDe = (request.ValidaDe ?? hoje).Date;
        var validaAte = (request.ValidaAte ?? validaDe).Date;

        if (validaAte < validaDe)
        {
            throw new ArgumentException(
                "A data final não pode ser antes da inicial.");
        }

        if (validaAte < hoje)
        {
            throw new ArgumentException(
                "A autorização não pode terminar antes de hoje.");
        }

        if ((validaAte - validaDe).Days > MaximoDiasDeValidade)
        {
            throw new ArgumentException(
                $"A validade pode ter no máximo {MaximoDiasDeValidade} dias.");
        }

        var morador = await _usuarios.ObterPorIdAsync(request.MoradorId);

        if (morador == null ||
            !morador.Ativo ||
            morador.Perfil != PerfilUsuario.Morador ||
            morador.CondominioId == null ||
            morador.ApartamentoId == null ||
            !TemAcesso(morador.CondominioId.Value))
        {
            throw new ArgumentException("Morador inválido.");
        }

        var autorizacao = new AutorizacaoEntrada
        {
            CondominioId = morador.CondominioId.Value,
            ApartamentoId = morador.ApartamentoId.Value,
            MoradorId = morador.Id,
            RegistradaPorId = _usuarioLogado.UsuarioId,
            NomeVisitante = nome,
            Documento = documento,
            Tipo = request.Tipo,
            ValidaDe = validaDe,
            ValidaAte = validaAte,
            Observacao = observacao,
            Status = StatusAutorizacao.Aguardando,
            DataRegistro = DateTime.UtcNow
        };

        await _repository.AdicionarAsync(autorizacao);

        return await ObterRespostaAsync(autorizacao.Id);
    }

    public async Task<AutorizacaoResponse?> RegistrarEntradaAsync(int id)
    {
        var autorizacao = await _repository.ObterPorIdAsync(id);

        if (autorizacao == null || !TemAcesso(autorizacao.CondominioId))
        {
            return null;
        }

        if (autorizacao.Status != StatusAutorizacao.Aguardando)
        {
            throw new InvalidOperationException(
                "Esta autorização não está mais aguardando.");
        }

        var hoje = Hoje;

        if (hoje < autorizacao.ValidaDe.Date)
        {
            throw new InvalidOperationException(
                "Esta autorização ainda não começou a valer.");
        }

        if (hoje > autorizacao.ValidaAte.Date)
        {
            throw new InvalidOperationException(
                "Esta autorização está vencida.");
        }

        autorizacao.Status = StatusAutorizacao.EntradaRegistrada;
        autorizacao.DataEntrada = DateTime.UtcNow;

        await _repository.SalvarAsync();

        return Mapear(autorizacao, hoje);
    }

    public async Task<AutorizacaoResponse?> CancelarAsync(int id)
    {
        var autorizacao = await _repository.ObterPorIdAsync(id);

        if (autorizacao == null || !TemAcesso(autorizacao.CondominioId))
        {
            return null;
        }

        if (autorizacao.Status != StatusAutorizacao.Aguardando)
        {
            throw new InvalidOperationException(
                "Só é possível cancelar uma autorização que ainda aguarda.");
        }

        autorizacao.Status = StatusAutorizacao.Cancelada;

        await _repository.SalvarAsync();

        return Mapear(autorizacao, Hoje);
    }

    // ---- Aplicativo do morador: sempre limitado ao apartamento dele ----

    private async Task<Usuario> ObterMoradorLogadoAsync()
    {
        var morador = await _usuarios.ObterPorIdAsync(_usuarioLogado.UsuarioId);

        if (morador == null ||
            !morador.Ativo ||
            morador.Perfil != PerfilUsuario.Morador ||
            morador.ApartamentoId == null ||
            morador.CondominioId == null)
        {
            throw new InvalidOperationException("Morador inválido.");
        }

        return morador;
    }

    public async Task<List<AutorizacaoResponse>> ListarDoMoradorAsync()
    {
        var morador = await ObterMoradorLogadoAsync();
        var hoje = Hoje;

        var itens = await _repository.ListarAsync(
            morador.CondominioId,
            hoje.AddDays(-DiasDeHistorico));

        return itens
            .Where(x => x.ApartamentoId == morador.ApartamentoId)
            .Select(x => Mapear(x, hoje))
            .ToList();
    }

    // O morador é sempre quem está logado; o app não escolhe o morador.
    public Task<AutorizacaoResponse> CriarComoMoradorAsync(
        CriarAutorizacaoRequest request)
    {
        request.MoradorId = _usuarioLogado.UsuarioId;

        return CriarAsync(request);
    }

    public async Task<AutorizacaoResponse?> CancelarComoMoradorAsync(int id)
    {
        var morador = await ObterMoradorLogadoAsync();

        var autorizacao = await _repository.ObterParaLeituraAsync(id);

        if (autorizacao == null ||
            autorizacao.ApartamentoId != morador.ApartamentoId)
        {
            return null;
        }

        return await CancelarAsync(id);
    }

    private async Task<AutorizacaoResponse> ObterRespostaAsync(int id)
    {
        var autorizacao = await _repository.ObterParaLeituraAsync(id);

        if (autorizacao == null)
        {
            throw new InvalidOperationException(
                "Não foi possível consultar a autorização criada.");
        }

        return Mapear(autorizacao, Hoje);
    }

    private static AutorizacaoResponse Mapear(
        AutorizacaoEntrada x,
        DateTime hoje)
    {
        var situacao = x.Status switch
        {
            StatusAutorizacao.EntradaRegistrada => "Entrou",
            StatusAutorizacao.Cancelada => "Cancelada",
            _ => x.ValidaAte.Date < hoje ? "Vencida" : "Aguardando"
        };

        return new AutorizacaoResponse
        {
            Id = x.Id,
            CondominioId = x.CondominioId,
            CondominioNome = x.Condominio.Nome,
            ApartamentoId = x.ApartamentoId,
            Bloco = x.Apartamento.Bloco,
            NumeroApartamento = x.Apartamento.Numero,
            TipoUnidade = x.Apartamento.Tipo,
            Andar = x.Apartamento.Andar,
            Lote = x.Apartamento.Lote,
            Ocupante = x.Apartamento.Ocupante,
            NomeLoja = x.Apartamento.NomeLoja,
            MoradorId = x.MoradorId,
            NomeMorador = x.Morador.Nome,
            WhatsAppMorador = x.Morador.WhatsApp,
            NomeVisitante = x.NomeVisitante,
            Documento = x.Documento,
            Tipo = x.Tipo,
            ValidaDe = x.ValidaDe,
            ValidaAte = x.ValidaAte,
            Observacao = x.Observacao,
            Status = x.Status,
            Situacao = situacao,
            DataEntrada = x.DataEntrada,
            NomeRegistradaPor = x.RegistradaPor.Nome,
            DataRegistro = x.DataRegistro
        };
    }
}
