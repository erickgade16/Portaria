namespace Portaria.Application.DTOs.Condominios;

public class CondominioResponse
{
    public int Id { get; set; }

    public string Nome { get; set; } = string.Empty;

    public string? Cnpj { get; set; }

    public string? Endereco { get; set; }

    public string? Numero { get; set; }

    public string? Cidade { get; set; }

    public string? Estado { get; set; }

    public TipoCondominio Tipo { get; set; }

    public bool Ativo { get; set; }

    public DateTime? AvaliacaoExpiraEm { get; set; }

    public DateTime DataCadastro { get; set; }
}