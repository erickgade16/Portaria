using Microsoft.EntityFrameworkCore;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Repositories;

public class AssinaturaRepository : IAssinaturaRepository
{
    private readonly PortariaDbContext _context;

    public AssinaturaRepository(PortariaDbContext context)
    {
        _context = context;
    }

    public async Task<List<AssinaturaCondominio>> ListarAsync()
    {
        return await _context.AssinaturasCondominio
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<AssinaturaCondominio?> ObterAsync(int condominioId)
    {
        return await _context.AssinaturasCondominio
            .FirstOrDefaultAsync(x => x.CondominioId == condominioId);
    }

    public async Task AdicionarAsync(AssinaturaCondominio assinatura)
    {
        await _context.AssinaturasCondominio.AddAsync(assinatura);
    }

    public async Task<List<PagamentoAssinatura>> ListarPagamentosAsync(
        int? condominioId = null)
    {
        var consulta = _context.PagamentosAssinatura.AsNoTracking();

        if (condominioId != null)
        {
            consulta = consulta.Where(x => x.CondominioId == condominioId);
        }

        return await consulta
            .OrderByDescending(x => x.Competencia)
            .ToListAsync();
    }

    public async Task<PagamentoAssinatura?> ObterPagamentoAsync(int id)
    {
        return await _context.PagamentosAssinatura
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task AdicionarPagamentoAsync(PagamentoAssinatura pagamento)
    {
        await _context.PagamentosAssinatura.AddAsync(pagamento);
    }

    public void RemoverPagamento(PagamentoAssinatura pagamento)
    {
        _context.PagamentosAssinatura.Remove(pagamento);
    }

    public async Task SalvarAsync()
    {
        await _context.SaveChangesAsync();
    }
}
