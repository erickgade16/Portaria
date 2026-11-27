namespace Portaria.Domain.Entities;

public class Apartamento
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string? Bloco { get; set; }

    public string Numero { get; set; } = string.Empty;

    public TipoUnidade Tipo { get; set; } = TipoUnidade.Apartamento;

    public bool Ativo { get; set; } = true;

    public Condominio Condominio { get; set; } = null!;

    public ICollection<Usuario> Moradores { get; set; } =
        new List<Usuario>();

    public ICollection<Encomenda> Encomendas { get; set; } =
        new List<Encomenda>();
}