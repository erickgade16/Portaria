using Microsoft.EntityFrameworkCore;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Repositories;

public class UsuarioRepository : IUsuarioRepository
{
    private readonly PortariaDbContext _context;

    public UsuarioRepository(PortariaDbContext context)
    {
        _context = context;
    }

    public async Task<List<Usuario>> ListarAsync(
        int? condominioId = null,
        PerfilUsuario? perfil = null,
        bool? ativo = null)
    {
        var query = _context.Usuarios
            .AsNoTracking()
            .Include(x => x.Apartamento)
            .Include(x => x.Condominio)
            .AsQueryable();

        if (condominioId.HasValue)
        {
            query = query.Where(x =>
                x.CondominioId == condominioId.Value);
        }

        if (perfil.HasValue)
        {
            query = query.Where(x =>
                x.Perfil == perfil.Value);
        }

        if (ativo.HasValue)
        {
            query = query.Where(x =>
                x.Ativo == ativo.Value);
        }

        return await query
            .OrderBy(x => x.Nome)
            .ToListAsync();
    }

    public async Task<Usuario?> ObterPorIdAsync(int id)
    {
        return await _context.Usuarios
            .AsNoTracking()
            .Include(x => x.Apartamento)
            .Include(x => x.Condominio)
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task<Usuario?> ObterPorEmailAsync(string email)
    {
        return await _context.Usuarios
            .FirstOrDefaultAsync(x =>
                x.Email == email);
    }

    public async Task<List<Usuario>> ListarPorWhatsAppAsync(string whatsApp)
    {
        return await _context.Usuarios
            .AsNoTracking()
            .Where(x => x.WhatsApp == whatsApp)
            .ToListAsync();
    }

    public async Task AdicionarAsync(Usuario usuario)
    {
        await _context.Usuarios.AddAsync(usuario);
        await _context.SaveChangesAsync();
    }

    public async Task<bool> AtualizarAsync(Usuario usuario)
    {
        var existente = await _context.Usuarios
            .FirstOrDefaultAsync(x => x.Id == usuario.Id);

        if (existente is null)
            return false;

        existente.Nome = usuario.Nome;
        existente.Email = usuario.Email;
        existente.WhatsApp = usuario.WhatsApp;
        existente.CondominioId = usuario.CondominioId;
        existente.ApartamentoId = usuario.ApartamentoId;
        existente.Perfil = usuario.Perfil;
        existente.SenhaHash = usuario.SenhaHash;
        existente.DeveTrocarSenha = usuario.DeveTrocarSenha;

        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<bool> AlterarStatusAsync(int id)
    {
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(x => x.Id == id);

        if (usuario is null)
            return false;

        usuario.Ativo = !usuario.Ativo;

        await _context.SaveChangesAsync();

        return true;
    }
}