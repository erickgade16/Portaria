namespace Portaria.Domain.Entities;

// Aviso rápido da portaria ao morador (motoboy, iFood, visita...).
// Não é uma encomenda: nada fica guardado na portaria.
public class AvisoMorador
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public int ApartamentoId { get; set; }

    public int MoradorId { get; set; }

    // Usuário da portaria que enviou o aviso
    public int EnviadoPorId { get; set; }

    public TipoAviso Tipo { get; set; }

    public string? Descricao { get; set; }

    // Texto completo do comunicado (a Descricao guarda só o resumo).
    public string? Mensagem { get; set; }

    // Envio de comunicado a que este aviso pertence (guarda os anexos).
    public int? ComunicadoId { get; set; }

    public DateTime DataEnvio { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;

    public Apartamento Apartamento { get; set; } = null!;

    public Usuario Morador { get; set; } = null!;

    public Usuario EnviadoPor { get; set; } = null!;

    public Comunicado? Comunicado { get; set; }
}
