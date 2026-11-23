namespace Portaria.Domain.Entities;

// Mensalidade paga por um condomínio.
public class PagamentoAssinatura
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    // Mês que o pagamento quita (sempre o dia 1 do mês).
    public DateTime Competencia { get; set; }

    public decimal Valor { get; set; }

    public DateTime DataPagamento { get; set; }

    // PIX, Boleto, Cartão, Dinheiro, Outro...
    public string? Forma { get; set; }

    public string? Observacao { get; set; }

    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;
}
