using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.Enquetes;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

public class EnqueteService
{
    private const int MinimoOpcoes = 2;
    private const int MaximoOpcoes = 10;

    private readonly PortariaDbContext _context;
    private readonly IPushSender _push;
    private readonly IUsuarioLogado _usuarioLogado;

    public EnqueteService(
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

    // Hoje no horário de Brasília.
    private static DateTime Hoje => DateTime.UtcNow.AddHours(-3).Date;

    private static bool EstaEncerrada(Enquete e) =>
        e.Encerrada || e.Prazo.Date < Hoje;

    // ---------------- Equipe ----------------

    public async Task<List<EnqueteResponse>> ListarAsync()
    {
        var consulta = _context.Enquetes.AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Opcoes)
            .AsQueryable();

        if (!EhSuperAdmin)
        {
            consulta = consulta.Where(
                x => x.CondominioId == _usuarioLogado.CondominioId);
        }

        var enquetes = await consulta
            .OrderByDescending(x => x.DataCriacao)
            .ToListAsync();

        return await MapearAsync(enquetes, null, true);
    }

    public async Task<EnqueteResponse> CriarAsync(CriarEnqueteRequest request)
    {
        var condominioId = EhSuperAdmin
            ? request.CondominioId
            : _usuarioLogado.CondominioId;

        if (condominioId == null || condominioId <= 0)
        {
            throw new ArgumentException("Informe o condomínio.");
        }

        var existe = await _context.Condominios
            .AnyAsync(x => x.Id == condominioId);

        if (!existe || !TemAcesso(condominioId.Value))
        {
            throw new ArgumentException("Condomínio inválido.");
        }

        var titulo = request.Titulo?.Trim() ?? string.Empty;

        if (titulo.Length < 3 || titulo.Length > 120)
        {
            throw new ArgumentException(
                "Informe o título (3 a 120 caracteres).");
        }

        var descricao = string.IsNullOrWhiteSpace(request.Descricao)
            ? null
            : request.Descricao.Trim();

        if ((descricao?.Length ?? 0) > 500)
        {
            throw new ArgumentException(
                "A descrição deve ter no máximo 500 caracteres.");
        }

        var prazo = request.Prazo.Date;

        if (prazo < Hoje)
        {
            throw new ArgumentException("O prazo não pode ser no passado.");
        }

        if (prazo > Hoje.AddDays(365))
        {
            throw new ArgumentException("Prazo muito distante.");
        }

        var opcoes = (request.Opcoes ?? new List<string>())
            .Select(x => x?.Trim() ?? string.Empty)
            .Where(x => x.Length > 0)
            .ToList();

        if (opcoes.Count < MinimoOpcoes || opcoes.Count > MaximoOpcoes)
        {
            throw new ArgumentException(
                $"Informe de {MinimoOpcoes} a {MaximoOpcoes} opções.");
        }

        if (opcoes.Any(x => x.Length > 100))
        {
            throw new ArgumentException(
                "Cada opção deve ter no máximo 100 caracteres.");
        }

        if (opcoes.Select(x => x.ToLowerInvariant()).Distinct().Count() !=
            opcoes.Count)
        {
            throw new ArgumentException("Há opções repetidas.");
        }

        var enquete = new Enquete
        {
            CondominioId = condominioId.Value,
            Titulo = titulo,
            Descricao = descricao,
            Prazo = prazo,
            ResultadoVisivelMoradores = request.ResultadoVisivelMoradores,
            CriadaPorId = _usuarioLogado.UsuarioId,
            DataCriacao = DateTime.UtcNow,
            Opcoes = opcoes
                .Select((texto, i) => new EnqueteOpcao
                {
                    Texto = texto,
                    Ordem = i
                })
                .ToList()
        };

        _context.Enquetes.Add(enquete);
        await _context.SaveChangesAsync();

        // Avisa os moradores no celular.
        var moradores = await _context.Usuarios
            .AsNoTracking()
            .Where(x =>
                x.CondominioId == condominioId &&
                x.Perfil == PerfilUsuario.Morador &&
                x.Ativo &&
                x.ApartamentoId != null)
            .Select(x => x.Id)
            .ToListAsync();

        if (moradores.Count > 0)
        {
            await _push.EnviarAsync(
                moradores,
                "Nova enquete",
                titulo,
                new { aba = "enquetes" });
        }

        var criada = await _context.Enquetes.AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Opcoes)
            .FirstAsync(x => x.Id == enquete.Id);

        return (await MapearAsync(new List<Enquete> { criada }, null, true))[0];
    }

    public async Task<EnqueteResponse?> EncerrarAsync(int id)
    {
        var enquete = await _context.Enquetes.FirstOrDefaultAsync(x => x.Id == id);

        if (enquete == null || !TemAcesso(enquete.CondominioId))
        {
            return null;
        }

        enquete.Encerrada = true;
        await _context.SaveChangesAsync();

        var completa = await _context.Enquetes.AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Opcoes)
            .FirstAsync(x => x.Id == id);

        return (await MapearAsync(new List<Enquete> { completa }, null, true))[0];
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

    public async Task<List<EnqueteResponse>> ListarDoMoradorAsync()
    {
        var morador = await ObterMoradorLogadoAsync();

        var enquetes = await _context.Enquetes.AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Opcoes)
            .Where(x => x.CondominioId == morador.CondominioId)
            .OrderByDescending(x => x.DataCriacao)
            .ToListAsync();

        return await MapearAsync(enquetes, morador.ApartamentoId, false);
    }

    public async Task<EnqueteResponse?> VotarAsync(int enqueteId, int opcaoId)
    {
        var morador = await ObterMoradorLogadoAsync();

        var enquete = await _context.Enquetes.AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Opcoes)
            .FirstOrDefaultAsync(x =>
                x.Id == enqueteId && x.CondominioId == morador.CondominioId);

        if (enquete == null)
        {
            return null;
        }

        if (EstaEncerrada(enquete))
        {
            throw new InvalidOperationException("Esta enquete já foi encerrada.");
        }

        if (!enquete.Opcoes.Any(x => x.Id == opcaoId))
        {
            throw new ArgumentException("Opção inválida.");
        }

        var jaVotou = await _context.EnqueteVotos.AnyAsync(x =>
            x.EnqueteId == enqueteId &&
            x.ApartamentoId == morador.ApartamentoId);

        if (jaVotou)
        {
            throw new InvalidOperationException("Sua unidade já votou nesta enquete.");
        }

        _context.EnqueteVotos.Add(new EnqueteVoto
        {
            EnqueteId = enqueteId,
            OpcaoId = opcaoId,
            ApartamentoId = morador.ApartamentoId!.Value,
            MoradorId = morador.Id,
            DataVoto = DateTime.UtcNow
        });

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Dois moradores da mesma unidade votando ao mesmo tempo.
            throw new InvalidOperationException("Sua unidade já votou nesta enquete.");
        }

        return (await MapearAsync(
            new List<Enquete> { enquete },
            morador.ApartamentoId,
            false))[0];
    }

    // ---------------- Apoio ----------------

    // verTudo: equipe vê sempre; morador só se a enquete liberar.
    private async Task<List<EnqueteResponse>> MapearAsync(
        List<Enquete> enquetes,
        int? apartamentoDoMorador,
        bool verTudo)
    {
        if (enquetes.Count == 0)
        {
            return new List<EnqueteResponse>();
        }

        var ids = enquetes.Select(x => x.Id).ToList();
        var condominios = enquetes.Select(x => x.CondominioId).Distinct().ToList();

        var votos = await _context.EnqueteVotos.AsNoTracking()
            .Where(x => ids.Contains(x.EnqueteId))
            .Select(x => new { x.EnqueteId, x.OpcaoId, x.ApartamentoId })
            .ToListAsync();

        var unidades = await _context.Apartamentos.AsNoTracking()
            .Where(x => x.Ativo && condominios.Contains(x.CondominioId))
            .GroupBy(x => x.CondominioId)
            .Select(g => new { CondominioId = g.Key, Total = g.Count() })
            .ToDictionaryAsync(x => x.CondominioId, x => x.Total);

        return enquetes.Select(e =>
        {
            var votosDaEnquete = votos.Where(v => v.EnqueteId == e.Id).ToList();
            var mostrar = verTudo || e.ResultadoVisivelMoradores;
            var total = votosDaEnquete.Count;

            return new EnqueteResponse
            {
                Id = e.Id,
                CondominioId = e.CondominioId,
                CondominioNome = e.Condominio.Nome,
                Titulo = e.Titulo,
                Descricao = e.Descricao,
                Prazo = e.Prazo,
                ResultadoVisivelMoradores = e.ResultadoVisivelMoradores,
                Situacao = EstaEncerrada(e) ? "Encerrada" : "Aberta",
                TotalVotos = mostrar ? total : null,
                TotalUnidades = unidades.GetValueOrDefault(e.CondominioId),
                DataCriacao = e.DataCriacao,
                MeuVotoOpcaoId = apartamentoDoMorador == null
                    ? null
                    : votosDaEnquete
                        .FirstOrDefault(v => v.ApartamentoId == apartamentoDoMorador)
                        ?.OpcaoId,
                Opcoes = e.Opcoes
                    .OrderBy(o => o.Ordem)
                    .Select(o =>
                    {
                        var n = votosDaEnquete.Count(v => v.OpcaoId == o.Id);

                        return new EnqueteOpcaoResponse
                        {
                            Id = o.Id,
                            Texto = o.Texto,
                            Votos = mostrar ? n : null,
                            Percentual = mostrar
                                ? (total == 0 ? 0 : (int)Math.Round(n * 100.0 / total))
                                : null
                        };
                    })
                    .ToList()
            };
        }).ToList();
    }
}
