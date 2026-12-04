using Portaria.Application.DTOs.Condominios;

namespace Portaria.Application.Interfaces;

public interface ICondominioService
{
    Task<CondominioResponse> CriarAsync(
        CriarCondominioRequest request);

    Task<CondominioResponse?> ObterPorIdAsync(int id);

    Task<List<CondominioResponse>> ListarAsync();

    Task<bool> AtualizarAsync(
        int id,
        AtualizarCondominioRequest request);

    Task<bool> AlterarStatusAsync(int id);

    Task<List<ModuloResponse>?> ListarModulosAsync(int id);

    Task<bool> SalvarModulosAsync(
        int id,
        SalvarModulosRequest request);
}