namespace Portaria.Application.DTO.Assinaturas;

public class SalvarAssinaturaRequest
{
    public string Plano { get; set; } = string.Empty;

    public decimal ValorMensal { get; set; }

    public int DiaVencimento { get; set; } = 10;

    public DateTime? DataInicio { get; set; }

    public bool Suspensa { get; set; }

    public string? Observacao { get; set; }
}

public class RegistrarPagamentoRequest
{
    // Mês que está sendo pago, no formato yyyy-MM.
    public string Competencia { get; set; } = string.Empty;

    // Sem valor: usa o valor mensal do plano.
    public decimal? Valor { get; set; }

    // Sem data: hoje.
    public DateTime? DataPagamento { get; set; }

    public string? Forma { get; set; }

    public string? Observacao { get; set; }
}

public class PagamentoAssinaturaResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string Competencia { get; set; } = string.Empty;

    public decimal Valor { get; set; }

    public DateTime DataPagamento { get; set; }

    public string? Forma { get; set; }

    public string? Observacao { get; set; }
}

public class AssinaturaResponse
{
    public int CondominioId { get; set; }

    public string CondominioNome { get; set; } = string.Empty;

    public bool CondominioAtivo { get; set; }

    public bool TemPlano { get; set; }

    public string? Plano { get; set; }

    public decimal ValorMensal { get; set; }

    public int DiaVencimento { get; set; }

    public DateTime? DataInicio { get; set; }

    public bool Suspensa { get; set; }

    public string? Observacao { get; set; }

    // SemPlano, Suspenso, EmDia, AVencer ou Atrasado.
    public string Situacao { get; set; } = "SemPlano";

    public DateTime? ProximoVencimento { get; set; }

    public int DiasAtraso { get; set; }

    public int MesesEmAtraso { get; set; }

    public decimal ValorEmAtraso { get; set; }

    public DateTime? UltimoPagamento { get; set; }

    // Meses (yyyy-MM) que podem receber pagamento agora.
    public List<string> CompetenciasEmAberto { get; set; } = new();
}

public class AssinaturasResponse
{
    public decimal RecebidoNoMes { get; set; }

    public List<AssinaturaResponse> Itens { get; set; } = new();
}
