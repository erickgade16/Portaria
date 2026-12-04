using Portaria.Domain.Entities;

namespace Portaria.Application.DTO.Reservas;

public class SalvarEspacoRequest
{
    // Só o SuperAdmin informa; os demais usam o condomínio deles.
    public int? CondominioId { get; set; }

    public string Nome { get; set; } = string.Empty;

    public int? Capacidade { get; set; }

    public string? Regras { get; set; }

    // "HH:mm"
    public string HoraAbertura { get; set; } = "08:00";

    public string HoraFechamento { get; set; } = "22:00";

    public int AntecedenciaMinimaHoras { get; set; }

    public bool Ativo { get; set; } = true;
}

public class EspacoResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string CondominioNome { get; set; } = string.Empty;

    public string Nome { get; set; } = string.Empty;

    public int? Capacidade { get; set; }

    public string? Regras { get; set; }

    public string HoraAbertura { get; set; } = string.Empty;

    public string HoraFechamento { get; set; } = string.Empty;

    public int AntecedenciaMinimaHoras { get; set; }

    public bool Ativo { get; set; }
}

public class CriarReservaRequest
{
    public int EspacoId { get; set; }

    public DateTime Data { get; set; }

    // "HH:mm"
    public string HoraInicio { get; set; } = string.Empty;

    public string HoraFim { get; set; } = string.Empty;

    public string? Observacao { get; set; }
}

public class MotivoRequest
{
    public string? Motivo { get; set; }
}

public class ReservaResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string CondominioNome { get; set; } = string.Empty;

    public int EspacoId { get; set; }

    public string EspacoNome { get; set; } = string.Empty;

    public int ApartamentoId { get; set; }

    public string? Bloco { get; set; }

    public string NumeroApartamento { get; set; } = string.Empty;

    public TipoUnidade TipoUnidade { get; set; }

    public int MoradorId { get; set; }

    public string NomeMorador { get; set; } = string.Empty;

    public string? WhatsAppMorador { get; set; }

    public DateTime Data { get; set; }

    public string HoraInicio { get; set; } = string.Empty;

    public string HoraFim { get; set; } = string.Empty;

    public string? Observacao { get; set; }

    public StatusReserva Status { get; set; }

    // Pendente, Aprovada, Recusada, Cancelada, Concluída
    public string Situacao { get; set; } = string.Empty;

    public string? Motivo { get; set; }

    public DateTime DataRegistro { get; set; }
}

public class HorarioOcupadoResponse
{
    public string HoraInicio { get; set; } = string.Empty;

    public string HoraFim { get; set; } = string.Empty;

    public string Situacao { get; set; } = string.Empty;

    // Só é true para a reserva do próprio apartamento.
    public bool Minha { get; set; }
}

public class DisponibilidadeResponse
{
    public EspacoResponse Espaco { get; set; } = null!;

    public DateTime Data { get; set; }

    public List<HorarioOcupadoResponse> Ocupados { get; set; } = new();
}
