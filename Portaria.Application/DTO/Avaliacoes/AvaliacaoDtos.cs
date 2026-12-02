namespace Portaria.Application.DTOs.Avaliacoes;

public class CriarAvaliacaoRequest
{
    // Pessoa ou empresa que vai testar.
    public string Nome { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;
}

// Devolvido uma única vez: a senha não fica guardada em texto.
public class AvaliacaoResponse
{
    public int CondominioId { get; set; }

    public string NomeCondominio { get; set; } = string.Empty;

    public DateTime ExpiraEm { get; set; }

    // Acesso ao site (administrador).
    public string Email { get; set; } = string.Empty;

    // Acesso ao aplicativo (morador de demonstração).
    public string EmailMorador { get; set; } = string.Empty;

    // Mesma senha para o site e para o aplicativo.
    public string Senha { get; set; } = string.Empty;
}
