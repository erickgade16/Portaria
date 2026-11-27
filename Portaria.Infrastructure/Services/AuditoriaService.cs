using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.Auditoria;
using Portaria.Application.Interfaces;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

public class AuditoriaService
{
    private readonly PortariaDbContext _context;
    private readonly IUsuarioLogado _usuarioLogado;

    public AuditoriaService(
        PortariaDbContext context,
        IUsuarioLogado usuarioLogado)
    {
        _context = context;
        _usuarioLogado = usuarioLogado;
    }

    public async Task<AuditoriaPaginaResponse> ListarAsync(
        AuditoriaFiltro filtro)
    {
        GarantirSuperAdmin();

        var consulta = _context.AuditoriaLogs.AsNoTracking();

        var inicio = LerData(filtro.Inicio);
        var fim = LerData(filtro.Fim);

        if (inicio.HasValue)
            consulta = consulta.Where(x => x.DataHora >= inicio.Value);

        if (fim.HasValue)
            consulta = consulta.Where(x => x.DataHora < fim.Value);

        var usuario = filtro.Usuario?.Trim();

        if (!string.IsNullOrEmpty(usuario))
            consulta = consulta.Where(x => x.UsuarioNome.Contains(usuario));

        if (!string.IsNullOrWhiteSpace(filtro.Acao))
            consulta = consulta.Where(x => x.Acao == filtro.Acao);

        if (!string.IsNullOrWhiteSpace(filtro.Entidade))
            consulta = consulta.Where(x => x.Entidade == filtro.Entidade);

        if (filtro.CondominioId.HasValue)
            consulta = consulta.Where(x => x.CondominioId == filtro.CondominioId);

        var busca = filtro.Busca?.Trim();

        if (!string.IsNullOrEmpty(busca))
        {
            consulta = consulta.Where(x =>
                x.UsuarioNome.Contains(busca) ||
                x.Entidade.Contains(busca) ||
                (x.EntidadeId != null && x.EntidadeId.Contains(busca)) ||
                (x.Detalhes != null && x.Detalhes.Contains(busca)));
        }

        var tamanho = Math.Clamp(filtro.TamanhoPagina, 1, 200);
        var pagina = Math.Max(1, filtro.Pagina);

        var total = await consulta.CountAsync();

        var itens = await consulta
            .OrderByDescending(x => x.DataHora)
            .ThenByDescending(x => x.Id)
            .Skip((pagina - 1) * tamanho)
            .Take(tamanho)
            .Select(x => new AuditoriaItemResponse
            {
                Id = x.Id,
                DataHora = x.DataHora,
                UsuarioId = x.UsuarioId,
                UsuarioNome = x.UsuarioNome,
                Perfil = x.Perfil,
                CondominioId = x.CondominioId,
                Acao = x.Acao,
                Entidade = x.Entidade,
                EntidadeId = x.EntidadeId,
                Detalhes = x.Detalhes,
                Ip = x.Ip
            })
            .ToListAsync();

        var ids = itens
            .Where(x => x.CondominioId.HasValue)
            .Select(x => x.CondominioId!.Value)
            .Distinct()
            .ToList();

        if (ids.Count > 0)
        {
            var nomes = await _context.Condominios
                .AsNoTracking()
                .Where(x => ids.Contains(x.Id))
                .ToDictionaryAsync(x => x.Id, x => x.Nome);

            foreach (var item in itens)
            {
                if (item.CondominioId.HasValue &&
                    nomes.TryGetValue(item.CondominioId.Value, out var nome))
                {
                    item.NomeCondominio = nome;
                }
            }
        }

        return new AuditoriaPaginaResponse
        {
            Total = total,
            Pagina = pagina,
            TamanhoPagina = tamanho,
            Itens = itens
        };
    }

    // Valores que existem no histórico, para montar os filtros da tela.
    public async Task<AuditoriaOpcoesResponse> ObterOpcoesAsync()
    {
        GarantirSuperAdmin();

        var entidades = await _context.AuditoriaLogs
            .AsNoTracking()
            .Select(x => x.Entidade)
            .Distinct()
            .OrderBy(x => x)
            .ToListAsync();

        return new AuditoriaOpcoesResponse { Entidades = entidades };
    }

    private void GarantirSuperAdmin()
    {
        if (_usuarioLogado.Perfil != "SuperAdmin")
        {
            throw new UnauthorizedAccessException(
                "Apenas o SuperAdmin pode consultar a auditoria.");
        }
    }

    private static DateTime? LerData(string? valor)
    {
        return DateTimeOffset.TryParse(
            valor,
            CultureInfo.InvariantCulture,
            DateTimeStyles.AssumeUniversal,
            out var data)
            ? data.UtcDateTime
            : null;
    }
}
