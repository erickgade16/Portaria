namespace Portaria.Domain.Entities;

// Um envio de comunicado. Os anexos ficam aqui uma única vez, mesmo que o
// comunicado vá para muitos moradores (cada aviso aponta para este envio).
public class Comunicado
{
    public int Id { get; set; }

    // Condomínio de quem enviou (vazio quando é o SuperAdmin).
    public int? CondominioId { get; set; }

    public int EnviadoPorId { get; set; }

    // Texto enviado, com {nome} no lugar do primeiro nome de cada morador.
    public string Mensagem { get; set; } = string.Empty;

    public int TotalEnviados { get; set; }

    public int TotalFalhas { get; set; }

    public DateTime DataEnvio { get; set; } = DateTime.UtcNow;

    public Usuario EnviadoPor { get; set; } = null!;

    public List<ComunicadoAnexo> Anexos { get; set; } = new();
}

// Foto ou PDF anexado a um comunicado.
public class ComunicadoAnexo
{
    public int Id { get; set; }

    public int ComunicadoId { get; set; }

    public int Ordem { get; set; }

    public string Nome { get; set; } = string.Empty;

    // image/jpeg, image/png ou application/pdf
    public string Tipo { get; set; } = string.Empty;

    public byte[] Conteudo { get; set; } = Array.Empty<byte>();

    public Comunicado Comunicado { get; set; } = null!;
}
