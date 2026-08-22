using Portaria.Domain.Entities;

public class Usuario
{
    public int Id { get; set; }

    public int? CondominioId { get; set; }

    public int? ApartamentoId { get; set; }

    public string Nome { get; set; } = string.Empty;

    public string? Email { get; set; }

    public string WhatsApp { get; set; } = string.Empty;

    public string SenhaHash { get; set; } = string.Empty;

    public bool Ativo { get; set; } = true;

    public PerfilUsuario Perfil { get; set; }

    public DateTime DataCadastro { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;

    public Apartamento? Apartamento { get; set; }

    public ICollection<Encomenda> Encomendas { get; set; } =
        new List<Encomenda>();

    public ICollection<Encomenda> EncomendasRecebidas { get; set; } =
        new List<Encomenda>();
}