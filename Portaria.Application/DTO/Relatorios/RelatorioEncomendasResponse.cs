namespace Portaria.Application.DTO.Relatorios;

public class RelatorioEncomendasResponse
{
    public DateTime Inicio { get; set; }

    public DateTime Fim { get; set; }

    // Encomendas recebidas no período.
    public int Total { get; set; }

    public int Aguardando { get; set; }

    public int Retiradas { get; set; }

    public int Contestadas { get; set; }

    // Tempo entre o recebimento e a retirada, em horas.
    public double? TempoMedioRetiradaHoras { get; set; }

    public double? MaiorTempoRetiradaHoras { get; set; }

    public List<RelatorioDia> PorDia { get; set; } = new();

    public List<RelatorioTransportadora> PorTransportadora { get; set; } =
        new();

    // Lista completa das encomendas recebidas no período.
    public List<RelatorioEncomendaItem> Itens { get; set; } = new();
}

public class RelatorioEncomendaItem
{
    public int Id { get; set; }

    public string? Numero { get; set; }

    public string? Condominio { get; set; }

    public DateTime DataRecebimento { get; set; }

    public DateTime? DataRetirada { get; set; }

    public string? Bloco { get; set; }

    public string Apartamento { get; set; } = string.Empty;

    public TipoUnidade TipoUnidade { get; set; } = TipoUnidade.Apartamento;

    public string Morador { get; set; } = string.Empty;

    public string? WhatsApp { get; set; }

    public string? Transportadora { get; set; }

    public string? CodigoRastreio { get; set; }

    public string Status { get; set; } = string.Empty;

    public string RecebidaPor { get; set; } = string.Empty;

    public string? RetiradaPor { get; set; }

    public double? TempoRetiradaHoras { get; set; }

    public string? Observacao { get; set; }
}

public class RelatorioDia
{
    // yyyy-MM-dd, no fuso do usuário.
    public string Data { get; set; } = string.Empty;

    public int Recebidas { get; set; }

    public int Retiradas { get; set; }
}

public class RelatorioTransportadora
{
    public string Nome { get; set; } = string.Empty;

    public int Total { get; set; }

    public int Retiradas { get; set; }

    public int Aguardando { get; set; }

    public double? TempoMedioRetiradaHoras { get; set; }
}
