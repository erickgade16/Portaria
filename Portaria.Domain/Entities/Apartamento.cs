namespace Portaria.Domain.Entities;

public class Apartamento
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string? Bloco { get; set; }

    public string Numero { get; set; } = string.Empty;

    public TipoUnidade Tipo { get; set; } = TipoUnidade.Apartamento;

    // Detalhes opcionais conforme o tipo: Andar (apartamento e sala), Lote
    // (casa), Ocupante (sala: empresa) e NomeLoja (loja).
    public string? Andar { get; set; }

    public string? Lote { get; set; }

    public string? Ocupante { get; set; }

    public string? NomeLoja { get; set; }

    public bool Ativo { get; set; } = true;

    public Condominio Condominio { get; set; } = null!;

    public ICollection<Usuario> Moradores { get; set; } =
        new List<Usuario>();

    public ICollection<Encomenda> Encomendas { get; set; } =
        new List<Encomenda>();
}