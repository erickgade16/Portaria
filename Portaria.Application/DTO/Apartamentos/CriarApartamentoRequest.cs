namespace Portaria.Application.DTO.Apartamentos;

public class CriarApartamentoRequest
{
    public int CondominioId { get; set; }

    public string? Bloco { get; set; }

    public string Numero { get; set; } = string.Empty;

    public TipoUnidade Tipo { get; set; } = TipoUnidade.Apartamento;
}