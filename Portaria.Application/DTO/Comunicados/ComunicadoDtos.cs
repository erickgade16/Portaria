namespace Portaria.Application.DTO.Comunicados;

public class EnviarComunicadoRequest
{
    // Pode conter {nome}, trocado pelo primeiro nome de cada morador.
    public string Mensagem { get; set; } = string.Empty;

    public List<int> MoradorIds { get; set; } = new();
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
