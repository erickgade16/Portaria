namespace Portaria.Application.Interfaces;

// Envia notificações para o celular do morador. Nunca lança erro: se o envio
// falhar, o aviso continua registrado e aparece na lista do aplicativo.
public interface IPushSender
{
    Task EnviarAsync(
        IEnumerable<int> usuarioIds,
        string titulo,
        string mensagem,
        object? dados = null);
}
