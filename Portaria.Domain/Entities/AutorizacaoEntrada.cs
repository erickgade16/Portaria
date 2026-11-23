namespace Portaria.Domain.Entities;

// O morador avisa a portaria que alguém vai chegar (visita, prestador...).
// Como o morador não tem login, o porteiro registra o pedido (telefone,
// WhatsApp ou pessoalmente) e depois marca a entrada.
public class AutorizacaoEntrada
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public int ApartamentoId { get; set; }

    // Morador que autorizou a entrada.
    public int MoradorId { get; set; }

    // Usuário da portaria que registrou o pedido.
    public int RegistradaPorId { get; set; }

    public string NomeVisitante { get; set; } = string.Empty;

    public string? Documento { get; set; }

    public TipoAutorizacao Tipo { get; set; } = TipoAutorizacao.Visita;

    // Período em que a entrada é permitida (datas, sem hora).
    public DateTime ValidaDe { get; set; }

    public DateTime ValidaAte { get; set; }

    public string? Observacao { get; set; }

    public StatusAutorizacao Status { get; set; } =
        StatusAutorizacao.Aguardando;

    public DateTime? DataEntrada { get; set; }

    public DateTime DataRegistro { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;

    public Apartamento Apartamento { get; set; } = null!;

    public Usuario Morador { get; set; } = null!;

    public Usuario RegistradaPor { get; set; } = null!;
}
