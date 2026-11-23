using Portaria.Domain.Entities;

namespace Portaria.Application.Interfaces;

public interface IEncomendaRepository
{
    Task<List<Encomenda>> ListarAsync(
        int? apartamentoId = null,
        int? moradorId = null,
        StatusEncomenda? status = null,
        int? condominioId = null);

    Task<Encomenda?> ObterPorIdAsync(int id);

    Task AdicionarAsync(Encomenda encomenda);

    Task AtualizarAsync(Encomenda encomenda);

    Task AdicionarNotificacaoAsync(Notificacao notificacao);

    Task<List<Notificacao>> ListarNotificacoesAsync(int encomendaId);

    // Última notificação do tipo (com rastreamento, para poder atualizar).
    Task<Notificacao?> ObterUltimaNotificacaoAsync(
        int encomendaId,
        TipoNotificacao tipo);

    Task AtualizarNotificacaoAsync(Notificacao notificacao);
}