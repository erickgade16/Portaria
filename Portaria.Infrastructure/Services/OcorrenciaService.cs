using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.Ocorrencias;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

public class OcorrenciaService
{
    private const int MaximoBytesFoto = 3 * 1024 * 1024;

    private readonly PortariaDbContext _context;
    private readonly IPushSender _push;
    private readonly IUsuarioLogado _usuarioLogado;

    public OcorrenciaService(
        PortariaDbContext context,
        IPushSender push,
        IUsuarioLogado usuarioLogado)
    {
        _context = context;
        _push = push;
        _usuarioLogado = usuarioLogado;
    }

    private bool EhSuperAdmin =>
        _usuarioLogado.Perfil == nameof(PerfilUsuario.SuperAdmin);

    private bool TemAcesso(int condominioId) =>
        EhSuperAdmin || _usuarioLogado.CondominioId == condominioId;

    private static string Situacao(StatusOcorrencia s) => s switch
    {
        StatusOcorrencia.EmAndamento => "Em andamento",
        StatusOcorrencia.Resolvida => "Resolvida",
        _ => "Aberta"
    };

    // Projeção que não carrega os bytes da foto.
    private IQueryable<OcorrenciaResponse> Consulta(
        IQueryable<Ocorrencia> origem) =>
        origem.AsNoTracking().Select(x => new OcorrenciaResponse
        {
            Id = x.Id,
            CondominioId = x.CondominioId,
            CondominioNome = x.Condominio.Nome,
            ApartamentoId = x.ApartamentoId,
            Bloco = x.Apartamento.Bloco,
            NumeroApartamento = x.Apartamento.Numero,
            TipoUnidade = x.Apartamento.Tipo,
            MoradorId = x.MoradorId,
            NomeMorador = x.Morador.Nome,
            WhatsAppMorador = x.Morador.WhatsApp,
            Titulo = x.Titulo,
            Descricao = x.Descricao,
            TemFoto = x.Foto != null,
            Status = x.Status,
            Resposta = x.Resposta,
            DataRegistro = x.DataRegistro,
            DataAtualizacao = x.DataAtualizacao,
            DataResolucao = x.DataResolucao
        });

    // ---------------- Equipe ----------------

    public async Task<List<OcorrenciaResponse>> ListarAsync()
    {
        var origem = _context.Ocorrencias.AsQueryable();

        if (!EhSuperAdmin)
        {
            origem = origem.Where(
                x => x.CondominioId == _usuarioLogado.CondominioId);
        }

        var itens = await Consulta(origem)
            .OrderByDescending(x => x.DataRegistro)
            .ToListAsync();

        // Abertas e em andamento primeiro; resolvidas no fim.
        return Completar(itens)
            .OrderBy(x => x.Status == StatusOcorrencia.Resolvida)
            .ToList();
    }

    public async Task<OcorrenciaFotoResponse?> ObterFotoAsync(int id)
    {
        var o = await _context.Ocorrencias
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id);

        if (o == null || o.Foto == null || !TemAcesso(o.CondominioId))
        {
            return null;
        }

        return Foto(o);
    }

    public async Task<OcorrenciaResponse?> AtualizarAsync(
        int id,
        AtualizarOcorrenciaRequest request)
    {
        if (!Enum.IsDefined(typeof(StatusOcorrencia), request.Status))
        {
            throw new ArgumentException("Status inválido.");
        }

        var resposta = string.IsNullOrWhiteSpace(request.Resposta)
            ? null
            : request.Resposta.Trim();

        if ((resposta?.Length ?? 0) > 500)
        {
            throw new ArgumentException(
                "A resposta deve ter no máximo 500 caracteres.");
        }

        var o = await _context.Ocorrencias.FirstOrDefaultAsync(x => x.Id == id);

        if (o == null || !TemAcesso(o.CondominioId))
        {
            return null;
        }

        var mudouStatus = o.Status != request.Status;
        var mudouResposta = o.Resposta != resposta;

        if (!mudouStatus && !mudouResposta)
        {
            return await ObterRespostaAsync(id);
        }

        o.Status = request.Status;
        o.Resposta = resposta;
        o.AtualizadaPorId = _usuarioLogado.UsuarioId;
        o.DataAtualizacao = DateTime.UtcNow;
        o.DataResolucao = request.Status == StatusOcorrencia.Resolvida
            ? DateTime.UtcNow
            : null;

        await _context.SaveChangesAsync();

        var titulo = mudouStatus
            ? request.Status switch
            {
                StatusOcorrencia.EmAndamento => "Ocorrência em andamento",
                StatusOcorrencia.Resolvida => "Ocorrência resolvida",
                _ => "Ocorrência reaberta"
            }
            : "Resposta sobre sua ocorrência";

        var mensagem = $"\"{o.Titulo}\": " +
            (mudouStatus
                ? $"agora está {Situacao(o.Status).ToLowerInvariant()}."
                : "a portaria enviou uma resposta.") +
            (resposta == null ? "" : $" {resposta}");

        await AvisarMoradorAsync(o, titulo, mensagem);

        return await ObterRespostaAsync(id);
    }

    // ---------------- Aplicativo do morador ----------------

    private async Task<Usuario> ObterMoradorLogadoAsync()
    {
        var morador = await _context.Usuarios
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == _usuarioLogado.UsuarioId);

        if (morador == null ||
            !morador.Ativo ||
            morador.Perfil != PerfilUsuario.Morador ||
            morador.ApartamentoId == null ||
            morador.CondominioId == null)
        {
            throw new InvalidOperationException("Morador inválido.");
        }

        return morador;
    }

    public async Task<List<OcorrenciaResponse>> ListarDoMoradorAsync()
    {
        var morador = await ObterMoradorLogadoAsync();

        var itens = await Consulta(
                _context.Ocorrencias.Where(
                    x => x.ApartamentoId == morador.ApartamentoId))
            .OrderByDescending(x => x.DataRegistro)
            .ToListAsync();

        return Completar(itens);
    }

    public async Task<OcorrenciaFotoResponse?> ObterFotoDoMoradorAsync(int id)
    {
        var morador = await ObterMoradorLogadoAsync();

        var o = await _context.Ocorrencias
            .AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.Id == id && x.ApartamentoId == morador.ApartamentoId);

        return o?.Foto == null ? null : Foto(o);
    }

    public async Task<OcorrenciaResponse> CriarComoMoradorAsync(
        CriarOcorrenciaRequest request)
    {
        var morador = await ObterMoradorLogadoAsync();

        var titulo = request.Titulo?.Trim() ?? string.Empty;
        var descricao = request.Descricao?.Trim() ?? string.Empty;

        if (titulo.Length < 3 || titulo.Length > 100)
        {
            throw new ArgumentException(
                "Informe um título (3 a 100 caracteres).");
        }

        if (descricao.Length < 5 || descricao.Length > 1000)
        {
            throw new ArgumentException(
                "Descreva o problema (5 a 1000 caracteres).");
        }

        byte[]? foto = null;
        string? tipo = null;

        if (!string.IsNullOrWhiteSpace(request.FotoBase64))
        {
            (foto, tipo) = LerFoto(request.FotoBase64);
        }

        var ocorrencia = new Ocorrencia
        {
            CondominioId = morador.CondominioId!.Value,
            ApartamentoId = morador.ApartamentoId!.Value,
            MoradorId = morador.Id,
            Titulo = titulo,
            Descricao = descricao,
            Foto = foto,
            FotoTipo = tipo,
            Status = StatusOcorrencia.Aberta,
            DataRegistro = DateTime.UtcNow
        };

        _context.Ocorrencias.Add(ocorrencia);
        await _context.SaveChangesAsync();

        return await ObterRespostaAsync(ocorrencia.Id);
    }

    // ---------------- Apoio ----------------

    private async Task<OcorrenciaResponse> ObterRespostaAsync(int id)
    {
        var item = await Consulta(_context.Ocorrencias.Where(x => x.Id == id))
            .FirstAsync();

        return Completar(new List<OcorrenciaResponse> { item })[0];
    }

    private static List<OcorrenciaResponse> Completar(
        List<OcorrenciaResponse> itens)
    {
        foreach (var i in itens)
        {
            i.Situacao = Situacao(i.Status);
        }

        return itens;
    }

    private static OcorrenciaFotoResponse Foto(Ocorrencia o) => new()
    {
        Tipo = o.FotoTipo ?? "image/jpeg",
        Base64 = Convert.ToBase64String(o.Foto!)
    };

    private static (byte[] Bytes, string Tipo) LerFoto(string base64)
    {
        var texto = base64.Trim();

        // Aceita o prefixo "data:image/jpeg;base64," se vier.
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
            throw new ArgumentException("Foto inválida.");
        }

        if (bytes.Length == 0 || bytes.Length > MaximoBytesFoto)
        {
            throw new ArgumentException("A foto deve ter no máximo 3 MB.");
        }

        if (bytes.Length > 3 && bytes[0] == 0xFF && bytes[1] == 0xD8)
        {
            return (bytes, "image/jpeg");
        }

        if (bytes.Length > 4 && bytes[0] == 0x89 && bytes[1] == 0x50 &&
            bytes[2] == 0x4E && bytes[3] == 0x47)
        {
            return (bytes, "image/png");
        }

        throw new ArgumentException("Envie uma foto JPG ou PNG.");
    }

    // Aviso na aba Avisos + notificação no celular do morador.
    private async Task AvisarMoradorAsync(
        Ocorrencia o,
        string titulo,
        string mensagem)
    {
        _context.AvisosMoradores.Add(new AvisoMorador
        {
            CondominioId = o.CondominioId,
            ApartamentoId = o.ApartamentoId,
            MoradorId = o.MoradorId,
            EnviadoPorId = _usuarioLogado.UsuarioId,
            Tipo = TipoAviso.Comunicado,
            Descricao = titulo,
            Mensagem = mensagem,
            DataEnvio = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();

        await _push.EnviarAsync(
            new[] { o.MoradorId },
            titulo,
            mensagem.Length > 120 ? mensagem[..120] + "…" : mensagem,
            new { aba = "ocorrencias" });
    }
}
