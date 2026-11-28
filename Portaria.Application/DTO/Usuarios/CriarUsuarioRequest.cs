namespace Portaria.Application.DTO.Usuarios;

public class CriarUsuarioRequest
{
    public int? CondominioId { get; set; }

    public int? ApartamentoId { get; set; }

    // Alternativa ao ApartamentoId: se o apartamento ainda não existir,
    // ele é cadastrado junto com o morador.
    public string? Bloco { get; set; }

    public string? NumeroApartamento { get; set; }

    // Tipo da unidade nova (casa, sala...) quando ela ainda não existir.
    public TipoUnidade? TipoUnidade { get; set; }
    public string? Andar { get; set; }

    public string? Lote { get; set; }

    public string? Ocupante { get; set; }

    public string? NomeLoja { get; set; }


    public string Nome { get; set; } = string.Empty;

    public string? Email { get; set; }

    public string? WhatsApp { get; set; } 

    // Morador pode ficar sem senha (sem acesso ao aplicativo).
    public string? Senha { get; set; }

    public PerfilUsuario Perfil { get; set; }
}