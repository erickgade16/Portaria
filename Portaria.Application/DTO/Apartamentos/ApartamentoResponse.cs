namespace Portaria.Application.DTO.Apartamentos;

public class ApartamentoResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string? Bloco { get; set; }

    public string Numero { get; set; } = string.Empty;

    public TipoUnidade Tipo { get; set; }

    public bool Ativo { get; set; }

    public string? NomeCondominio { get; set; }

    public int QuantidadeMoradores { get; set; }
}