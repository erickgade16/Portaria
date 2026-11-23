using Portaria.Domain.Entities;

namespace Portaria.Application.Interfaces;

public interface IApartamentoRepository
{
    Task<Apartamento?> ObterPorIdAsync(int id);

    Task<List<Apartamento>> ListarAsync(
        string? bloco = null,
        int? condominioId = null);

    Task AdicionarAsync(Apartamento apartamento);

    Task AtualizarAsync(Apartamento apartamento);

    Task<bool> ExisteAsync(
        int condominioId,
        string? bloco,
        string numero,
        int? id = null);
}