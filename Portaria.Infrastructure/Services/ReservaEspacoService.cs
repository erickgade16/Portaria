using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.Reservas;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

public class ReservaEspacoService
{
    private const int DiasDeHistorico = 30;
    private const int MaximoHorasPorReserva = 12;

    private readonly PortariaDbContext _context;
    private readonly IPushSender _push;
    private readonly IUsuarioLogado _usuarioLogado;

    public ReservaEspacoService(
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

    // Agora no horário de Brasília.
    private static DateTime Agora => DateTime.UtcNow.AddHours(-3);

    private static string Hora(TimeSpan h) => h.ToString(@"hh\:mm");

    private static TimeSpan LerHora(string? texto, string campo)
    {
        if (!TimeSpan.TryParseExact(
                texto?.Trim(),
                @"hh\:mm",
                CultureInfo.InvariantCulture,
                out var hora) ||
            hora >= TimeSpan.FromHours(24))
        {
            throw new ArgumentException($"{campo} inválido. Use HH:mm.");
        }

        return hora;
    }

    // ---------------- Espaços (equipe) ----------------

    public async Task<List<EspacoResponse>> ListarEspacosAsync()
    {
        var consulta = _context.Espacos
            .AsNoTracking()
            .Include(x => x.Condominio)
            .AsQueryable();

        if (!EhSuperAdmin)
        {
            consulta = consulta.Where(
                x => x.CondominioId == _usuarioLogado.CondominioId);
        }

        var itens = await consulta
            .OrderBy(x => x.Condominio.Nome)
            .ThenBy(x => x.Nome)
            .ToListAsync();

        return itens.Select(MapearEspaco).ToList();
    }

    public async Task<EspacoResponse> CriarEspacoAsync(
        SalvarEspacoRequest request)
    {
        var condominioId = EhSuperAdmin
            ? request.CondominioId
            : _usuarioLogado.CondominioId;

        if (condominioId == null || condominioId <= 0)
        {
            throw new ArgumentException("Informe o condomínio.");
        }

        var condominioExiste = await _context.Condominios
            .AnyAsync(x => x.Id == condominioId);

        if (!condominioExiste || !TemAcesso(condominioId.Value))
        {
            throw new ArgumentException("Condomínio inválido.");
        }

        var espaco = new EspacoComum { CondominioId = condominioId.Value };

        Preencher(espaco, request);

        _context.Espacos.Add(espaco);
        await _context.SaveChangesAsync();

        return await ObterEspacoAsync(espaco.Id);
    }

    public async Task<EspacoResponse?> AtualizarEspacoAsync(
        int id,
        SalvarEspacoRequest request)
    {
        var espaco = await _context.Espacos.FirstOrDefaultAsync(x => x.Id == id);

        if (espaco == null || !TemAcesso(espaco.CondominioId))
        {
            return null;
        }

        Preencher(espaco, request);

        await _context.SaveChangesAsync();

        return await ObterEspacoAsync(espaco.Id);
    }

    private static void Preencher(EspacoComum espaco, SalvarEspacoRequest r)
    {
        var nome = r.Nome?.Trim() ?? string.Empty;

        if (nome.Length < 2 || nome.Length > 100)
        {
            throw new ArgumentException(
                "Informe o nome do espaço (2 a 100 caracteres).");
        }

        var regras = string.IsNullOrWhiteSpace(r.Regras)
            ? null
            : r.Regras.Trim();

        if ((regras?.Length ?? 0) > 1000)
        {
            throw new ArgumentException(
                "As regras devem ter no máximo 1000 caracteres.");
        }

        if (r.Capacidade is < 1 or > 5000)
        {
            throw new ArgumentException("Capacidade inválida.");
        }

        if (r.AntecedenciaMinimaHoras is < 0 or > 24 * 90)
        {
            throw new ArgumentException("Antecedência mínima inválida.");
        }

        var abre = LerHora(r.HoraAbertura, "Horário de abertura");
        var fecha = LerHora(r.HoraFechamento, "Horário de fechamento");

        if (fecha <= abre)
        {
            throw new ArgumentException(
                "O fechamento deve ser depois da abertura.");
        }

        espaco.Nome = nome;
        espaco.Capacidade = r.Capacidade;
        espaco.Regras = regras;
        espaco.HoraAbertura = abre;
        espaco.HoraFechamento = fecha;
        espaco.AntecedenciaMinimaHoras = r.AntecedenciaMinimaHoras;
        espaco.Ativo = r.Ativo;
    }

    private async Task<EspacoResponse> ObterEspacoAsync(int id)
    {
        var espaco = await _context.Espacos
            .AsNoTracking()
            .Include(x => x.Condominio)
            .FirstAsync(x => x.Id == id);

        return MapearEspaco(espaco);
    }

    // ---------------- Reservas (equipe) ----------------

    public async Task<List<ReservaResponse>> ListarAsync()
    {
        var desde = Agora.Date.AddDays(-DiasDeHistorico);

        var consulta = ConsultaReservas().Where(x => x.Data >= desde);

        if (!EhSuperAdmin)
        {
            consulta = consulta.Where(
                x => x.CondominioId == _usuarioLogado.CondominioId);
        }

        var itens = await consulta
            .OrderByDescending(x => x.Data)
            .ThenBy(x => x.HoraInicio)
            .ToListAsync();

        return itens.Select(Mapear).ToList();
    }

    public async Task<ReservaResponse?> AprovarAsync(int id)
    {
        var reserva = await ObterRastreadaAsync(id);

        if (reserva == null || !TemAcesso(reserva.CondominioId))
        {
            return null;
        }

        if (reserva.Status != StatusReserva.Pendente)
        {
            throw new InvalidOperationException(
                "Só é possível aprovar uma reserva pendente.");
        }

        if (reserva.Data.Date.Add(reserva.HoraFim) <= Agora)
        {
            throw new InvalidOperationException("Esta reserva já passou.");
        }

        if (await HaChoqueAsync(
                reserva.EspacoId,
                reserva.Data,
                reserva.HoraInicio,
                reserva.HoraFim,
                reserva.Id,
                apenasAprovadas: true))
        {
            throw new InvalidOperationException(
                "Já existe uma reserva aprovada nesse horário.");
        }

        reserva.Status = StatusReserva.Aprovada;
        Decidir(reserva, null);

        await _context.SaveChangesAsync();

        await AvisarMoradorAsync(
            reserva,
            "Reserva aprovada",
            $"Sua reserva de {reserva.Espaco.Nome} em {Descrever(reserva)} " +
            "foi aprovada.");

        return Mapear(reserva);
    }

    public async Task<ReservaResponse?> RecusarAsync(int id, string? motivo)
    {
        var reserva = await ObterRastreadaAsync(id);

        if (reserva == null || !TemAcesso(reserva.CondominioId))
        {
            return null;
        }

        if (reserva.Status != StatusReserva.Pendente)
        {
            throw new InvalidOperationException(
                "Só é possível recusar uma reserva pendente.");
        }

        reserva.Status = StatusReserva.Recusada;
        Decidir(reserva, motivo);

        await _context.SaveChangesAsync();

        await AvisarMoradorAsync(
            reserva,
            "Reserva recusada",
            $"Sua reserva de {reserva.Espaco.Nome} em {Descrever(reserva)} " +
            "foi recusada." + SufixoMotivo(reserva));

        return Mapear(reserva);
    }

    public async Task<ReservaResponse?> CancelarPelaEquipeAsync(
        int id,
        string? motivo)
    {
        var reserva = await ObterRastreadaAsync(id);

        if (reserva == null || !TemAcesso(reserva.CondominioId))
        {
            return null;
        }

        ValidarCancelavel(reserva);

        reserva.Status = StatusReserva.Cancelada;
        Decidir(reserva, motivo);

        await _context.SaveChangesAsync();

        await AvisarMoradorAsync(
            reserva,
            "Reserva cancelada",
            $"Sua reserva de {reserva.Espaco.Nome} em {Descrever(reserva)} " +
            "foi cancelada pela portaria." + SufixoMotivo(reserva));

        return Mapear(reserva);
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

    public async Task<List<EspacoResponse>> ListarEspacosDoMoradorAsync()
    {
        var morador = await ObterMoradorLogadoAsync();

        var itens = await _context.Espacos
            .AsNoTracking()
            .Include(x => x.Condominio)
            .Where(x => x.CondominioId == morador.CondominioId && x.Ativo)
            .OrderBy(x => x.Nome)
            .ToListAsync();

        return itens.Select(MapearEspaco).ToList();
    }

    public async Task<DisponibilidadeResponse?> DisponibilidadeAsync(
        int espacoId,
        DateTime data)
    {
        var morador = await ObterMoradorLogadoAsync();

        var espaco = await _context.Espacos
            .AsNoTracking()
            .Include(x => x.Condominio)
            .FirstOrDefaultAsync(x =>
                x.Id == espacoId &&
                x.CondominioId == morador.CondominioId &&
                x.Ativo);

        if (espaco == null)
        {
            return null;
        }

        var dia = data.Date;

        var ocupados = await _context.Reservas
            .AsNoTracking()
            .Where(x =>
                x.EspacoId == espacoId &&
                x.Data == dia &&
                (x.Status == StatusReserva.Pendente ||
                 x.Status == StatusReserva.Aprovada))
            .OrderBy(x => x.HoraInicio)
            .ToListAsync();

        return new DisponibilidadeResponse
        {
            Espaco = MapearEspaco(espaco),
            Data = dia,
            Ocupados = ocupados.Select(x => new HorarioOcupadoResponse
            {
                HoraInicio = Hora(x.HoraInicio),
                HoraFim = Hora(x.HoraFim),
                Situacao = x.Status == StatusReserva.Aprovada
                    ? "Aprovada"
                    : "Pendente",
                Minha = x.ApartamentoId == morador.ApartamentoId
            }).ToList()
        };
    }

    public async Task<List<ReservaResponse>> ListarDoMoradorAsync()
    {
        var morador = await ObterMoradorLogadoAsync();
        var desde = Agora.Date.AddDays(-DiasDeHistorico);

        var itens = await ConsultaReservas()
            .Where(x =>
                x.ApartamentoId == morador.ApartamentoId &&
                x.Data >= desde)
            .OrderByDescending(x => x.Data)
            .ThenBy(x => x.HoraInicio)
            .ToListAsync();

        return itens.Select(Mapear).ToList();
    }

    public async Task<ReservaResponse> CriarComoMoradorAsync(
        CriarReservaRequest request)
    {
        var morador = await ObterMoradorLogadoAsync();

        var espaco = await _context.Espacos.AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.Id == request.EspacoId &&
                x.CondominioId == morador.CondominioId &&
                x.Ativo);

        if (espaco == null)
        {
            throw new ArgumentException("Espaço inválido.");
        }

        var inicio = LerHora(request.HoraInicio, "Horário inicial");
        var fim = LerHora(request.HoraFim, "Horário final");
        var data = request.Data.Date;

        if (fim <= inicio)
        {
            throw new ArgumentException(
                "O horário final deve ser depois do inicial.");
        }

        if ((fim - inicio).TotalHours > MaximoHorasPorReserva)
        {
            throw new ArgumentException(
                $"A reserva pode ter no máximo {MaximoHorasPorReserva} horas.");
        }

        if (inicio < espaco.HoraAbertura || fim > espaco.HoraFechamento)
        {
            throw new ArgumentException(
                $"Este espaço funciona das {Hora(espaco.HoraAbertura)} " +
                $"às {Hora(espaco.HoraFechamento)}.");
        }

        var minimo = Agora.AddHours(espaco.AntecedenciaMinimaHoras);

        if (data.Add(inicio) < minimo)
        {
            throw new ArgumentException(
                espaco.AntecedenciaMinimaHoras > 0
                    ? $"Reserve com pelo menos {espaco.AntecedenciaMinimaHoras} " +
                      "hora(s) de antecedência."
                    : "Escolha um horário que ainda não passou.");
        }

        if (data > Agora.Date.AddDays(365))
        {
            throw new ArgumentException("Data muito distante.");
        }

        var observacao = string.IsNullOrWhiteSpace(request.Observacao)
            ? null
            : request.Observacao.Trim();

        if ((observacao?.Length ?? 0) > 200)
        {
            throw new ArgumentException(
                "A observação deve ter no máximo 200 caracteres.");
        }

        if (await HaChoqueAsync(espaco.Id, data, inicio, fim, null, false))
        {
            throw new InvalidOperationException(
                "Esse horário já está reservado. Escolha outro.");
        }

        var reserva = new ReservaEspaco
        {
            CondominioId = espaco.CondominioId,
            EspacoId = espaco.Id,
            ApartamentoId = morador.ApartamentoId!.Value,
            MoradorId = morador.Id,
            Data = data,
            HoraInicio = inicio,
            HoraFim = fim,
            Observacao = observacao,
            Status = StatusReserva.Pendente,
            DataRegistro = DateTime.UtcNow
        };

        _context.Reservas.Add(reserva);
        await _context.SaveChangesAsync();

        var criada = await ConsultaReservas().FirstAsync(x => x.Id == reserva.Id);

        return Mapear(criada);
    }

    public async Task<ReservaResponse?> CancelarComoMoradorAsync(int id)
    {
        var morador = await ObterMoradorLogadoAsync();
        var reserva = await ObterRastreadaAsync(id);

        if (reserva == null || reserva.ApartamentoId != morador.ApartamentoId)
        {
            return null;
        }

        ValidarCancelavel(reserva);

        reserva.Status = StatusReserva.Cancelada;
        reserva.Motivo = "Cancelada pelo morador.";
        reserva.DataDecisao = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Mapear(reserva);
    }

    // ---------------- Apoio ----------------

    private IQueryable<ReservaEspaco> ConsultaReservas() =>
        _context.Reservas
            .AsNoTracking()
            .Include(x => x.Condominio)
            .Include(x => x.Espaco)
            .Include(x => x.Apartamento)
            .Include(x => x.Morador);

    private Task<ReservaEspaco?> ObterRastreadaAsync(int id) =>
        _context.Reservas
            .Include(x => x.Condominio)
            .Include(x => x.Espaco)
            .Include(x => x.Apartamento)
            .Include(x => x.Morador)
            .FirstOrDefaultAsync(x => x.Id == id);

    private Task<bool> HaChoqueAsync(
        int espacoId,
        DateTime data,
        TimeSpan inicio,
        TimeSpan fim,
        int? ignorarId,
        bool apenasAprovadas) =>
        _context.Reservas.AnyAsync(x =>
            x.EspacoId == espacoId &&
            x.Data == data.Date &&
            x.Id != ignorarId &&
            (x.Status == StatusReserva.Aprovada ||
             (!apenasAprovadas && x.Status == StatusReserva.Pendente)) &&
            x.HoraInicio < fim &&
            x.HoraFim > inicio);

    private static void ValidarCancelavel(ReservaEspaco reserva)
    {
        if (reserva.Status != StatusReserva.Pendente &&
            reserva.Status != StatusReserva.Aprovada)
        {
            throw new InvalidOperationException(
                "Esta reserva não pode mais ser cancelada.");
        }
    }

    private void Decidir(ReservaEspaco reserva, string? motivo)
    {
        var texto = string.IsNullOrWhiteSpace(motivo) ? null : motivo.Trim();

        if ((texto?.Length ?? 0) > 200)
        {
            throw new ArgumentException(
                "O motivo deve ter no máximo 200 caracteres.");
        }

        reserva.Motivo = texto;
        reserva.DecididaPorId = _usuarioLogado.UsuarioId;
        reserva.DataDecisao = DateTime.UtcNow;
    }

    private static string SufixoMotivo(ReservaEspaco r) =>
        string.IsNullOrWhiteSpace(r.Motivo) ? "" : $" Motivo: {r.Motivo}";

    private static string Descrever(ReservaEspaco r) =>
        $"{r.Data:dd/MM} das {Hora(r.HoraInicio)} às {Hora(r.HoraFim)}";

    // Aviso na aba Avisos + notificação no celular do morador.
    private async Task AvisarMoradorAsync(
        ReservaEspaco reserva,
        string titulo,
        string mensagem)
    {
        _context.AvisosMoradores.Add(new AvisoMorador
        {
            CondominioId = reserva.CondominioId,
            ApartamentoId = reserva.ApartamentoId,
            MoradorId = reserva.MoradorId,
            EnviadoPorId = _usuarioLogado.UsuarioId,
            Tipo = TipoAviso.Comunicado,
            Descricao = titulo,
            Mensagem = mensagem,
            DataEnvio = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();

        await _push.EnviarAsync(
            new[] { reserva.MoradorId },
            titulo,
            mensagem,
            new { aba = "reservas" });
    }

    private static EspacoResponse MapearEspaco(EspacoComum x) => new()
    {
        Id = x.Id,
        CondominioId = x.CondominioId,
        CondominioNome = x.Condominio?.Nome ?? string.Empty,
        Nome = x.Nome,
        Capacidade = x.Capacidade,
        Regras = x.Regras,
        HoraAbertura = Hora(x.HoraAbertura),
        HoraFechamento = Hora(x.HoraFechamento),
        AntecedenciaMinimaHoras = x.AntecedenciaMinimaHoras,
        Ativo = x.Ativo
    };

    private static ReservaResponse Mapear(ReservaEspaco x)
    {
        var situacao = x.Status switch
        {
            StatusReserva.Aprovada =>
                x.Data.Date.Add(x.HoraFim) < Agora ? "Concluída" : "Aprovada",
            StatusReserva.Recusada => "Recusada",
            StatusReserva.Cancelada => "Cancelada",
            _ => "Pendente"
        };

        return new ReservaResponse
        {
            Id = x.Id,
            CondominioId = x.CondominioId,
            CondominioNome = x.Condominio.Nome,
            EspacoId = x.EspacoId,
            EspacoNome = x.Espaco.Nome,
            ApartamentoId = x.ApartamentoId,
            Bloco = x.Apartamento.Bloco,
            NumeroApartamento = x.Apartamento.Numero,
            TipoUnidade = x.Apartamento.Tipo,
            MoradorId = x.MoradorId,
            NomeMorador = x.Morador.Nome,
            WhatsAppMorador = x.Morador.WhatsApp,
            Data = x.Data,
            HoraInicio = Hora(x.HoraInicio),
            HoraFim = Hora(x.HoraFim),
            Observacao = x.Observacao,
            Status = x.Status,
            Situacao = situacao,
            Motivo = x.Motivo,
            DataRegistro = x.DataRegistro
        };
    }
}
