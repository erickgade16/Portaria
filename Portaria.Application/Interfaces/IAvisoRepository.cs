using Portaria.Domain.Entities;

namespace Portaria.Application.Interfaces;

public interface IAvisoRepository
{
    Task<List<AvisoMorador>> ListarAsync(
        int? condominioId = null,
        int limite = 100);

    Task<AvisoMorador?> ObterPorIdAsync(int id);

    Task AdicionarAsync(AvisoMorador aviso);
}
