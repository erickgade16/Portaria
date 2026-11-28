namespace Portaria.Application.DTO.Apartamentos;

public class ApartamentoResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string? Bloco { get; set; }

    public string Numero { get; set; } = string.Empty;

    public TipoUnidade Tipo { get; set; }
    public string? Andar { get; set; }

    public string? Lote { get; set; }

    public string? Ocupante { get; set; }

    public string? NomeLoja { get; set; }


    public bool Ativo { get; set; }

    public string? NomeCondominio { get; set; }

    public int QuantidadeMoradores { get; set; }
}