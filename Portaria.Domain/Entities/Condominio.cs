namespace Portaria.Domain.Entities;

public class Condominio
{
    public int Id { get; set; }

    public string Nome { get; set; } = string.Empty;

    public string? Cnpj { get; set; }

    public string? Endereco { get; set; }

    public string? Numero { get; set; }

    public string? Cidade { get; set; }

    public string? Estado { get; set; }

    public TipoCondominio Tipo { get; set; } = TipoCondominio.Residencial;

    public bool Ativo { get; set; }

    // Conta de avaliação: até quando o condomínio de teste pode ser usado.
    // Nulo = condomínio normal (sem prazo).
    public DateTime? AvaliacaoExpiraEm { get; set; }

    public DateTime DataCadastro { get; set; } = DateTime.UtcNow;

    public ICollection<Usuario> Usuarios { get; set; } = new List<Usuario>();

    public ICollection<Apartamento> Apartamentos { get; set; } =
        new List<Apartamento>();

    public ICollection<Encomenda> Encomendas { get; set; } =
        new List<Encomenda>();
}