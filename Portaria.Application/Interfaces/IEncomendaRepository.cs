using Portaria.Domain.Entities;

namespace Portaria.Application.Interfaces;

public interface IEncomendaRepository
{
    Task<Encomenda?> ObterPorIdAsync(int id);

    Task<List<Encomenda>> ListarAsync(
        int? apartamentoId = null,
        int? moradorId = null,
        StatusEncomenda? status = null);

    Task AdicionarAsync(Encomenda encomenda);

    Task AtualizarAsync(Encomenda encomenda);
}