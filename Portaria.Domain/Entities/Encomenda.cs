namespace Portaria.Domain.Entities;

public class Encomenda
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    // Número de identificação da encomenda: o sequencial reinicia a cada
    // ano dentro do condomínio (ex.: 2026-0042). Zero = ainda sem número.
    public int Ano { get; set; }

    public int Sequencial { get; set; }

    public string? Numero =>
        Sequencial > 0 ? $"{Ano}-{Sequencial:0000}" : null;

    public int ApartamentoId { get; set; }

    public int MoradorId { get; set; }

    // Usuário que recebeu a encomenda na portaria
    public int RecebidaPorId { get; set; }

    // Usuário que registrou a retirada
    public int? RetiradaPorId { get; set; }

    public string? Transportadora { get; set; }

    public string? CodigoRastreio { get; set; }

    public string? Observacao { get; set; }

    // Código de 4 dígitos que o morador informa na retirada (como uma
    // assinatura). Só o morador vê; encomendas antigas não têm.
    public string? CodigoRetirada { get; set; }

    public StatusEncomenda Status { get; set; }

    public DateTime DataRecebimento { get; set; }

    public DateTime? DataRetirada { get; set; }

    // Quando o aviso de "encomenda parada" (24 h sem retirar) foi enviado.
    public DateTime? AlertaParadaEm { get; set; }

    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;

    public Apartamento Apartamento { get; set; } = null!;

    public Usuario Morador { get; set; } = null!;

    public Usuario RecebidaPor { get; set; } = null!;

    public Usuario? RetiradaPor { get; set; }

    public ICollection<Notificacao> Notificacoes { get; set; } =
        new List<Notificacao>();
}