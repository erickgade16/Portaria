using Portaria.Domain.Entities;

namespace Portaria.Application.Interfaces;

public interface IAutorizacaoEntradaRepository
{
    // Autorizações cujo período termina a partir de "desde".
    Task<List<AutorizacaoEntrada>> ListarAsync(
        int? condominioId,
        DateTime desde);

    // Com rastreamento, para poder alterar o status.
    Task<AutorizacaoEntrada?> ObterPorIdAsync(int id);

    Task<AutorizacaoEntrada?> ObterParaLeituraAsync(int id);

    Task AdicionarAsync(AutorizacaoEntrada autorizacao);

    Task SalvarAsync();
}
