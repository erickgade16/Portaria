using Microsoft.EntityFrameworkCore;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.API.Workers;

// Roda junto com a API. De tempos em tempos procura encomendas que continuam
// aguardando retirada há 24 horas ou mais e avisa o morador uma única vez
// (notificação no celular + aviso na lista do aplicativo).
public class EncomendaParadaWorker : BackgroundService
{
    private static readonly TimeSpan TempoParada = TimeSpan.FromHours(24);
    private static readonly TimeSpan Intervalo = TimeSpan.FromMinutes(15);
    private const int MaximoPorRodada = 200;

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<EncomendaParadaWorker> _logger;

    public EncomendaParadaWorker(
        IServiceScopeFactory scopeFactory,
        ILogger<EncomendaParadaWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Dá tempo da API subir e do banco ficar pronto.
        await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken);

        using var timer = new PeriodicTimer(Intervalo);

        do
        {
            try
            {
                await VerificarAsync(stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogWarning(
                    ex,
                    "Não foi possível verificar as encomendas paradas.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    private async Task VerificarAsync(CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();

        var context = scope.ServiceProvider
            .GetRequiredService<PortariaDbContext>();

        var push = scope.ServiceProvider
            .GetRequiredService<IPushSender>();

        var limite = DateTime.UtcNow - TempoParada;

        var paradas = await context.Encomendas
            .Where(x =>
                x.Status == StatusEncomenda.AguardandoRetirada &&
                x.DataRecebimento <= limite &&
                x.AlertaParadaEm == null)
            .OrderBy(x => x.DataRecebimento)
            .Take(MaximoPorRodada)
            .ToListAsync(ct);

        if (paradas.Count == 0)
        {
            return;
        }

        var agora = DateTime.UtcNow;

        // Marca antes de enviar: se algo falhar no push, não repete o aviso.
        foreach (var encomenda in paradas)
        {
            encomenda.AlertaParadaEm = agora;

            // Aparece na aba Avisos do aplicativo como lembrete.
            context.Notificacoes.Add(new Notificacao
            {
                EncomendaId = encomenda.Id,
                MoradorId = encomenda.MoradorId,
                Tipo = TipoNotificacao.Lembrete,
                Status = StatusNotificacao.Enviada,
                DataEnvio = agora
            });
        }

        await context.SaveChangesAsync(ct);

        foreach (var encomenda in paradas)
        {
            var origem = string.IsNullOrWhiteSpace(encomenda.Transportadora)
                ? string.Empty
                : $" ({encomenda.Transportadora.Trim()})";

            await push.EnviarAsync(
                new[] { encomenda.MoradorId },
                "Encomenda parada na portaria",
                $"Sua encomenda{origem} está na portaria há mais de 24 horas. Retire com o código que aparece no aplicativo.",
                new { aba = "encomendas" });
        }

        _logger.LogInformation(
            "{Quantidade} aviso(s) de encomenda parada enviado(s).",
            paradas.Count);
    }
}
