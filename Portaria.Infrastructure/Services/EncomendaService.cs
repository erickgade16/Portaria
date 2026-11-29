using Portaria.Application.DTO.Encomendas;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Services;

public class EncomendaService
{
    private readonly IEncomendaRepository _repository;
    private readonly IApartamentoRepository _apartamentos;
    private readonly IUsuarioRepository _usuarios;
    private readonly IUsuarioLogado _usuarioLogado;
    private readonly IPushSender _push;

    public EncomendaService(
        IEncomendaRepository repository,
        IApartamentoRepository apartamentos,
        IUsuarioRepository usuarios,
        IUsuarioLogado usuarioLogado,
        IPushSender push)
    {
        _repository = repository;
        _apartamentos = apartamentos;
        _usuarios = usuarios;
        _usuarioLogado = usuarioLogado;
        _push = push;
    }

    private bool EhSuperAdmin =>
        _usuarioLogado.Perfil == nameof(PerfilUsuario.SuperAdmin);

    // SuperAdmin enxerga todos os condomínios; os demais só o próprio.
    private bool TemAcesso(int condominioId) =>
        EhSuperAdmin || _usuarioLogado.CondominioId == condominioId;

    // Garante que apartamento e morador existem, pertencem ao mesmo
    // condomínio e que o usuário logado tem acesso a esse condomínio.
    private async Task<Apartamento> ValidarDestinoAsync(
        int apartamentoId,
        int moradorId)
    {
        if (apartamentoId <= 0)
        {
            throw new ArgumentException(
                "O apartamento é obrigatório.");
        }

        if (moradorId <= 0)
        {
            throw new ArgumentException(
                "O morador é obrigatório.");
        }

        var apartamento =
            await _apartamentos.ObterPorIdAsync(apartamentoId);

        if (apartamento == null ||
            !TemAcesso(apartamento.CondominioId))
        {
            throw new ArgumentException(
                "Apartamento inválido.");
        }

        var morador = await _usuarios.ObterPorIdAsync(moradorId);

        if (morador == null ||
            morador.Perfil != PerfilUsuario.Morador ||
            morador.CondominioId != apartamento.CondominioId ||
            morador.ApartamentoId != apartamento.Id)
        {
            throw new ArgumentException(
                "Morador inválido para este apartamento.");
        }

        return apartamento;
    }

    public async Task<List<EncomendaResponse>> ListarAsync(
        int? apartamentoId,
        int? moradorId,
        StatusEncomenda? status)
    {
        var encomendas = await _repository.ListarAsync(
            apartamentoId,
            moradorId,
            status,
            EhSuperAdmin ? null : _usuarioLogado.CondominioId);

        return encomendas
            .Select(Mapear)
            .ToList();
    }

    public async Task<EncomendaResponse?> ObterPorIdAsync(int id)
    {
        var encomenda = await _repository.ObterPorIdAsync(id);

        if (encomenda == null ||
            !TemAcesso(encomenda.CondominioId))
        {
            return null;
        }

        return Mapear(encomenda);
    }

    // Histórico de avisos da encomenda; null se não existir ou for de
    // outro condomínio.
    public async Task<List<NotificacaoResponse>?> ListarNotificacoesAsync(
        int id)
    {
        var encomenda = await _repository.ObterPorIdAsync(id);

        if (encomenda == null ||
            !TemAcesso(encomenda.CondominioId))
        {
            return null;
        }

        var notificacoes =
            await _repository.ListarNotificacoesAsync(id);

        return notificacoes
            .Select(n => new NotificacaoResponse
            {
                Id = n.Id,
                EncomendaId = n.EncomendaId,
                MoradorId = n.MoradorId,
                NomeMorador = n.Morador.Nome,
                Tipo = n.Tipo,
                Status = n.Status,
                DataEnvio = n.DataEnvio,
                DataResposta = n.DataResposta
            })
            .ToList();
    }

    public async Task<EncomendaResponse> CriarAsync(
        CriarEncomendaRequest request)
    {
        var apartamento = await ValidarDestinoAsync(
            request.ApartamentoId,
            request.MoradorId);

        var encomenda = new Encomenda
        {
            CondominioId = apartamento.CondominioId,
            ApartamentoId = apartamento.Id,
            MoradorId = request.MoradorId,
            RecebidaPorId = _usuarioLogado.UsuarioId,

            Transportadora = request.Transportadora?.Trim(),
            CodigoRastreio = request.CodigoRastreio?.Trim(),
            Observacao = request.Observacao?.Trim(),
            CodigoRetirada = GerarCodigoRetirada(),

            Status = StatusEncomenda.AguardandoRetirada,

            DataRecebimento = DateTime.UtcNow,
            DataRetirada = null,
            RetiradaPorId = null,

            CriadoEm = DateTime.UtcNow
        };

        // Aviso ao morador no WhatsApp (fica pendente até o envio).
        encomenda.Notificacoes.Add(new Notificacao
        {
            MoradorId = request.MoradorId,
            Tipo = TipoNotificacao.EncomendaRecebida,
            Status = StatusNotificacao.Pendente
        });

        await _repository.AdicionarAsync(encomenda);

        var criada = await _repository.ObterPorIdAsync(encomenda.Id);

        if (criada == null)
        {
            throw new InvalidOperationException(
                "Não foi possível consultar a encomenda criada.");
        }

        // Notificação no celular assim que a encomenda é registrada. O código
        // de retirada fica só no aplicativo, nunca na notificação.
        var origem = string.IsNullOrWhiteSpace(criada.Transportadora)
            ? string.Empty
            : $" ({criada.Transportadora.Trim()})";

        await _push.EnviarAsync(
            await IdsMoradoresDaUnidadeAsync(criada),
            "Encomenda na portaria",
            $"Chegou uma encomenda{origem} para a sua unidade. Veja o código de retirada no aplicativo.",
            new { aba = "encomendas" });

        return Mapear(criada);
    }

    public async Task AtualizarAsync(
        int id,
        AtualizarEncomendaRequest request)
    {
        var encomenda = await _repository.ObterPorIdAsync(id);

        if (encomenda == null ||
            !TemAcesso(encomenda.CondominioId))
        {
            throw new KeyNotFoundException(
                "Encomenda não encontrada.");
        }

        var apartamento = await ValidarDestinoAsync(
            request.ApartamentoId,
            request.MoradorId);

        encomenda.CondominioId = apartamento.CondominioId;
        encomenda.ApartamentoId = apartamento.Id;
        encomenda.MoradorId = request.MoradorId;

        // Evita que o EF reaplique o vínculo antigo pelas navegações.
        encomenda.Apartamento = null!;
        encomenda.Morador = null!;
        encomenda.RecebidaPor = null!;
        encomenda.RetiradaPor = null;

        encomenda.Transportadora =
            request.Transportadora?.Trim();

        encomenda.CodigoRastreio =
            request.CodigoRastreio?.Trim();

        encomenda.Observacao =
            request.Observacao?.Trim();

        await _repository.AtualizarAsync(encomenda);
    }

    public async Task RegistrarRetiradaAsync(
        int id,
        int retiradaPorId,
        string? codigo = null)
    {
        var encomenda = await _repository.ObterPorIdAsync(id);

        if (encomenda == null ||
            !TemAcesso(encomenda.CondominioId))
        {
            throw new KeyNotFoundException(
                "Encomenda não encontrada.");
        }

        if (encomenda.Status == StatusEncomenda.Retirada)
        {
            throw new InvalidOperationException(
                "Esta encomenda já foi retirada.");
        }

        if (retiradaPorId <= 0)
        {
            throw new ArgumentException(
                "Usuário responsável pela retirada inválido.");
        }

        ValidarCodigoRetirada(encomenda, codigo);

        encomenda.Status = StatusEncomenda.Retirada;
        encomenda.DataRetirada = DateTime.UtcNow;
        encomenda.RetiradaPorId = retiradaPorId;

        encomenda.Notificacoes.Add(new Notificacao
        {
            EncomendaId = encomenda.Id,
            MoradorId = encomenda.MoradorId,
            Tipo = TipoNotificacao.ConfirmacaoRetirada,
            Status = StatusNotificacao.Pendente
        });

        await _repository.AtualizarAsync(encomenda);
    }

    // O morador recebe o código no aplicativo e o diz na portaria ao retirar.
    // Encomendas antigas não têm código. Administrador pode confirmar sem
    // ele (morador sem o celular); o porteiro sempre precisa.
    private void ValidarCodigoRetirada(Encomenda encomenda, string? codigo)
    {
        if (string.IsNullOrEmpty(encomenda.CodigoRetirada))
        {
            return;
        }

        var informado = new string(
            (codigo ?? string.Empty).Where(char.IsDigit).ToArray());

        if (informado.Length == 0 &&
            _usuarioLogado.Perfil != nameof(PerfilUsuario.Porteiro))
        {
            return;
        }

        if (informado != encomenda.CodigoRetirada)
        {
            throw new ArgumentException(
                informado.Length == 0
                    ? "Informe o código de retirada do morador."
                    : "Código de retirada incorreto.");
        }
    }

    private static string GerarCodigoRetirada() =>
        System.Security.Cryptography.RandomNumberGenerator
            .GetInt32(0, 10000)
            .ToString("D4");

    // Registra que o porteiro avisou de novo o morador (lembrete).
    public async Task RegistrarAvisoAsync(int id)
    {
        var encomenda = await _repository.ObterPorIdAsync(id);

        if (encomenda == null ||
            !TemAcesso(encomenda.CondominioId))
        {
            throw new KeyNotFoundException(
                "Encomenda não encontrada.");
        }

        if (encomenda.Status != StatusEncomenda.AguardandoRetirada)
        {
            throw new InvalidOperationException(
                "Só é possível avisar encomendas aguardando retirada.");
        }

        await _repository.AdicionarNotificacaoAsync(new Notificacao
        {
            EncomendaId = encomenda.Id,
            MoradorId = encomenda.MoradorId,
            Tipo = TipoNotificacao.Lembrete,
            Status = StatusNotificacao.Enviada,
            DataEnvio = DateTime.UtcNow
        });

        await AvisarPushAsync(encomenda, lembrete: true);
    }

    // Registra que o porteiro avisou o morador da chegada (botão "Avisar no
    // WhatsApp"). Marca como enviado o aviso pendente criado com a encomenda;
    // se ele já foi enviado, guarda um novo envio no histórico.
    public async Task RegistrarAvisoChegadaAsync(int id)
    {
        var encomenda = await _repository.ObterPorIdAsync(id);

        if (encomenda == null ||
            !TemAcesso(encomenda.CondominioId))
        {
            throw new KeyNotFoundException(
                "Encomenda não encontrada.");
        }

        if (encomenda.Status != StatusEncomenda.AguardandoRetirada)
        {
            throw new InvalidOperationException(
                "Só é possível avisar encomendas aguardando retirada.");
        }

        var pendente = await _repository.ObterUltimaNotificacaoAsync(
            encomenda.Id,
            TipoNotificacao.EncomendaRecebida);

        if (pendente != null &&
            pendente.Status == StatusNotificacao.Pendente)
        {
            pendente.Status = StatusNotificacao.Enviada;
            pendente.DataEnvio = DateTime.UtcNow;

            // O celular já foi avisado quando a encomenda foi registrada.
            await _repository.AtualizarNotificacaoAsync(pendente);

            return;
        }

        await _repository.AdicionarNotificacaoAsync(new Notificacao
        {
            EncomendaId = encomenda.Id,
            MoradorId = encomenda.MoradorId,
            Tipo = TipoNotificacao.EncomendaRecebida,
            Status = StatusNotificacao.Enviada,
            DataEnvio = DateTime.UtcNow
        });

        await AvisarPushAsync(encomenda, lembrete: false);
    }

    // Notificação no celular do morador (mesmo texto da lista de avisos).
    private async Task AvisarPushAsync(Encomenda encomenda, bool lembrete)
    {
        var origem = string.IsNullOrWhiteSpace(encomenda.Transportadora)
            ? string.Empty
            : $" ({encomenda.Transportadora.Trim()})";

        await _push.EnviarAsync(
            await IdsMoradoresDaUnidadeAsync(encomenda),
            lembrete ? "Lembrete de encomenda" : "Encomenda na portaria",
            lembrete
                ? $"A encomenda{origem} da sua unidade continua aguardando retirada na portaria."
                : $"Chegou uma encomenda{origem} para a sua unidade na portaria.",
            new { aba = "avisos" });
    }

    // Quem mora na unidade pode retirar a encomenda, então todos os moradores
    // ativos dela são avisados (o destinatário escolhido sempre entra).
    private async Task<int[]> IdsMoradoresDaUnidadeAsync(Encomenda encomenda)
    {
        var moradores = await _usuarios.ListarAsync(
            encomenda.CondominioId,
            PerfilUsuario.Morador,
            true);

        return moradores
            .Where(x => x.ApartamentoId == encomenda.ApartamentoId)
            .Select(x => x.Id)
            .Append(encomenda.MoradorId)
            .Distinct()
            .ToArray();
    }

    private static EncomendaResponse Mapear(
        Encomenda encomenda)
    {
        return new EncomendaResponse
        {
            Id = encomenda.Id,
            Numero = encomenda.Numero,

            CondominioId = encomenda.CondominioId,
            NomeCondominio = encomenda.Condominio?.Nome,

            ApartamentoId = encomenda.ApartamentoId,
            Bloco = encomenda.Apartamento.Bloco,
            NumeroApartamento = encomenda.Apartamento.Numero,
            TipoUnidade = encomenda.Apartamento.Tipo,
            Andar = encomenda.Apartamento.Andar,
            Lote = encomenda.Apartamento.Lote,
            Ocupante = encomenda.Apartamento.Ocupante,
            NomeLoja = encomenda.Apartamento.NomeLoja,

            MoradorId = encomenda.MoradorId,
            NomeMorador = encomenda.Morador.Nome,

            RecebidaPorId = encomenda.RecebidaPorId,
            NomeRecebidaPor = encomenda.RecebidaPor.Nome,

            RetiradaPorId = encomenda.RetiradaPorId,
            NomeRetiradaPor = encomenda.RetiradaPor?.Nome,

            Transportadora = encomenda.Transportadora,
            CodigoRastreio = encomenda.CodigoRastreio,
            Observacao = encomenda.Observacao,

            WhatsAppMorador = encomenda.Morador.WhatsApp,

            ExigeCodigo = !string.IsNullOrEmpty(encomenda.CodigoRetirada),

            Status = encomenda.Status,

            DataRecebimento = encomenda.DataRecebimento,
            DataRetirada = encomenda.DataRetirada,

            CriadoEm = encomenda.CriadoEm
        };
    }
}