using Microsoft.EntityFrameworkCore;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Repositories;

public class AutorizacaoEntradaRepository : IAutorizacaoEntradaRepository
{
    private readonly PortariaDbContext _context;

    public AutorizacaoEntradaRepository(PortariaDbContext context)
    {
        _context = context;
    }

    private IQueryable<AutorizacaoEntrada> ComDetalhes() =>
        _context.AutorizacoesEntrada
            .Include(x => x.Condominio)
            .Include(x => x.Apartamento)
            .Include(x => x.Morador)
            .Include(x => x.RegistradaPor);

    public async Task<List<AutorizacaoEntrada>> ListarAsync(
        int? condominioId,
        DateTime desde)
    {
        var query = ComDetalhes()
            .AsNoTracking()
            .Where(x => x.ValidaAte >= desde);

        if (condominioId.HasValue)
        {
            query = query.Where(x => x.CondominioId == condominioId.Value);
        }

        return await query
            .OrderByDescending(x => x.ValidaDe)
            .ThenByDescending(x => x.DataRegistro)
            .ToListAsync();
    }

    public async Task<AutorizacaoEntrada?> ObterPorIdAsync(int id)
    {
        return await ComDetalhes().FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task<AutorizacaoEntrada?> ObterParaLeituraAsync(int id)
    {
        return await ComDetalhes()
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task AdicionarAsync(AutorizacaoEntrada autorizacao)
    {
        await _context.AutorizacoesEntrada.AddAsync(autorizacao);
        await _context.SaveChangesAsync();
    }

    public async Task SalvarAsync()
    {
        await _context.SaveChangesAsync();
    }
}
