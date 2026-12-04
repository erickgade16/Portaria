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

    // Chaves dos módulos desligados para este condomínio, separadas por vírgula
    // (ver ModulosCondominio). Nulo = tudo ligado.
    public string? ModulosDesativados { get; set; }

    public List<string> ListarModulosDesativados() =>
        string.IsNullOrWhiteSpace(ModulosDesativados)
            ? new List<string>()
            : ModulosDesativados
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .ToList();

    public DateTime DataCadastro { get; set; } = DateTime.UtcNow;

    public ICollection<Usuario> Usuarios { get; set; } = new List<Usuario>();

    public ICollection<Apartamento> Apartamentos { get; set; } =
        new List<Apartamento>();

    public ICollection<Encomenda> Encomendas { get; set; } =
        new List<Encomenda>();
}