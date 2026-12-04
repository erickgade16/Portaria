namespace Portaria.Domain.Entities;

public enum StatusAnuncio
{
    Pendente = 1,
    Aprovado = 2,
    Recusado = 3,
    Vendido = 4,
    Removido = 5
}

// Anúncio do mercado interno do condomínio (classificados).
public class Anuncio
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public int ApartamentoId { get; set; }

    public int MoradorId { get; set; }

    public string Titulo { get; set; } = string.Empty;

    public string? Descricao { get; set; }

    // Nulo = a combinar.
    public decimal? Preco { get; set; }

    // WhatsApp do vendedor, só dígitos (com DDD).
    public string Contato { get; set; } = string.Empty;

    public StatusAnuncio Status { get; set; } = StatusAnuncio.Pendente;

    // Motivo informado pela equipe ao recusar ou remover.
    public string? Motivo { get; set; }

    public int? ModeradoPorId { get; set; }

    public DateTime? DataModeracao { get; set; }

    public DateTime DataCriacao { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;

    public Apartamento Apartamento { get; set; } = null!;

    public Usuario Morador { get; set; } = null!;

    public List<AnuncioFoto> Fotos { get; set; } = new();
}

// Foto de um anúncio (até 5 por anúncio).
public class AnuncioFoto
{
    public int Id { get; set; }

    public int AnuncioId { get; set; }

    public int Ordem { get; set; }

    public byte[] Foto { get; set; } = Array.Empty<byte>();

    // image/jpeg ou image/png
    public string Tipo { get; set; } = "image/jpeg";

    public Anuncio Anuncio { get; set; } = null!;
}
