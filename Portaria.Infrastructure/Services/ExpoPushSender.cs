using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Portaria.Application.Interfaces;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

// Envio de notificações pelo serviço de push do Expo (grátis, sem conta).
// O token de cada aparelho é guardado em DispositivosPush.
public class ExpoPushSender : IPushSender
{
    private const string Url = "https://exp.host/--/api/v2/push/send";
    private const int LoteMaximo = 100;

    private readonly HttpClient _http;
    private readonly PortariaDbContext _context;
    private readonly ILogger<ExpoPushSender> _logger;

    public ExpoPushSender(
        HttpClient http,
        PortariaDbContext context,
        ILogger<ExpoPushSender> logger)
    {
        _http = http;
        _context = context;
        _logger = logger;

        _http.Timeout = TimeSpan.FromSeconds(10);
    }

    public async Task EnviarAsync(
        IEnumerable<int> usuarioIds,
        string titulo,
        string mensagem,
        object? dados = null)
    {
        try
        {
            var ids = usuarioIds.Distinct().ToList();

            var tokens = await _context.DispositivosPush
                .AsNoTracking()
                .Where(x => ids.Contains(x.UsuarioId))
                .Select(x => x.Token)
                .ToListAsync();

            for (var i = 0; i < tokens.Count; i += LoteMaximo)
            {
                var lote = tokens.Skip(i).Take(LoteMaximo).ToList();

                await EnviarLoteAsync(lote, titulo, mensagem, dados);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Não foi possível enviar a notificação push.");
        }
    }

    private async Task EnviarLoteAsync(
        List<string> tokens,
        string titulo,
        string mensagem,
        object? dados)
    {
        var corpo = tokens
            .Select(token => new
            {
                to = token,
                title = titulo,
                body = mensagem,
                sound = "default",
                channelId = "default",
                data = dados
            })
            .ToList();

        using var resposta = await _http.PostAsJsonAsync(Url, corpo);

        var json = await resposta.Content.ReadAsStringAsync();

        if (!resposta.IsSuccessStatusCode)
        {
            _logger.LogWarning(
                "Expo push respondeu {Status}: {Corpo}",
                (int)resposta.StatusCode,
                json);

            return;
        }

        // Aparelho que desinstalou o app: apaga o token para não insistir.
        using var documento = JsonDocument.Parse(json);

        if (!documento.RootElement.TryGetProperty("data", out var resultados) ||
            resultados.ValueKind != JsonValueKind.Array)
        {
            return;
        }

        var invalidos = new List<string>();
        var posicao = 0;

        foreach (var resultado in resultados.EnumerateArray())
        {
            if (posicao >= tokens.Count)
            {
                break;
            }

            var token = tokens[posicao++];

            if (resultado.TryGetProperty("status", out var status) &&
                status.GetString() == "error" &&
                resultado.TryGetProperty("details", out var detalhes) &&
                detalhes.TryGetProperty("error", out var erro) &&
                erro.GetString() == "DeviceNotRegistered")
            {
                invalidos.Add(token);
            }
        }

        if (invalidos.Count > 0)
        {
            var remover = await _context.DispositivosPush
                .Where(x => invalidos.Contains(x.Token))
                .ToListAsync();

            _context.DispositivosPush.RemoveRange(remover);

            await _context.SaveChangesAsync();
        }
    }
}
