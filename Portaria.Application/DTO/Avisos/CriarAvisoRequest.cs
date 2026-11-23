namespace Portaria.Application.DTO.Avisos;

public class CriarAvisoRequest
{
    public int ApartamentoId { get; set; }

    public int MoradorId { get; set; }

    public TipoAviso Tipo { get; set; }

    public string? Descricao { get; set; }
}
