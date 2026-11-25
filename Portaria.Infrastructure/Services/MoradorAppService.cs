using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.MoradorApp;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

// Dados que o morador vê no aplicativo. Tudo parte do morador logado
// (token); nenhum id de morador ou apartamento vem do aplicativo.
public class MoradorAppService
{
    private readonly PortariaDbContext _context;
    private readonly IUsuarioLogado _usuarioLogado;

    public MoradorAppService(
        PortariaDbContext context,
        IUsuarioLogado usuarioLogado)
    {
        _context = context;
        _usuarioLogado = usuarioLogado;
    }

    private async Task<Usuario> ObterMoradorAsync()
    {
        var morador = await _context.Usuarios
            .AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Apartamento)
            .FirstOrDefaultAsync(x => x.Id == _usuarioLogado.UsuarioId);

        if (morador is null ||
            !morador.Ativo ||
            morador.Perfil != PerfilUsuario.Morador ||
            morador.ApartamentoId is null ||
            morador.CondominioId is null)
        {
            throw new UnauthorizedAccessException();
        }

        return morador;
    }

    public async Task<MoradorPerfilResponse> ObterPerfilAsync()
    {
        var morador = await ObterMoradorAsync();

        var configuracao = await _context.ConfiguracoesCondominio
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.CondominioId == morador.CondominioId);

        return new MoradorPerfilResponse
        {
            Id = morador.Id,
            Nome = morador.Nome,
            WhatsApp = morador.WhatsApp,
            NomeCondominio = morador.Condominio?.Nome,
            Bloco = morador.Apartamento?.Bloco,
            NumeroApartamento = morador.Apartamento?.Numero,
            HorarioAbertura = configuracao?.HorarioAbertura
                ?? ConfiguracaoCondominio.HorarioAberturaPadrao,
            HorarioFechamento = configuracao?.HorarioFechamento
                ?? ConfiguracaoCondominio.HorarioFechamentoPadrao
        };
    }

    // Encomendas do apartamento do morador (quem mora junto vê as mesmas).
    public async Task<List<MoradorEncomendaResponse>> ListarEncomendasAsync()
    {
        var morador = await ObterMoradorAsync();

        var itens = await _context.Encomendas
            .AsNoTracking()
            .Where(x =>
                x.CondominioId == morador.CondominioId &&
                x.ApartamentoId == morador.ApartamentoId)
            .OrderByDescending(x => x.DataRecebimento)
            .Take(100)
            .Select(x => new
            {
                x.Id,
                x.Transportadora,
                x.CodigoRastreio,
                x.Observacao,
                x.Status,
                NomeMorador = x.Morador.Nome,
                x.DataRecebimento,
                x.DataRetirada
            })
            .ToListAsync();

        return itens
            .Select(x => new MoradorEncomendaResponse
            {
                Id = x.Id,
                Transportadora = x.Transportadora,
                CodigoRastreio = x.CodigoRastreio,
                Observacao = x.Observacao,
                Status = x.Status switch
                {
                    StatusEncomenda.Retirada => "Retirada",
                    StatusEncomenda.Contestada => "Contestada",
                    _ => "Aguardando"
                },
                NomeMorador = x.NomeMorador,
                DataRecebimento = x.DataRecebimento,
                DataRetirada = x.DataRetirada
            })
            .ToList();
    }

    // Avisos e comunicados que a portaria enviou para este morador.
    public async Task<List<MoradorAvisoResponse>> ListarAvisosAsync()
    {
        var morador = await ObterMoradorAsync();

        var itens = await _context.AvisosMoradores
            .AsNoTracking()
            .Where(x => x.MoradorId == morador.Id)
            .OrderByDescending(x => x.DataEnvio)
            .Take(50)
            .Select(x => new { x.Id, x.Tipo, x.Descricao, x.DataEnvio })
            .ToListAsync();

        return itens
            .Select(x => new MoradorAvisoResponse
            {
                Id = x.Id,
                Tipo = x.Tipo.ToString(),
                Descricao = LimparSaudacao(x.Descricao),
                DataEnvio = x.DataEnvio
            })
            .ToList();
    }

    // Comunicados antigos foram guardados como "Olá, ! Aviso...".
    private static string? LimparSaudacao(string? texto)
    {
        return texto == null
            ? null
            : System.Text.RegularExpressions.Regex.Replace(
                texto,
                @"^\s*(?:ol[aá]|oi)[,\s]*!\s*",
                "",
                System.Text.RegularExpressions.RegexOptions.IgnoreCase);
    }
}
