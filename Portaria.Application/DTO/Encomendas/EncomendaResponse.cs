using Portaria.Domain.Entities;

namespace Portaria.Application.DTO.Encomendas;

public class EncomendaResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string? NomeCondominio { get; set; }

    public int ApartamentoId { get; set; }

    public string? Bloco { get; set; }

    public string NumeroApartamento { get; set; } = string.Empty;

    public TipoUnidade TipoUnidade { get; set; } = TipoUnidade.Apartamento;

    public int MoradorId { get; set; }

    public string NomeMorador { get; set; } = string.Empty;

    public int RecebidaPorId { get; set; }

    public string NomeRecebidaPor { get; set; } = string.Empty;

    public int? RetiradaPorId { get; set; }

    public string? NomeRetiradaPor { get; set; }

    public string? Transportadora { get; set; }

    public string? CodigoRastreio { get; set; }

    public string? Observacao { get; set; }

    public string? WhatsAppMorador { get; set; }

    // Só avisa que a retirada pede código; o código em si fica só com o morador.
    public bool ExigeCodigo { get; set; }

    public StatusEncomenda Status { get; set; }

    public DateTime DataRecebimento { get; set; }

    public DateTime? DataRetirada { get; set; }

    public DateTime CriadoEm { get; set; }
}