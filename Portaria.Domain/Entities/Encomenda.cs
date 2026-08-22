namespace Portaria.Domain.Entities;

public class Encomenda
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public int ApartamentoId { get; set; }

    public int MoradorId { get; set; }

    public int RecebidaPorId { get; set; }

    public string? Transportadora { get; set; }

    public string? CodigoRastreio { get; set; }

    public string? Observacao { get; set; }

    public StatusEncomenda Status { get; set; }

    public DateTime DataRecebimento { get; set; }

    public DateTime? DataRetirada { get; set; }

    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;

    public Apartamento Apartamento { get; set; } = null!;

    public Usuario Morador { get; set; } = null!;

    public Usuario RecebidaPor { get; set; } = null!;

    public ICollection<Notificacao> Notificacoes { get; set; } =
        new List<Notificacao>();
}