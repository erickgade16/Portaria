namespace Portaria.Domain.Entities;

public enum StatusOcorrencia
{
    Aberta = 1,
    EmAndamento = 2,
    Resolvida = 3
}

// Problema registrado pelo morador (lâmpada queimada, vazamento, elevador...).
public class Ocorrencia
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public int ApartamentoId { get; set; }

    public int MoradorId { get; set; }

    public string Titulo { get; set; } = string.Empty;

    public string Descricao { get; set; } = string.Empty;

    public byte[]? Foto { get; set; }

    // "image/jpeg" ou "image/png"
    public string? FotoTipo { get; set; }

    public StatusOcorrencia Status { get; set; } = StatusOcorrencia.Aberta;

    // Retorno da equipe para o morador.
    public string? Resposta { get; set; }

    public int? AtualizadaPorId { get; set; }

    public DateTime? DataAtualizacao { get; set; }

    public DateTime? DataResolucao { get; set; }

    public DateTime DataRegistro { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;

    public Apartamento Apartamento { get; set; } = null!;

    public Usuario Morador { get; set; } = null!;
}
