using Microsoft.Extensions.Logging;
using Portaria.Application.Interfaces;

namespace Portaria.Infrastructure.Services;

// Finge que enviou: só registra no log. Serve para testar a tela de
// Comunicados antes de existir a integração real com a Meta.
public class WhatsAppSenderSimulado : IWhatsAppSender
{
    private readonly ILogger<WhatsAppSenderSimulado> _logger;

    public WhatsAppSenderSimulado(ILogger<WhatsAppSenderSimulado> logger)
    {
        _logger = logger;
    }

    public bool Simulado => true;

    public Task<ResultadoEnvioWhatsApp> EnviarTextoAsync(
        string telefone,
        string mensagem)
    {
        _logger.LogInformation(
            "WhatsApp SIMULADO para {Telefone}: {Mensagem}",
            telefone,
            mensagem);

        return Task.FromResult(new ResultadoEnvioWhatsApp(true));
    }
}
