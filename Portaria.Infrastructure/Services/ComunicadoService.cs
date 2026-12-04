using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.Comunicados;
using Portaria.Application.DTO.MoradorApp;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

public class ComunicadoService
{
    private const int TamanhoMaximoMensagem = 1000;
    private const int TamanhoMaximoResumo = 200;
    private const int MaximoMoradores = 2000;
    private const int MaximoAnexos = 5;
    private const int MaximoBytesImagem = 3 * 1024 * 1024;
    private const int MaximoBytesPdf = 5 * 1024 * 1024;
    private const int MaximoBytesTotal = 15 * 1024 * 1024;

    private readonly PortariaDbContext _context;
    private readonly IPushSender _push;
    private readonly IAvisoRepository _avisos;
    private readonly IUsuarioRepository _usuarios;
    private readonly IUsuarioLogado _usuarioLogado;

    public ComunicadoService(
        PortariaDbContext context,
        IPushSender push,
        IAvisoRepository avisos,
        IUsuarioRepository usuarios,
        IUsuarioLogado usuarioLogado)
    {
        _context = context;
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

        // Valida os anexos antes de enviar para qualquer morador.
        var anexos = LerAnexos(request.Anexos);

        // Registro do envio: alimenta o histórico e guarda os anexos.
        var comunicado = new Comunicado
        {
            CondominioId = _usuarioLogado.CondominioId,
            EnviadoPorId = _usuarioLogado.UsuarioId,
            Mensagem = mensagem,
            DataEnvio = DateTime.UtcNow,
            Anexos = anexos
        };

        _context.Comunicados.Add(comunicado);
        await _context.SaveChangesAsync();

        var comunicadoId = (int?)comunicado.Id;

        var enviadosIds = new List<int>();

        var resposta = new EnviarComunicadoResponse
        {
            Total = ids.Count
        };

        foreach (var id in ids)
        {
            var resultado = await EnviarParaMoradorAsync(
                id,
                mensagem,
                resumo,
                comunicadoId);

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

        comunicado.TotalEnviados = resposta.Enviados;
        comunicado.TotalFalhas = resposta.Falhas;
        await _context.SaveChangesAsync();

        return resposta;
    }

    private async Task<ComunicadoResultadoItem> EnviarParaMoradorAsync(
        int moradorId,
        string mensagem,
        string resumo,
        int? comunicadoId)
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

        var texto = Regex.Replace(
            mensagem,
            @"\{nome\}",
            PrimeiroNome(morador.Nome),
            RegexOptions.IgnoreCase);

        // Por enquanto o comunicado vai só pelo aplicativo: aviso na aba
        // Avisos + notificação no celular (enviada no fim do envio).
        await _avisos.AdicionarAsync(new AvisoMorador
        {
            CondominioId = morador.CondominioId.Value,
            ApartamentoId = morador.ApartamentoId.Value,
            MoradorId = morador.Id,
            EnviadoPorId = _usuarioLogado.UsuarioId,
            Tipo = TipoAviso.Comunicado,
            Descricao = resumo,
            Mensagem = texto,
            ComunicadoId = comunicadoId,
            DataEnvio = DateTime.UtcNow
        });

        item.Sucesso = true;
        return item;
    }

    // Histórico: um item por envio, do mais recente para o mais antigo.
    public async Task<List<ComunicadoHistoricoItem>> ListarAsync()
    {
        var origem = _context.Comunicados.AsNoTracking().AsQueryable();

        if (!EhSuperAdmin)
        {
            origem = origem.Where(
                x => x.CondominioId == _usuarioLogado.CondominioId);
        }

        var envios = await origem
            .OrderByDescending(x => x.DataEnvio)
            .Take(200)
            .Select(x => new
            {
                x.Id,
                x.DataEnvio,
                EnviadoPor = x.EnviadoPor.Nome,
                x.Mensagem,
                x.TotalEnviados,
                x.TotalFalhas
            })
            .ToListAsync();

        var ids = envios.Select(x => x.Id).ToList();

        var anexos = ids.Count == 0
            ? new List<(int ComunicadoId, ComunicadoAnexoInfo Info)>()
            : (await _context.ComunicadoAnexos
                    .AsNoTracking()
                    .Where(a => ids.Contains(a.ComunicadoId))
                    .OrderBy(a => a.Ordem)
                    .Select(a => new { a.Id, a.ComunicadoId, a.Nome, a.Tipo })
                    .ToListAsync())
                .Select(a => (
                    ComunicadoId: a.ComunicadoId,
                    Info: new ComunicadoAnexoInfo
                    {
                        Id = a.Id,
                        Nome = a.Nome,
                        Tipo = a.Tipo
                    }))
                .ToList();

        return envios.Select(x => new ComunicadoHistoricoItem
        {
            Id = x.Id,
            DataEnvio = x.DataEnvio,
            EnviadoPor = x.EnviadoPor,
            Mensagem = x.Mensagem,
            Enviados = x.TotalEnviados,
            Falhas = x.TotalFalhas,
            Anexos = anexos
                .Where(a => a.ComunicadoId == x.Id)
                .Select(a => a.Info)
                .ToList()
        }).ToList();
    }

    // Conteúdo de um anexo, para a equipe rever o que foi enviado.
    public async Task<AnexoArquivoResponse?> ObterAnexoAsync(int anexoId)
    {
        var anexo = await _context.ComunicadoAnexos
            .AsNoTracking()
            .Include(a => a.Comunicado)
            .FirstOrDefaultAsync(a => a.Id == anexoId);

        if (anexo == null ||
            (!EhSuperAdmin &&
             anexo.Comunicado.CondominioId != _usuarioLogado.CondominioId))
        {
            return null;
        }

        return new AnexoArquivoResponse
        {
            Nome = anexo.Nome,
            Tipo = anexo.Tipo,
            Base64 = Convert.ToBase64String(anexo.Conteudo)
        };
    }

    // Aceita fotos JPG/PNG e PDF; confere pelo conteúdo, não pelo nome.
    private static List<ComunicadoAnexo> LerAnexos(
        List<AnexoComunicadoRequest>? pedidos)
    {
        var lista = (pedidos ?? new List<AnexoComunicadoRequest>())
            .Where(x => !string.IsNullOrWhiteSpace(x.Base64))
            .ToList();

        if (lista.Count > MaximoAnexos)
        {
            throw new ArgumentException(
                $"Anexe no máximo {MaximoAnexos} arquivos.");
        }

        var anexos = new List<ComunicadoAnexo>();
        long total = 0;

        foreach (var pedido in lista)
        {
            var texto = pedido.Base64.Trim();
            var virgula = texto.IndexOf(',');

            if (texto.StartsWith("data:", StringComparison.OrdinalIgnoreCase) &&
                virgula > 0)
            {
                texto = texto[(virgula + 1)..];
            }

            byte[] bytes;

            try
            {
                bytes = Convert.FromBase64String(texto);
            }
            catch (FormatException)
            {
                throw new ArgumentException("Anexo inválido.");
            }

            string tipo;
            int limite;

            if (bytes.Length > 3 && bytes[0] == 0xFF && bytes[1] == 0xD8)
            {
                tipo = "image/jpeg";
                limite = MaximoBytesImagem;
            }
            else if (bytes.Length > 4 && bytes[0] == 0x89 && bytes[1] == 0x50 &&
                     bytes[2] == 0x4E && bytes[3] == 0x47)
            {
                tipo = "image/png";
                limite = MaximoBytesImagem;
            }
            else if (bytes.Length > 4 && bytes[0] == 0x25 && bytes[1] == 0x50 &&
                     bytes[2] == 0x44 && bytes[3] == 0x46)
            {
                tipo = "application/pdf";
                limite = MaximoBytesPdf;
            }
            else
            {
                throw new ArgumentException(
                    "Anexe apenas fotos (JPG ou PNG) ou arquivos PDF.");
            }

            if (bytes.Length == 0 || bytes.Length > limite)
            {
                throw new ArgumentException(
                    tipo == "application/pdf"
                        ? "Cada PDF deve ter no máximo 5 MB."
                        : "Cada foto deve ter no máximo 3 MB.");
            }

            total += bytes.Length;

            if (total > MaximoBytesTotal)
            {
                throw new ArgumentException(
                    "Os anexos somam mais de 15 MB. Envie menos arquivos.");
            }

            var nome = Path.GetFileName(pedido.Nome?.Trim() ?? string.Empty);

            if (string.IsNullOrWhiteSpace(nome))
            {
                nome = tipo == "application/pdf" ? "documento.pdf" : "foto.jpg";
            }

            if (nome.Length > 150)
            {
                nome = nome[^150..];
            }

            anexos.Add(new ComunicadoAnexo
            {
                Ordem = anexos.Count,
                Nome = nome,
                Tipo = tipo,
                Conteudo = bytes
            });
        }

        return anexos;
    }

    private static string PrimeiroNome(string? nome)
    {
        var primeiro = (nome ?? "")
            .Trim()
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .FirstOrDefault();

        return string.IsNullOrEmpty(primeiro) ? "morador" : primeiro;
    }
}
