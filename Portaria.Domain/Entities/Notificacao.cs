namespace Portaria.Domain.Entities;

public class Notificacao
{
    public int Id { get; set; }

    public int EncomendaId { get; set; }

    public int MoradorId { get; set; }

    public TipoNotificacao Tipo { get; set; }

    public StatusNotificacao Status { get; set; }

    public DateTime? DataEnvio { get; set; }

    public DateTime? DataResposta { get; set; }

    public Encomenda Encomenda { get; set; } = null!;

    public Usuario Morador { get; set; } = null!;
}