using Microsoft.EntityFrameworkCore;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Repositories;

public class ApartamentoRepository : IApartamentoRepository
{
    private readonly PortariaDbContext _context;

    public ApartamentoRepository(PortariaDbContext context)
    {
        _context = context;
    }

    public async Task<Apartamento?> ObterPorIdAsync(int id)
    {
        return await _context.Apartamentos
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task<List<Apartamento>> ListarAsync(
        string? bloco = null,
        int? condominioId = null)
    {
        var query = _context.Apartamentos
            .AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Moradores)
            .AsQueryable();

        if (condominioId.HasValue)
        {
            query = query.Where(x =>
                x.CondominioId == condominioId.Value);
        }

        if (!string.IsNullOrWhiteSpace(bloco))
        {
            query = query.Where(x => x.Bloco == bloco);
        }

        return await query
            .OrderBy(x => x.Bloco)
            .ThenBy(x => x.Numero)
            .ToListAsync();
    }

    public async Task AdicionarAsync(Apartamento apartamento)
    {
        await _context.Apartamentos.AddAsync(apartamento);
        await _context.SaveChangesAsync();
    }

    public async Task AtualizarAsync(Apartamento apartamento)
    {
        _context.Apartamentos.Update(apartamento);
        await _context.SaveChangesAsync();
    }

    public async Task<bool> ExisteAsync(
        int condominioId,
        string? bloco,
        string numero,
        int? id = null)
    {
        return await _context.Apartamentos.AnyAsync(x =>
            x.CondominioId == condominioId &&
            x.Bloco == bloco &&
            x.Numero == numero &&
            (!id.HasValue || x.Id != id.Value));
    }
}