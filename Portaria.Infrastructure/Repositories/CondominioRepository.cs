using Microsoft.EntityFrameworkCore;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Repositories;

public class CondominioRepository : ICondominioRepository
{
    private readonly PortariaDbContext _context;

    public CondominioRepository(PortariaDbContext context)
    {
        _context = context;
    }

    public async Task<Condominio> CriarAsync(
        Condominio condominio)
    {
        await _context.Condominios.AddAsync(condominio);

        return condominio;
    }

    public async Task<Condominio?> ObterPorIdAsync(int id)
    {
        return await _context.Condominios
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task<List<Condominio>> ListarAsync()
    {
        return await _context.Condominios
            .AsNoTracking()
            .OrderBy(x => x.Nome)
            .ToListAsync();
    }

    public async Task<bool> AtualizarAsync(Condominio condominio)
    {
        var existente = await _context.Condominios
            .FirstOrDefaultAsync(x => x.Id == condominio.Id);

        if (existente is null)
            return false;

        existente.Nome = condominio.Nome;
        existente.Cnpj = condominio.Cnpj;
        existente.Endereco = condominio.Endereco;
        existente.Numero = condominio.Numero;
        existente.Cidade = condominio.Cidade;
        existente.Estado = condominio.Estado;
        existente.Ativo = condominio.Ativo;
        existente.ModulosDesativados = condominio.ModulosDesativados;

        return true;
    }

    public async Task<bool> ExisteAsync(int id)
    {
        return await _context.Condominios
            .AnyAsync(x => x.Id == id);
    }

    public async Task SalvarAsync()
    {
        await _context.SaveChangesAsync();
    }
}