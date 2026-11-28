namespace Portaria.Application.DTO.Autorizacoes;

public class CriarAutorizacaoRequest
{
    public int MoradorId { get; set; }

    public string NomeVisitante { get; set; } = string.Empty;

    public string? Documento { get; set; }

    public TipoAutorizacao Tipo { get; set; } = TipoAutorizacao.Visita;

    // Sem datas: vale só hoje.
    public DateTime? ValidaDe { get; set; }

    public DateTime? ValidaAte { get; set; }

    public string? Observacao { get; set; }
}

public class AutorizacaoResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string CondominioNome { get; set; } = string.Empty;

    public int ApartamentoId { get; set; }

    public string? Bloco { get; set; }

    public string NumeroApartamento { get; set; } = string.Empty;

    public TipoUnidade TipoUnidade { get; set; } = TipoUnidade.Apartamento;
    public string? Andar { get; set; }

    public string? Lote { get; set; }

    public string? Ocupante { get; set; }

    public string? NomeLoja { get; set; }


    public int MoradorId { get; set; }

    public string NomeMorador { get; set; } = string.Empty;

    public string? WhatsAppMorador { get; set; }

    public string NomeVisitante { get; set; } = string.Empty;

    public string? Documento { get; set; }

    public TipoAutorizacao Tipo { get; set; }

    public DateTime ValidaDe { get; set; }

    public DateTime ValidaAte { get; set; }

    public string? Observacao { get; set; }

    public StatusAutorizacao Status { get; set; }

    // Aguardando, Entrou, Cancelada ou Vencida.
    public string Situacao { get; set; } = string.Empty;

    public DateTime? DataEntrada { get; set; }

    public string NomeRegistradaPor { get; set; } = string.Empty;

    public DateTime DataRegistro { get; set; }
}
