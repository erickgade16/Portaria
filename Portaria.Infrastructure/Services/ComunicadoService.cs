using System.Text.RegularExpressions;
using Portaria.Application.DTO.Comunicados;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Services;

public class ComunicadoService
{
    private const int TamanhoMaximoMensagem = 1000;
    private const int TamanhoMaximoResumo = 200;
    private const int MaximoMoradores = 500;

    private readonly IWhatsAppSender _whatsApp;
    private readonly IPushSender _push;
    private readonly IAvisoRepository _avisos;
    private readonly IUsuarioRepository _usuarios;
    private readonly IUsuarioLogado _usuarioLogado;

    public ComunicadoService(
        IWhatsAppSender whatsApp,
        IPushSender push,
        IAvisoRepository avisos,
        IUsuarioRepository usuarios,
        IUsuarioLogado usuarioLogado)
    {
        _whatsApp = whatsApp;
        _push = push;
        _avisos = avisos;
        _usuarios = usuarios;
        _usuarioLogado = usuarioLogado;
    }

    private bool EhSuperAdmin =>
        _usuarioLogado.Perfil == nameof(PerfilUsuario.SuperAdmin);

    private bool TemAcesso(int condominioId) =>
        EhSuperAdmin || _usuarioLogado.CondominioId == condominioId;

    public async Task<EnviarComunicadoResponse> EnviarAsync(
        EnviarComunicadoRequest request)
    {
        var mensagem = request.Mensagem?.Trim() ?? string.Empty;

        if (mensagem.Length < 5)
        {
            throw new ArgumentException("Escreva a mensagem do comunicado.");
        }

        if (mensagem.Length > TamanhoMaximoMensagem)
        {
            throw new ArgumentException(
                $"A mensagem deve ter no máximo {TamanhoMaximoMensagem} caracteres.");
        }

        var ids = (request.MoradorIds ?? new List<int>())
            .Where(id => id > 0)
            .Distinct()
            .ToList();

        if (ids.Count == 0)
        {
            throw new ArgumentException("Selecione ao menos um morador.");
        }

        if (ids.Count > MaximoMoradores)
        {
            throw new ArgumentException(
                $"Selecione no máximo {MaximoMoradores} moradores por envio.");
        }

        // Resumo guardado no histórico: texto sem o {nome}. Tira a saudação
        // junto ("Olá, {nome}! ") para não sobrar "Olá, !".
        var semSaudacao = Regex.Replace(
            mensagem,
            @"(?:(?:ol[aá]|oi)[,\s]*)?\{nome\}\s*[!,.:]?\s*",
            "",
            RegexOptions.IgnoreCase);

        var resumo = Regex.Replace(semSaudacao, @"\s+", " ").Trim();

        if (resumo.Length > TamanhoMaximoResumo)
        {
            resumo = resumo[..TamanhoMaximoResumo];
        }

        var enviadosIds = new List<int>();

        var resposta = new EnviarComunicadoResponse
        {
            Simulado = _whatsApp.Simulado,
            Total = ids.Count
        };

        foreach (var id in ids)
        {
            var resultado = await EnviarParaMoradorAsync(id, mensagem, resumo);

            resposta.Resultados.Add(resultado);

            if (resultado.Sucesso)
            {
                enviadosIds.Add(id);
            }
        }

        if (enviadosIds.Count > 0)
        {
            await _push.EnviarAsync(
                enviadosIds,
                "Comunicado da portaria",
                resumo.Length > 120 ? resumo[..120] + "…" : resumo,
                new { aba = "avisos" });
        }

        resposta.Enviados = resposta.Resultados.Count(r => r.Sucesso);
        resposta.Falhas = resposta.Total - resposta.Enviados;

        return resposta;
    }

    private async Task<ComunicadoResultadoItem> EnviarParaMoradorAsync(
        int moradorId,
        string mensagem,
        string resumo)
    {
        var item = new ComunicadoResultadoItem { MoradorId = moradorId };

        var morador = await _usuarios.ObterPorIdAsync(moradorId);

        if (morador == null ||
            !morador.Ativo ||
            morador.Perfil != PerfilUsuario.Morador ||
            morador.CondominioId == null ||
            morador.ApartamentoId == null ||
            !TemAcesso(morador.CondominioId.Value))
        {
            item.Erro = "Morador inválido.";
            return item;
        }

        var telefone = NormalizarTelefone(morador.WhatsApp);

        if (telefone == null)
        {
            item.Erro = "Morador sem WhatsApp válido.";
            return item;
        }

        var texto = Regex.Replace(
            mensagem,
            @"\{nome\}",
            PrimeiroNome(morador.Nome),
            RegexOptions.IgnoreCase);

        try
        {
            var envio = await _whatsApp.EnviarTextoAsync(telefone, texto);

            if (!envio.Sucesso)
            {
                item.Erro = envio.Erro ?? "Falha ao enviar pelo WhatsApp.";
                return item;
            }
        }
        catch (Exception)
        {
            item.Erro = "Falha ao enviar pelo WhatsApp.";
            return item;
        }

        await _avisos.AdicionarAsync(new AvisoMorador
        {
            CondominioId = morador.CondominioId.Value,
            ApartamentoId = morador.ApartamentoId.Value,
            MoradorId = morador.Id,
            EnviadoPorId = _usuarioLogado.UsuarioId,
            Tipo = TipoAviso.Comunicado,
            Descricao = resumo,
            Mensagem = texto,
            DataEnvio = DateTime.UtcNow
        });

        item.Sucesso = true;
        return item;
    }

    private static string PrimeiroNome(string? nome)
    {
        var primeiro = (nome ?? "")
            .Trim()
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .FirstOrDefault();

        return string.IsNullOrEmpty(primeiro) ? "morador" : primeiro;
    }

    // Só dígitos, com DDI 55 quando vier sem.
    private static string? NormalizarTelefone(string? whatsApp)
    {
        var digitos = new string((whatsApp ?? "").Where(char.IsDigit).ToArray());

        if (digitos.Length is 10 or 11)
        {
            digitos = "55" + digitos;
        }

        return digitos.Length >= 12 ? digitos : null;
    }
}
