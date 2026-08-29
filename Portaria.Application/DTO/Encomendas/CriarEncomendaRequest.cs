namespace Portaria.Application.DTO.Encomendas;

public class CriarEncomendaRequest
{
    public int CondominioId { get; set; }

    public int ApartamentoId { get; set; }

    public int MoradorId { get; set; }

    public int RecebidaPorId { get; set; }

    public string? Transportadora { get; set; }

    public string? CodigoRastreio { get; set; }

    public string? Observacao { get; set; }
}