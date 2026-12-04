namespace Portaria.Domain.Entities;

public enum StatusReserva
{
    Pendente = 1,
    Aprovada = 2,
    Recusada = 3,
    Cancelada = 4
}

// Área comum que o morador pode reservar (churrasqueira, salão, quadra...).
public class EspacoComum
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string Nome { get; set; } = string.Empty;

    public int? Capacidade { get; set; }

    public string? Regras { get; set; }

    // Horário em que o espaço pode ser reservado.
    public TimeSpan HoraAbertura { get; set; } = new(8, 0, 0);

    public TimeSpan HoraFechamento { get; set; } = new(22, 0, 0);

    // Quantas horas antes do início o morador precisa pedir.
    public int AntecedenciaMinimaHoras { get; set; }

    public bool Ativo { get; set; } = true;

    public Condominio Condominio { get; set; } = null!;
}

public class ReservaEspaco
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public int EspacoId { get; set; }

    public int ApartamentoId { get; set; }

    public int MoradorId { get; set; }

    public DateTime Data { get; set; }

    public TimeSpan HoraInicio { get; set; }

    public TimeSpan HoraFim { get; set; }

    public string? Observacao { get; set; }

    public StatusReserva Status { get; set; } = StatusReserva.Pendente;

    // Motivo informado pela equipe ao recusar ou cancelar.
    public string? Motivo { get; set; }

    public int? DecididaPorId { get; set; }

    public DateTime? DataDecisao { get; set; }

    public DateTime DataRegistro { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;

    public EspacoComum Espaco { get; set; } = null!;

    public Apartamento Apartamento { get; set; } = null!;

    public Usuario Morador { get; set; } = null!;
}
