namespace Portaria.Application.DTOs.Condominios;

public class ModuloResponse
{
    public string Chave { get; set; } = string.Empty;

    public string Nome { get; set; } = string.Empty;

    public string Grupo { get; set; } = string.Empty;

    public bool Ativo { get; set; }
}

public class SalvarModulosRequest
{
    // Chaves dos módulos que devem ficar desligados.
    public List<string> Desativados { get; set; } = new();
}
