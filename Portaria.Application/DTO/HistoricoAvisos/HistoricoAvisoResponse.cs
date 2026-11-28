namespace Portaria.Application.DTO.HistoricoAvisos;

// Uma linha do histórico: aviso de encomenda (chegada, lembrete, retirada)
// ou aviso rápido (motoboy, iFood, visita...).
public class HistoricoAvisoItem
{
    // Único na lista: "n-12" (notificação) ou "a-5" (aviso rápido).
    public string Chave { get; set; } = string.Empty;

    public string Origem { get; set; } = string.Empty;

    public string Tipo { get; set; } = string.Empty;

    // Pendente, Enviada, Confirmada, Recusada ou Erro.
    public string Status { get; set; } = string.Empty;

    // Quando foi enviado (ou, se ainda pendente, quando a encomenda chegou).
    public DateTime Data { get; set; }

    public string? Condominio { get; set; }

    public int? EncomendaId { get; set; }

    public string Morador { get; set; } = string.Empty;

    public string? WhatsApp { get; set; }

    public string? Bloco { get; set; }

    public string Apartamento { get; set; } = string.Empty;

    public TipoUnidade TipoUnidade { get; set; } = TipoUnidade.Apartamento;
    public string? Andar { get; set; }

    public string? Lote { get; set; }

    public string? Ocupante { get; set; }

    public string? NomeLoja { get; set; }


    // Transportadora (encomendas) ou descrição (aviso rápido).
    public string? Detalhe { get; set; }

    // Só os avisos rápidos guardam quem enviou.
    public string? EnviadoPor { get; set; }
}
