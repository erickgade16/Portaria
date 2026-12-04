using Portaria.Domain.Entities;

namespace Portaria.Application.DTO.Ocorrencias;

public class CriarOcorrenciaRequest
{
    public string Titulo { get; set; } = string.Empty;

    public string Descricao { get; set; } = string.Empty;

    // Foto em base64, sem o prefixo "data:...". Opcional.
    public string? FotoBase64 { get; set; }
}

public class AtualizarOcorrenciaRequest
{
    public StatusOcorrencia Status { get; set; }

    public string? Resposta { get; set; }
}

public class OcorrenciaResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string CondominioNome { get; set; } = string.Empty;

    public int ApartamentoId { get; set; }

    public string? Bloco { get; set; }

    public string NumeroApartamento { get; set; } = string.Empty;

    public TipoUnidade TipoUnidade { get; set; }

    public int MoradorId { get; set; }

    public string NomeMorador { get; set; } = string.Empty;

    public string? WhatsAppMorador { get; set; }

    public string Titulo { get; set; } = string.Empty;

    public string Descricao { get; set; } = string.Empty;

    public bool TemFoto { get; set; }

    public StatusOcorrencia Status { get; set; }

    // Aberta, Em andamento, Resolvida
    public string Situacao { get; set; } = string.Empty;

    public string? Resposta { get; set; }

    public DateTime DataRegistro { get; set; }

    public DateTime? DataAtualizacao { get; set; }

    public DateTime? DataResolucao { get; set; }
}

public class OcorrenciaFotoResponse
{
    public string Tipo { get; set; } = string.Empty;

    public string Base64 { get; set; } = string.Empty;
}
