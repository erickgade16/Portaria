using Portaria.Application.DTOs.Condominios;
using Portaria.Domain.Entities;

namespace Portaria.Application.Interfaces;

public interface IConfiguracaoCondominioRepository
{
    Task<ConfiguracaoCondominio?> ObterAsync(int condominioId);

    Task AdicionarAsync(ConfiguracaoCondominio configuracao);

    Task<ResumoCondominioResponse> ObterResumoAsync(
        int condominioId,
        int diasParada);

    Task SalvarAsync();
}
