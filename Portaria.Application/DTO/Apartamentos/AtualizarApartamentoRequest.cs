namespace Portaria.Application.DTO.Apartamentos;

public class AtualizarApartamentoRequest
{
    public int CondominioId { get; set; }

    public string? Bloco { get; set; }

    public string Numero { get; set; } = string.Empty;

    public TipoUnidade Tipo { get; set; } = TipoUnidade.Apartamento;
    public string? Andar { get; set; }

    public string? Lote { get; set; }

    public string? Ocupante { get; set; }

    public string? NomeLoja { get; set; }

}