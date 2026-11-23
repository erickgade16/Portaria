using Microsoft.EntityFrameworkCore;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Repositories;

public class EncomendaRepository : IEncomendaRepository
{
    private readonly PortariaDbContext _context;

    public EncomendaRepository(PortariaDbContext context)
    {
        _context = context;
    }

    public async Task<List<Encomenda>> ListarAsync(
        int? apartamentoId = null,
        int? moradorId = null,
        StatusEncomenda? status = null,
        int? condominioId = null)
    {
        var query = _context.Encomendas
            .AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Apartamento)
            .Include(x => x.Morador)
            .Include(x => x.RecebidaPor)
            .Include(x => x.RetiradaPor)
            .AsQueryable();

        if (condominioId.HasValue)
        {
            query = query.Where(x =>
                x.CondominioId == condominioId.Value);
        }

        if (apartamentoId.HasValue)
        {
            query = query.Where(x =>
                x.ApartamentoId == apartamentoId.Value);
        }

        if (moradorId.HasValue)
        {
            query = query.Where(x =>
                x.MoradorId == moradorId.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(x =>
                x.Status == status.Value);
        }

        return await query
            .OrderByDescending(x => x.DataRecebimento)
            .ToListAsync();
    }

    public async Task<Encomenda?> ObterPorIdAsync(int id)
    {
        return await _context.Encomendas
            .AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Apartamento)
            .Include(x => x.Morador)
            .Include(x => x.RecebidaPor)
            .Include(x => x.RetiradaPor)
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task AdicionarAsync(Encomenda encomenda)
    {
        await _context.Encomendas.AddAsync(encomenda);
        await _context.SaveChangesAsync();
    }

    public async Task AtualizarAsync(Encomenda encomenda)
    {
        _context.Encomendas.Update(encomenda);
        await _context.SaveChangesAsync();
    }

    public async Task<List<Notificacao>> ListarNotificacoesAsync(
        int encomendaId)
    {
        return await _context.Notificacoes
            .AsNoTracking()
            .Include(x => x.Morador)
            .Where(x => x.EncomendaId == encomendaId)
            .OrderBy(x => x.Id)
            .ToListAsync();
    }

    public async Task<Notificacao?> ObterUltimaNotificacaoAsync(
        int encomendaId,
        TipoNotificacao tipo)
    {
        return await _context.Notificacoes
            .Where(x =>
                x.EncomendaId == encomendaId &&
                x.Tipo == tipo)
            .OrderByDescending(x => x.Id)
            .FirstOrDefaultAsync();
    }

    public async Task AtualizarNotificacaoAsync(Notificacao notificacao)
    {
        _context.Notificacoes.Update(notificacao);
        await _context.SaveChangesAsync();
    }

    public async Task AdicionarNotificacaoAsync(Notificacao notificacao)
    {
        await _context.Notificacoes.AddAsync(notificacao);
        await _context.SaveChangesAsync();
    }
}