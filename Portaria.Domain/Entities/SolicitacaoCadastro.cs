namespace Portaria.Domain.Entities;

// Pedido de cadastro feito pelo próprio morador no aplicativo.
// A portaria aprova (cria o morador) ou recusa.
public class SolicitacaoCadastro
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string Nome { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    // Só dígitos, sem o 55.
    public string WhatsApp { get; set; } = string.Empty;

    public string? Bloco { get; set; }

    public string NumeroApartamento { get; set; } = string.Empty;

    public string? Andar { get; set; }

    public string? Lote { get; set; }

    public string? Ocupante { get; set; }

    public string? NomeLoja { get; set; }

    // Senha escolhida pelo morador, já protegida (hash).
    public string SenhaHash { get; set; } = string.Empty;

    public StatusSolicitacao Status { get; set; } = StatusSolicitacao.Pendente;

    public DateTime DataSolicitacao { get; set; } = DateTime.UtcNow;

    public DateTime? DataResposta { get; set; }

    public int? RespondidaPorId { get; set; }

    public string? Motivo { get; set; }

    public Condominio Condominio { get; set; } = null!;
}
