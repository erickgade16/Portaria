namespace Portaria.Application.Interfaces;

public record ResultadoEnvioWhatsApp(bool Sucesso, string? Erro = null);

// Porta de saída para o WhatsApp.
// Hoje usamos o envio simulado; quando a Cloud API da Meta estiver pronta,
// basta criar outra implementação e trocar o registro no Program.cs.
public interface IWhatsAppSender
{
    // true = nada é enviado de verdade (modo de teste).
    bool Simulado { get; }

    // telefone só com dígitos, já com DDI (ex.: 5511999998888).
    Task<ResultadoEnvioWhatsApp> EnviarTextoAsync(
        string telefone,
        string mensagem);
}
