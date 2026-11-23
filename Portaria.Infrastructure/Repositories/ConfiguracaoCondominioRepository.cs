using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTOs.Condominios;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Repositories;

public class ConfiguracaoCondominioRepository
    : IConfiguracaoCondominioRepository
{
    private readonly PortariaDbContext _context;

    public ConfiguracaoCondominioRepository(PortariaDbContext context)
    {
        _context = context;
    }

    public async Task<ConfiguracaoCondominio?> ObterAsync(int condominioId)
    {
        return await _context.ConfiguracoesCondominio
            .FirstOrDefaultAsync(x => x.CondominioId == condominioId);
    }

    public async Task AdicionarAsync(ConfiguracaoCondominio configuracao)
    {
        await _context.ConfiguracoesCondominio.AddAsync(configuracao);
    }

    public async Task<ResumoCondominioResponse> ObterResumoAsync(
        int condominioId,
        int diasParada)
    {
        var agora = DateTime.UtcNow;
        var limiteParada = agora.AddDays(-diasParada);
        var limiteRetiradas = agora.AddDays(-30);

        var apartamentos = _context.Apartamentos
            .AsNoTracking()
            .Where(x => x.CondominioId == condominioId);

        var usuarios = _context.Usuarios
            .AsNoTracking()
            .Where(x => x.CondominioId == condominioId && x.Ativo);

        var encomendas = _context.Encomendas
            .AsNoTracking()
            .Where(x => x.CondominioId == condominioId);

        // Uma consulta por número; são poucas e todas indexadas pelo condomínio.
        return new ResumoCondominioResponse
        {
            TotalApartamentos = await apartamentos.CountAsync(),

            ApartamentosAtivos = await apartamentos
                .CountAsync(x => x.Ativo),

            Moradores = await usuarios
                .CountAsync(x => x.Perfil == PerfilUsuario.Morador),

            Administradores = await usuarios
                .CountAsync(x => x.Perfil == PerfilUsuario.Administrador),

            Porteiros = await usuarios
                .CountAsync(x => x.Perfil == PerfilUsuario.Porteiro),

            EncomendasAguardando = await encomendas
                .CountAsync(x =>
                    x.Status == StatusEncomenda.AguardandoRetirada),

            EncomendasParadas = await encomendas
                .CountAsync(x =>
                    x.Status == StatusEncomenda.AguardandoRetirada &&
                    x.DataRecebimento <= limiteParada),

            EncomendasRetiradasUltimos30Dias = await encomendas
                .CountAsync(x =>
                    x.Status == StatusEncomenda.Retirada &&
                    x.DataRetirada != null &&
                    x.DataRetirada >= limiteRetiradas),

            EncomendasTotal = await encomendas.CountAsync(),

            UltimaEncomenda = await encomendas
                .OrderByDescending(x => x.DataRecebimento)
                .Select(x => (DateTime?)x.DataRecebimento)
                .FirstOrDefaultAsync()
        };
    }

    public async Task SalvarAsync()
    {
        await _context.SaveChangesAsync();
    }
}
