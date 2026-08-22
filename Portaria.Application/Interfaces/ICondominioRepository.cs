using Portaria.Domain.Entities;

namespace Portaria.Application.Interfaces;

public interface ICondominioRepository
{
    Task<Condominio> CriarAsync(Condominio condominio);

    Task<Condominio?> ObterPorIdAsync(int id);

    Task<List<Condominio>> ListarAsync();

    Task<bool> AtualizarAsync(Condominio condominio);

    Task<bool> ExisteAsync(int id);

    Task SalvarAsync();
}