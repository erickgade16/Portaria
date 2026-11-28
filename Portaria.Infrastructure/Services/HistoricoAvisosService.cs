using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.HistoricoAvisos;
using Portaria.Application.Interfaces;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

public class HistoricoAvisosService
{
    private const int MaximoDias = 366;
    private const int MaximoPorOrigem = 3000;

    private readonly PortariaDbContext _context;
    private readonly IUsuarioLogado _usuarioLogado;

    public HistoricoAvisosService(
        PortariaDbContext context,
        IUsuarioLogado usuarioLogado)
    {
        _context = context;
        _usuarioLogado = usuarioLogado;
    }

    private bool EhSuperAdmin =>
        _usuarioLogado.Perfil == nameof(PerfilUsuario.SuperAdmin);

    public async Task<List<HistoricoAvisoItem>> ListarAsync(
        int dias,
        int? condominioId)
    {
        if (dias < 1 || dias > MaximoDias)
        {
            throw new ArgumentException(
                "O período deve ter entre 1 e 366 dias.");
        }

        // Quem não é SuperAdmin só enxerga o próprio condomínio.
        int? condominio = EhSuperAdmin
            ? condominioId
            : _usuarioLogado.CondominioId;

        if (!EhSuperAdmin && condominio is null)
        {
            throw new UnauthorizedAccessException(
                "Usuário sem condomínio.");
        }

        var inicio = DateTime.UtcNow.Date.AddDays(-(dias - 1));

        var notificacoes = await _context.Notificacoes
            .AsNoTracking()
            .Where(n =>
                (condominio == null ||
                 n.Encomenda.CondominioId == condominio) &&
                (n.DataEnvio ?? n.Encomenda.DataRecebimento) >= inicio)
            .OrderByDescending(n =>
                n.DataEnvio ?? n.Encomenda.DataRecebimento)
            .Take(MaximoPorOrigem)
            .Select(n => new
            {
                n.Id,
                n.EncomendaId,
                n.Tipo,
                n.Status,
                Data = n.DataEnvio ?? n.Encomenda.DataRecebimento,
                Condominio = n.Encomenda.Condominio.Nome,
                Morador = n.Morador.Nome,
                WhatsApp = n.Morador.WhatsApp,
                Bloco = n.Encomenda.Apartamento.Bloco,
                Numero = n.Encomenda.Apartamento.Numero,
                TipoUnidade = n.Encomenda.Apartamento.Tipo,
                Andar = n.Encomenda.Apartamento.Andar,
                Lote = n.Encomenda.Apartamento.Lote,
                Ocupante = n.Encomenda.Apartamento.Ocupante,
                NomeLoja = n.Encomenda.Apartamento.NomeLoja,
                n.Encomenda.Transportadora
            })
            .ToListAsync();

        var avisos = await _context.AvisosMoradores
            .AsNoTracking()
            .Where(a =>
                (condominio == null || a.CondominioId == condominio) &&
                a.DataEnvio >= inicio)
            .OrderByDescending(a => a.DataEnvio)
            .Take(MaximoPorOrigem)
            .Select(a => new
            {
                a.Id,
                a.Tipo,
                a.Descricao,
                a.DataEnvio,
                Condominio = a.Condominio.Nome,
                Morador = a.Morador.Nome,
                WhatsApp = a.Morador.WhatsApp,
                Bloco = a.Apartamento.Bloco,
                Numero = a.Apartamento.Numero,
                TipoUnidade = a.Apartamento.Tipo,
                Andar = a.Apartamento.Andar,
                Lote = a.Apartamento.Lote,
                Ocupante = a.Apartamento.Ocupante,
                NomeLoja = a.Apartamento.NomeLoja,
                EnviadoPor = a.EnviadoPor.Nome
            })
            .ToListAsync();

        var itens = new List<HistoricoAvisoItem>();

        itens.AddRange(notificacoes.Select(n => new HistoricoAvisoItem
        {
            Chave = $"n-{n.Id}",
            Origem = "Encomenda",
            Tipo = NomeTipoNotificacao(n.Tipo),
            Status = n.Status.ToString(),
            Data = n.Data,
            Condominio = n.Condominio,
            EncomendaId = n.EncomendaId,
            Morador = n.Morador,
            WhatsApp = n.WhatsApp,
            Bloco = n.Bloco,
            Apartamento = n.Numero,
            TipoUnidade = n.TipoUnidade,
            Andar = n.Andar,
            Lote = n.Lote,
            Ocupante = n.Ocupante,
            NomeLoja = n.NomeLoja,
            Detalhe = n.Transportadora
        }));

        itens.AddRange(avisos.Select(a => new HistoricoAvisoItem
        {
            Chave = $"a-{a.Id}",
            Origem = "Aviso rápido",
            Tipo = NomeTipoAviso(a.Tipo),
            Status = StatusNotificacao.Enviada.ToString(),
            Data = a.DataEnvio,
            Condominio = a.Condominio,
            Morador = a.Morador,
            WhatsApp = a.WhatsApp,
            Bloco = a.Bloco,
            Apartamento = a.Numero,
            TipoUnidade = a.TipoUnidade,
            Andar = a.Andar,
            Lote = a.Lote,
            Ocupante = a.Ocupante,
            NomeLoja = a.NomeLoja,
            Detalhe = a.Descricao,
            EnviadoPor = a.EnviadoPor
        }));

        return itens
            .OrderByDescending(x => x.Data)
            .ToList();
    }

    private static string NomeTipoNotificacao(TipoNotificacao tipo) =>
        tipo switch
        {
            TipoNotificacao.EncomendaRecebida => "Aviso de chegada",
            TipoNotificacao.ConfirmacaoRetirada => "Confirmação de retirada",
            TipoNotificacao.Lembrete => "Lembrete de retirada",
            _ => "Notificação"
        };

    private static string NomeTipoAviso(TipoAviso tipo) =>
        tipo switch
        {
            TipoAviso.Motoboy => "Motoboy",
            TipoAviso.IFood => "iFood",
            TipoAviso.Visita => "Visita",
            TipoAviso.Comunicado => "Comunicado",
            _ => "Outro"
        };
}
