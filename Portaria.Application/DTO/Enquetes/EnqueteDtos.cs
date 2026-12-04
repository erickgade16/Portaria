namespace Portaria.Application.DTO.Enquetes;

public class CriarEnqueteRequest
{
    // Só o SuperAdmin informa; os demais usam o condomínio deles.
    public int? CondominioId { get; set; }

    public string Titulo { get; set; } = string.Empty;

    public string? Descricao { get; set; }

    public DateTime Prazo { get; set; }

    public bool ResultadoVisivelMoradores { get; set; }

    public List<string> Opcoes { get; set; } = new();
}

public class VotarRequest
{
    public int OpcaoId { get; set; }
}

public class EnqueteOpcaoResponse
{
    public int Id { get; set; }

    public string Texto { get; set; } = string.Empty;

    // Nulo quando o morador não pode ver o resultado.
    public int? Votos { get; set; }

    public int? Percentual { get; set; }
}

public class EnqueteResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string CondominioNome { get; set; } = string.Empty;

    public string Titulo { get; set; } = string.Empty;

    public string? Descricao { get; set; }

    public DateTime Prazo { get; set; }

    public bool ResultadoVisivelMoradores { get; set; }

    // Aberta ou Encerrada
    public string Situacao { get; set; } = string.Empty;

    public int? TotalVotos { get; set; }

    public int TotalUnidades { get; set; }

    public List<EnqueteOpcaoResponse> Opcoes { get; set; } = new();

    // Só no app: em quem a unidade do morador votou.
    public int? MeuVotoOpcaoId { get; set; }

    public DateTime DataCriacao { get; set; }
}
