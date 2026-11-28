using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.Relatorios;
using Portaria.Application.Interfaces;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

public class RelatorioService
{
    private const int MaximoDias = 366;

    private readonly PortariaDbContext _context;
    private readonly IUsuarioLogado _usuarioLogado;

    public RelatorioService(
        PortariaDbContext context,
        IUsuarioLogado usuarioLogado)
    {
        _context = context;
        _usuarioLogado = usuarioLogado;
    }

    private bool EhSuperAdmin =>
        _usuarioLogado.Perfil == nameof(PerfilUsuario.SuperAdmin);

    // inicio e fim são instantes em UTC: [inicio, fim). fusoMinutos é o
    // fuso de quem pediu (Brasil = -180), usado só para agrupar por dia.
    public async Task<RelatorioEncomendasResponse> GerarEncomendasAsync(
        DateTime inicio,
        DateTime fim,
        int? condominioId,
        int fusoMinutos)
    {
        if (fim <= inicio)
        {
            throw new ArgumentException(
                "A data final deve ser depois da inicial.");
        }

        if ((fim - inicio).TotalDays > MaximoDias)
        {
            throw new ArgumentException(
                "O período máximo do relatório é de 1 ano.");
        }

        if (fusoMinutos < -840 || fusoMinutos > 840)
        {
            throw new ArgumentException("Fuso horário inválido.");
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

        var consulta = _context.Encomendas.AsNoTracking();

        if (condominio.HasValue)
        {
            consulta = consulta.Where(x =>
                x.CondominioId == condominio.Value);
        }

        var recebidas = await consulta
            .Where(x =>
                x.DataRecebimento >= inicio &&
                x.DataRecebimento < fim)
            .OrderByDescending(x => x.DataRecebimento)
            .Select(x => new
            {
                x.Id,
                x.Ano,
                x.Sequencial,
                x.DataRecebimento,
                x.DataRetirada,
                x.Status,
                x.Transportadora,
                x.CodigoRastreio,
                x.Observacao,
                NomeCondominio = x.Condominio.Nome,
                Bloco = x.Apartamento.Bloco,
                NumeroApartamento = x.Apartamento.Numero,
                TipoUnidade = x.Apartamento.Tipo,
                NomeMorador = x.Morador.Nome,
                WhatsAppMorador = x.Morador.WhatsApp,
                NomeRecebidaPor = x.RecebidaPor.Nome,
                NomeRetiradaPor = x.RetiradaPor != null
                    ? x.RetiradaPor.Nome
                    : null
            })
            .ToListAsync();

        var datasRetirada = await consulta
            .Where(x =>
                x.DataRetirada != null &&
                x.DataRetirada >= inicio &&
                x.DataRetirada < fim)
            .Select(x => x.DataRetirada!.Value)
            .ToListAsync();

        static double Horas(DateTime recebimento, DateTime retirada) =>
            Math.Max(0, (retirada - recebimento).TotalHours);

        var temposRetirada = recebidas
            .Where(x =>
                x.Status == StatusEncomenda.Retirada &&
                x.DataRetirada != null)
            .Select(x => Horas(x.DataRecebimento, x.DataRetirada!.Value))
            .ToList();

        // Por dia (no fuso do usuário), com os dias sem movimento zerados.
        var deslocamento = TimeSpan.FromMinutes(fusoMinutos);

        DateTime Dia(DateTime instante) =>
            instante.Add(deslocamento).Date;

        var recebidasPorDia = recebidas
            .GroupBy(x => Dia(x.DataRecebimento))
            .ToDictionary(g => g.Key, g => g.Count());

        var retiradasPorDia = datasRetirada
            .GroupBy(Dia)
            .ToDictionary(g => g.Key, g => g.Count());

        var porDia = new List<RelatorioDia>();
        var ultimoDia = Dia(fim.AddTicks(-1));

        for (var dia = Dia(inicio); dia <= ultimoDia; dia = dia.AddDays(1))
        {
            porDia.Add(new RelatorioDia
            {
                Data = dia.ToString("yyyy-MM-dd"),
                Recebidas = recebidasPorDia.GetValueOrDefault(dia),
                Retiradas = retiradasPorDia.GetValueOrDefault(dia)
            });
        }

        // Por transportadora (ignora maiúsculas e espaços sobrando).
        var porTransportadora = recebidas
            .GroupBy(x => (x.Transportadora ?? string.Empty)
                .Trim()
                .ToLowerInvariant())
            .Select(g => new RelatorioTransportadora
            {
                Nome = g.Key == string.Empty
                    ? "Sem transportadora"
                    : g.First().Transportadora!.Trim(),
                Total = g.Count(),
                Retiradas = g.Count(x =>
                    x.Status == StatusEncomenda.Retirada),
                Aguardando = g.Count(x =>
                    x.Status == StatusEncomenda.AguardandoRetirada),
                TempoMedioRetiradaHoras = Media(g
                    .Where(x =>
                        x.Status == StatusEncomenda.Retirada &&
                        x.DataRetirada != null)
                    .Select(x => Horas(
                        x.DataRecebimento,
                        x.DataRetirada!.Value)))
            })
            .OrderByDescending(x => x.Total)
            .ThenBy(x => x.Nome)
            .ToList();

        return new RelatorioEncomendasResponse
        {
            Inicio = inicio,
            Fim = fim,
            Total = recebidas.Count,
            Aguardando = recebidas.Count(x =>
                x.Status == StatusEncomenda.AguardandoRetirada),
            Retiradas = recebidas.Count(x =>
                x.Status == StatusEncomenda.Retirada),
            Contestadas = recebidas.Count(x =>
                x.Status == StatusEncomenda.Contestada),
            TempoMedioRetiradaHoras = Media(temposRetirada),
            MaiorTempoRetiradaHoras = temposRetirada.Count == 0
                ? null
                : Math.Round(temposRetirada.Max(), 1),
            PorDia = porDia,
            PorTransportadora = porTransportadora,
            Itens = recebidas
                .Select(x => new RelatorioEncomendaItem
                {
                    Id = x.Id,
                    Numero = x.Sequencial > 0
                        ? $"{x.Ano}-{x.Sequencial:0000}"
                        : null,
                    Condominio = x.NomeCondominio,
                    DataRecebimento = x.DataRecebimento,
                    DataRetirada = x.DataRetirada,
                    Bloco = x.Bloco,
                    Apartamento = x.NumeroApartamento,
                    TipoUnidade = x.TipoUnidade,
                    Morador = x.NomeMorador,
                    WhatsApp = x.WhatsAppMorador,
                    Transportadora = x.Transportadora,
                    CodigoRastreio = x.CodigoRastreio,
                    Status = x.Status.ToString(),
                    RecebidaPor = x.NomeRecebidaPor,
                    RetiradaPor = x.NomeRetiradaPor,
                    TempoRetiradaHoras =
                        x.Status == StatusEncomenda.Retirada &&
                        x.DataRetirada != null
                            ? Math.Round(
                                Horas(x.DataRecebimento, x.DataRetirada.Value),
                                1)
                            : null,
                    Observacao = x.Observacao
                })
                .ToList()
        };
    }

    private static double? Media(IEnumerable<double> horas)
    {
        var lista = horas.ToList();

        return lista.Count == 0
            ? null
            : Math.Round(lista.Average(), 1);
    }
}
