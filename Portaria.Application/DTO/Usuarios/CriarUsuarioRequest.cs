namespace Portaria.Application.DTO.Usuarios;

public class CriarUsuarioRequest
{
    public int? CondominioId { get; set; }

    public int? ApartamentoId { get; set; }

    public string Nome { get; set; } = string.Empty;

    public string? Email { get; set; }

    public string WhatsApp { get; set; } = string.Empty;

    public string Senha { get; set; } = string.Empty;

    public PerfilUsuario Perfil { get; set; }
}