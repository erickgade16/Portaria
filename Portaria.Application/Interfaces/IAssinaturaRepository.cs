using Portaria.Domain.Entities;

namespace Portaria.Application.Interfaces;

public interface IAssinaturaRepository
{
    Task<List<AssinaturaCondominio>> ListarAsync();

    Task<AssinaturaCondominio?> ObterAsync(int condominioId);

    Task AdicionarAsync(AssinaturaCondominio assinatura);

    Task<List<PagamentoAssinatura>> ListarPagamentosAsync(
        int? condominioId = null);

    Task<PagamentoAssinatura?> ObterPagamentoAsync(int id);

    Task AdicionarPagamentoAsync(PagamentoAssinatura pagamento);

    void RemoverPagamento(PagamentoAssinatura pagamento);

    Task SalvarAsync();
}
