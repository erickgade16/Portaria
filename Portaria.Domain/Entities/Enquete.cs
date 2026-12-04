namespace Portaria.Domain.Entities;

public class Enquete
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string Titulo { get; set; } = string.Empty;

    public string? Descricao { get; set; }

    // Último dia para votar (vale até o fim desse dia, horário de Brasília).
    public DateTime Prazo { get; set; }

    // Se os moradores podem ver o resultado. A equipe sempre vê.
    public bool ResultadoVisivelMoradores { get; set; }

    // Encerrada à mão pela equipe, antes do prazo.
    public bool Encerrada { get; set; }

    public int CriadaPorId { get; set; }

    public DateTime DataCriacao { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;

    public ICollection<EnqueteOpcao> Opcoes { get; set; } =
        new List<EnqueteOpcao>();
}

public class EnqueteOpcao
{
    public int Id { get; set; }

    public int EnqueteId { get; set; }

    public string Texto { get; set; } = string.Empty;

    public int Ordem { get; set; }

    public Enquete Enquete { get; set; } = null!;
}

// Um voto por unidade (apartamento, casa, sala...).
public class EnqueteVoto
{
    public int Id { get; set; }

    public int EnqueteId { get; set; }

    public int OpcaoId { get; set; }

    public int ApartamentoId { get; set; }

    public int MoradorId { get; set; }

    public DateTime DataVoto { get; set; } = DateTime.UtcNow;

    public Enquete Enquete { get; set; } = null!;

    public EnqueteOpcao Opcao { get; set; } = null!;

    public Apartamento Apartamento { get; set; } = null!;

    public Usuario Morador { get; set; } = null!;
}
