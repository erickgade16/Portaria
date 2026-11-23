namespace Portaria.Application.DTO.Encomendas;

public class NotificacaoResponse
{
    public int Id { get; set; }

    public int EncomendaId { get; set; }

    public int MoradorId { get; set; }

    public string NomeMorador { get; set; } = string.Empty;

    public TipoNotificacao Tipo { get; set; }

    public StatusNotificacao Status { get; set; }

    public DateTime? DataEnvio { get; set; }

    public DateTime? DataResposta { get; set; }
}
