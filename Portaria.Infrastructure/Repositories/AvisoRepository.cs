using Microsoft.EntityFrameworkCore;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Repositories;

public class AvisoRepository : IAvisoRepository
{
    private readonly PortariaDbContext _context;

    public AvisoRepository(PortariaDbContext context)
    {
        _context = context;
    }

    public async Task<List<AvisoMorador>> ListarAsync(
        int? condominioId = null,
        int limite = 100)
    {
        var query = _context.AvisosMoradores
            .AsNoTracking()
            .Include(x => x.Apartamento)
            .Include(x => x.Morador)
            .Include(x => x.EnviadoPor)
            .AsQueryable();

        if (condominioId.HasValue)
        {
            query = query.Where(x =>
                x.CondominioId == condominioId.Value);
        }

        return await query
            .OrderByDescending(x => x.DataEnvio)
            .Take(limite)
            .ToListAsync();
    }

    public async Task<AvisoMorador?> ObterPorIdAsync(int id)
    {
        return await _context.AvisosMoradores
            .AsNoTracking()
            .Include(x => x.Apartamento)
            .Include(x => x.Morador)
            .Include(x => x.EnviadoPor)
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task AdicionarAsync(AvisoMorador aviso)
    {
        await _context.AvisosMoradores.AddAsync(aviso);
        await _context.SaveChangesAsync();
    }
}
