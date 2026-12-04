namespace Portaria.Application.DTOs.Auth;

public class LoginResponse
{
    public string Token { get; set; } = string.Empty;

    public int UsuarioId { get; set; }

    public string Nome { get; set; } = string.Empty;

    public string Perfil { get; set; } = string.Empty;

    public int? CondominioId { get; set; }

    public string? NomeCondominio { get; set; }

    // Abas desligadas para o condomínio (chaves "site.xxx").
    public List<string> ModulosDesativados { get; set; } = new();
}