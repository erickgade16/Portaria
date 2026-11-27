namespace Portaria.Application.DTO.Avisos;

public class AvisoResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public int ApartamentoId { get; set; }

    public string? Bloco { get; set; }

    public string NumeroApartamento { get; set; } = string.Empty;

    public TipoUnidade TipoUnidade { get; set; } = TipoUnidade.Apartamento;

    public int MoradorId { get; set; }

    public string NomeMorador { get; set; } = string.Empty;

    public string? WhatsAppMorador { get; set; }

    public int EnviadoPorId { get; set; }

    public string NomeEnviadoPor { get; set; } = string.Empty;

    public TipoAviso Tipo { get; set; }

    public string? Descricao { get; set; }

    public DateTime DataEnvio { get; set; }
}
