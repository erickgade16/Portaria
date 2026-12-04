using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.Classificados;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

public class AnuncioService
{
    private const int MaximoBytesFoto = 3 * 1024 * 1024;
    private const int MaximoFotos = 5;

    private readonly PortariaDbContext _context;
    private readonly IPushSender _push;
    private readonly IUsuarioLogado _usuarioLogado;

    public AnuncioService(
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

    private static string Situacao(StatusAnuncio s) => s.ToString();

    // Projeção que não carrega os bytes da foto.
    private IQueryable<AnuncioResponse> Consulta(
        IQueryable<Anuncio> origem) =>
        origem.AsNoTracking().Select(x => new AnuncioResponse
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
            Titulo = x.Titulo,
            Descricao = x.Descricao,
            Preco = x.Preco,
            FotoIds = x.Fotos.OrderBy(p => p.Ordem).Select(p => p.Id).ToList(),
            Contato = x.Contato,
            Status = x.Status,
            Motivo = x.Motivo,
            DataCriacao = x.DataCriacao
        });

    private static List<AnuncioResponse> Completar(
        List<AnuncioResponse> itens,
        int? moradorId,
        bool equipe)
    {
        foreach (var i in itens)
        {
            i.Situacao = Situacao(i.Status);
            i.Meu = moradorId != null && i.MoradorId == moradorId;

            // O contato só aparece para quem pode usá-lo.
            if (!equipe && !i.Meu && i.Status != StatusAnuncio.Aprovado)
            {
                i.Contato = null;
            }
        }

        return itens;
    }

    // ---------------- Equipe (moderação) ----------------

    public async Task<List<AnuncioResponse>> ListarAsync()
    {
        var origem = _context.Anuncios.AsQueryable();

        if (!EhSuperAdmin)
        {
            origem = origem.Where(
                x => x.CondominioId == _usuarioLogado.CondominioId);
        }

        var itens = await Consulta(origem)
            .OrderByDescending(x => x.DataCriacao)
            .ToListAsync();

        return Completar(itens, null, true);
    }

    // A equipe cadastra o anúncio em nome de um morador do condomínio.
    public async Task<AnuncioResponse> CriarPelaEquipeAsync(
        CriarAnuncioPelaEquipeRequest request)
    {
        var morador = await _context.Usuarios
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == request.MoradorId);

        if (morador == null ||
            !morador.Ativo ||
            morador.Perfil != PerfilUsuario.Morador ||
            morador.CondominioId == null ||
            morador.ApartamentoId == null ||
            !TemAcesso(morador.CondominioId.Value))
        {
            throw new ArgumentException("Morador inválido.");
        }

        var (titulo, descricao, contato) = Validar(request, morador);

        var fotos = LerFotos(request.FotosBase64);

        var anuncio = new Anuncio
        {
            CondominioId = morador.CondominioId.Value,
            ApartamentoId = morador.ApartamentoId.Value,
            MoradorId = morador.Id,
            Titulo = titulo,
            Descricao = descricao,
            Preco = request.Preco,
            Contato = contato,
            Fotos = fotos,
            Status = StatusAnuncio.Aprovado,
            DataCriacao = DateTime.UtcNow
        };

        _context.Anuncios.Add(anuncio);
        await _context.SaveChangesAsync();

        return await ObterRespostaAsync(anuncio.Id, null, true);
    }

    // Uma foto do anúncio, buscada só quando alguém clica nela.
    public async Task<AnuncioFotoResponse?> ObterFotoAsync(int fotoId)
    {
        var foto = await _context.AnuncioFotos.AsNoTracking()
            .Include(x => x.Anuncio)
            .FirstOrDefaultAsync(x => x.Id == fotoId);

        if (foto == null || !TemAcesso(foto.Anuncio.CondominioId))
        {
            return null;
        }

        return Foto(foto);
    }

    // A equipe só cancela: tira o anúncio do ar e avisa o vendedor.
    public async Task<AnuncioResponse?> RemoverPelaEquipeAsync(
        int id,
        string? motivo)
    {
        var a = await _context.Anuncios.FirstOrDefaultAsync(x => x.Id == id);

        if (a == null || !TemAcesso(a.CondominioId))
        {
            return null;
        }

        if (a.Status == StatusAnuncio.Removido)
        {
            throw new InvalidOperationException("Este anúncio já foi cancelado.");
        }

        a.Status = StatusAnuncio.Removido;
        Moderar(a, motivo);

        await _context.SaveChangesAsync();

        await AvisarVendedorAsync(
            a,
            "Anúncio cancelado",
            $"Seu anúncio \"{a.Titulo}\" foi cancelado pela administração." +
            (a.Motivo == null ? "" : $" Motivo: {a.Motivo}"));

        return await ObterRespostaAsync(id, null, true);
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

    // Anúncios aprovados do condomínio.
    public async Task<List<AnuncioResponse>> ListarDoMoradorAsync()
    {
        var morador = await ObterMoradorLogadoAsync();

        var itens = await Consulta(
                _context.Anuncios.Where(x =>
                    x.CondominioId == morador.CondominioId &&
                    x.Status == StatusAnuncio.Aprovado))
            .OrderByDescending(x => x.DataCriacao)
            .ToListAsync();

        return Completar(itens, morador.Id, false);
    }

    public async Task<List<AnuncioResponse>> ListarMeusAsync()
    {
        var morador = await ObterMoradorLogadoAsync();

        var itens = await Consulta(
                _context.Anuncios.Where(x =>
                    x.MoradorId == morador.Id &&
                    x.Status != StatusAnuncio.Removido))
            .OrderByDescending(x => x.DataCriacao)
            .ToListAsync();

        return Completar(itens, morador.Id, false);
    }

    public async Task<AnuncioFotoResponse?> ObterFotoDoMoradorAsync(int fotoId)
    {
        var morador = await ObterMoradorLogadoAsync();

        var foto = await _context.AnuncioFotos.AsNoTracking()
            .Where(x =>
                x.Id == fotoId &&
                x.Anuncio.CondominioId == morador.CondominioId &&
                (x.Anuncio.Status == StatusAnuncio.Aprovado ||
                 x.Anuncio.MoradorId == morador.Id))
            .FirstOrDefaultAsync();

        return foto == null ? null : Foto(foto);
    }

    // Valida os campos do anúncio e devolve os valores já tratados.
    private static (string Titulo, string? Descricao, string Contato) Validar(
        CriarAnuncioRequest request,
        Usuario morador)
    {
        var titulo = request.Titulo?.Trim() ?? string.Empty;

        if (titulo.Length < 3 || titulo.Length > 100)
        {
            throw new ArgumentException(
                "Informe um título (3 a 100 caracteres).");
        }

        var descricao = string.IsNullOrWhiteSpace(request.Descricao)
            ? null
            : request.Descricao.Trim();

        if ((descricao?.Length ?? 0) > 1000)
        {
            throw new ArgumentException(
                "A descrição deve ter no máximo 1000 caracteres.");
        }

        if (request.Preco is < 0 or > 99999999)
        {
            throw new ArgumentException("Preço inválido.");
        }

        var contato = SomenteDigitos(
            string.IsNullOrWhiteSpace(request.Contato)
                ? morador.WhatsApp
                : request.Contato);

        if (contato.Length is < 10 or > 13)
        {
            throw new ArgumentException(
                "Informe um WhatsApp para contato (com DDD).");
        }

        return (titulo, descricao, contato);
    }

    public async Task<AnuncioResponse> CriarComoMoradorAsync(
        CriarAnuncioRequest request)
    {
        var morador = await ObterMoradorLogadoAsync();

        var (titulo, descricao, contato) = Validar(request, morador);

        var fotos = LerFotos(request.FotosBase64);

        var anuncio = new Anuncio
        {
            CondominioId = morador.CondominioId!.Value,
            ApartamentoId = morador.ApartamentoId!.Value,
            MoradorId = morador.Id,
            Titulo = titulo,
            Descricao = descricao,
            Preco = request.Preco,
            Contato = contato,
            Fotos = fotos,
            // Publica na hora; a equipe só pode cancelar depois.
            Status = StatusAnuncio.Aprovado,
            DataCriacao = DateTime.UtcNow
        };

        _context.Anuncios.Add(anuncio);
        await _context.SaveChangesAsync();

        return await ObterRespostaAsync(anuncio.Id, morador.Id, false);
    }

    public async Task<AnuncioResponse?> EditarComoMoradorAsync(
        int id,
        EditarAnuncioRequest request)
    {
        var morador = await ObterMoradorLogadoAsync();

        var a = await _context.Anuncios
            .Include(x => x.Fotos)
            .FirstOrDefaultAsync(
                x => x.Id == id && x.MoradorId == morador.Id);

        if (a == null)
        {
            return null;
        }

        if (a.Status != StatusAnuncio.Aprovado)
        {
            throw new InvalidOperationException(
                "Só é possível editar um anúncio publicado.");
        }

        var (titulo, descricao, contato) = Validar(request, morador);

        var novas = LerFotos(request.FotosBase64);

        var remover = (request.RemoverFotoIds ?? new List<int>()).ToHashSet();

        var mantidas = a.Fotos.Where(x => !remover.Contains(x.Id)).ToList();

        if (mantidas.Count + novas.Count > MaximoFotos)
        {
            throw new ArgumentException(
                $"Cada anúncio pode ter no máximo {MaximoFotos} fotos.");
        }

        foreach (var foto in a.Fotos.Where(x => remover.Contains(x.Id)).ToList())
        {
            a.Fotos.Remove(foto);
            _context.AnuncioFotos.Remove(foto);
        }

        var proximaOrdem = mantidas.Count == 0 ? 0 : mantidas.Max(x => x.Ordem) + 1;

        foreach (var nova in novas)
        {
            nova.Ordem = proximaOrdem++;
            a.Fotos.Add(nova);
        }

        a.Titulo = titulo;
        a.Descricao = descricao;
        a.Preco = request.Preco;
        a.Contato = contato;

        await _context.SaveChangesAsync();

        return await ObterRespostaAsync(id, morador.Id, false);
    }

    public async Task<AnuncioResponse?> MarcarVendidoAsync(int id)
    {
        var morador = await ObterMoradorLogadoAsync();

        var a = await _context.Anuncios.FirstOrDefaultAsync(
            x => x.Id == id && x.MoradorId == morador.Id);

        if (a == null)
        {
            return null;
        }

        if (a.Status != StatusAnuncio.Aprovado)
        {
            throw new InvalidOperationException(
                "Só é possível marcar como vendido um anúncio publicado.");
        }

        a.Status = StatusAnuncio.Vendido;
        await _context.SaveChangesAsync();

        return await ObterRespostaAsync(id, morador.Id, false);
    }

    public async Task<AnuncioResponse?> RemoverComoMoradorAsync(int id)
    {
        var morador = await ObterMoradorLogadoAsync();

        var a = await _context.Anuncios.FirstOrDefaultAsync(
            x => x.Id == id && x.MoradorId == morador.Id);

        if (a == null || a.Status == StatusAnuncio.Removido)
        {
            return null;
        }

        a.Status = StatusAnuncio.Removido;
        await _context.SaveChangesAsync();

        return await ObterRespostaAsync(id, morador.Id, false);
    }

    // ---------------- Apoio ----------------

    private async Task<AnuncioResponse> ObterRespostaAsync(
        int id,
        int? moradorId,
        bool equipe)
    {
        var item = await Consulta(_context.Anuncios.Where(x => x.Id == id))
            .FirstAsync();

        return Completar(new List<AnuncioResponse> { item }, moradorId, equipe)[0];
    }

    private void Moderar(Anuncio a, string? motivo)
    {
        var texto = string.IsNullOrWhiteSpace(motivo) ? null : motivo.Trim();

        if ((texto?.Length ?? 0) > 200)
        {
            throw new ArgumentException(
                "O motivo deve ter no máximo 200 caracteres.");
        }

        a.Motivo = texto;
        a.ModeradoPorId = _usuarioLogado.UsuarioId;
        a.DataModeracao = DateTime.UtcNow;
    }

    private static string SomenteDigitos(string? valor) =>
        new((valor ?? string.Empty).Where(char.IsDigit).ToArray());

    private static AnuncioFotoResponse Foto(AnuncioFoto f) => new()
    {
        Tipo = f.Tipo,
        Base64 = Convert.ToBase64String(f.Foto)
    };

    // Valida e converte as fotos enviadas (no máximo 5).
    private static List<AnuncioFoto> LerFotos(List<string>? base64)
    {
        var lista = (base64 ?? new List<string>())
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .ToList();

        if (lista.Count > MaximoFotos)
        {
            throw new ArgumentException(
                $"Cada anúncio pode ter no máximo {MaximoFotos} fotos.");
        }

        var fotos = new List<AnuncioFoto>();

        foreach (var item in lista)
        {
            var (bytes, tipo) = LerFoto(item);

            fotos.Add(new AnuncioFoto
            {
                Ordem = fotos.Count,
                Foto = bytes,
                Tipo = tipo
            });
        }

        return fotos;
    }

    private static (byte[] Bytes, string Tipo) LerFoto(string base64)
    {
        var texto = base64.Trim();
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

    // Aviso na aba Avisos + notificação no celular do vendedor.
    private async Task AvisarVendedorAsync(
        Anuncio a,
        string titulo,
        string mensagem)
    {
        _context.AvisosMoradores.Add(new AvisoMorador
        {
            CondominioId = a.CondominioId,
            ApartamentoId = a.ApartamentoId,
            MoradorId = a.MoradorId,
            EnviadoPorId = _usuarioLogado.UsuarioId,
            Tipo = TipoAviso.Comunicado,
            Descricao = titulo,
            Mensagem = mensagem,
            DataEnvio = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();

        await _push.EnviarAsync(
            new[] { a.MoradorId },
            titulo,
            mensagem.Length > 120 ? mensagem[..120] + "…" : mensagem,
            new { aba = "classificados" });
    }
}
