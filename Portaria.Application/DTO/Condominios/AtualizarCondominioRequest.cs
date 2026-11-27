namespace Portaria.Application.DTOs.Condominios;

public class AtualizarCondominioRequest
{
    public string Nome { get; set; } = string.Empty;

    public string? Cnpj { get; set; }

    public string? Endereco { get; set; }

    public string? Numero { get; set; }

    public string? Cidade { get; set; }

    public string? Estado { get; set; }

    public TipoCondominio Tipo { get; set; } = TipoCondominio.Residencial;
}