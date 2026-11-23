namespace Portaria.Domain.Entities;

// Ajustes de cada condomínio (um registro por condomínio).
// Se o condomínio ainda não tem registro, valem os padrões abaixo.
public class ConfiguracaoCondominio
{
    public const int DiasParadaPadrao = 3;
    public const int DiasCriticaPadrao = 7;
    public const string HorarioAberturaPadrao = "08:00";
    public const string HorarioFechamentoPadrao = "22:00";

    public const string MensagemLembretePadrao =
        "Olá, {nome}! Sua encomenda{origem} chegou {tempo} e ainda " +
        "está aguardando retirada na portaria do {condominio}. " +
        "Atendimento: {horario}.";

    public int Id { get; set; }

    public int CondominioId { get; set; }

    // A partir de quantos dias a encomenda é considerada parada / crítica.
    public int DiasParada { get; set; } = DiasParadaPadrao;

    public int DiasCritica { get; set; } = DiasCriticaPadrao;

    // Horário da portaria, no formato HH:mm.
    public string HorarioAbertura { get; set; } = HorarioAberturaPadrao;

    public string HorarioFechamento { get; set; } = HorarioFechamentoPadrao;

    // Texto do lembrete de encomenda parada (aceita {nome}, {origem},
    // {tempo}, {condominio} e {horario}).
    public string MensagemLembrete { get; set; } = MensagemLembretePadrao;

    // Texto fixo no final de toda mensagem de WhatsApp (opcional).
    public string? MensagemRodape { get; set; }

    public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;
}
