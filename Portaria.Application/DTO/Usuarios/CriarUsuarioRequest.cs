namespace Portaria.Application.DTO.Usuarios;

public class CriarUsuarioRequest
{
    public int? CondominioId { get; set; }

    public int? ApartamentoId { get; set; }

    // Alternativa ao ApartamentoId: se o apartamento ainda não existir,
    // ele é cadastrado junto com o morador.
    public string? Bloco { get; set; }

    public string? NumeroApartamento { get; set; }

    public string Nome { get; set; } = string.Empty;

    public string? Email { get; set; }

    public string? WhatsApp { get; set; } 

    public string Senha { get; set; } = string.Empty;

    public PerfilUsuario Perfil { get; set; }
}