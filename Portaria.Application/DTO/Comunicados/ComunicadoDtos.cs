namespace Portaria.Application.DTO.Comunicados;

public class EnviarComunicadoRequest
{
    // Pode conter {nome}, trocado pelo primeiro nome de cada morador.
    public string Mensagem { get; set; } = string.Empty;

    public List<int> MoradorIds { get; set; } = new();

    // Fotos (JPG/PNG) e PDFs anexados; no máximo 5.
    public List<AnexoComunicadoRequest>? Anexos { get; set; }
}

public class AnexoComunicadoRequest
{
    public string Nome { get; set; } = string.Empty;

    // Conteúdo em base64, sem o prefixo "data:...".
    public string Base64 { get; set; } = string.Empty;
}

public class ComunicadoResultadoItem
{
    public int MoradorId { get; set; }

    public bool Sucesso { get; set; }

    public string? Erro { get; set; }
}

public class EnviarComunicadoResponse
{
    public bool Simulado { get; set; }

    public int Total { get; set; }

    public int Enviados { get; set; }

    public int Falhas { get; set; }

    public List<ComunicadoResultadoItem> Resultados { get; set; } = new();
}

// Uma linha do histórico: um envio de comunicado.
public class ComunicadoHistoricoItem
{
    public int Id { get; set; }

    public DateTime DataEnvio { get; set; }

    public string EnviadoPor { get; set; } = string.Empty;

    // Com {nome} no lugar do nome de cada morador.
    public string Mensagem { get; set; } = string.Empty;

    public int Enviados { get; set; }

    public int Falhas { get; set; }

    public List<ComunicadoAnexoInfo> Anexos { get; set; } = new();
}

public class ComunicadoAnexoInfo
{
    public int Id { get; set; }

    public string Nome { get; set; } = string.Empty;

    // image/jpeg, image/png ou application/pdf
    public string Tipo { get; set; } = string.Empty;
}
