namespace Portaria.Application.DTO.Encomendas;

public class RegistrarRetiradaRequest
{
    public int MoradorId { get; set; }

    // Código de 4 dígitos informado pelo morador.
    public string? Codigo { get; set; }
}