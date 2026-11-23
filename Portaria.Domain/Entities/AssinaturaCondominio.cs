namespace Portaria.Domain.Entities;

// Plano contratado por um condomínio (um registro por condomínio).
// Controle interno do dono do sistema (SuperAdmin).
public class AssinaturaCondominio
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    // Nome livre do plano (ex.: Básico, Completo).
    public string Plano { get; set; } = string.Empty;

    public decimal ValorMensal { get; set; }

    // Dia do mês em que vence (1 a 28, para valer em todos os meses).
    public int DiaVencimento { get; set; } = 10;

    // Data em que o contrato começou.
    public DateTime DataInicio { get; set; } = DateTime.UtcNow.Date;

    // Contrato suspenso: não gera cobrança nova nem aparece como atrasado.
    public bool Suspensa { get; set; }

    public string? Observacao { get; set; }

    public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;

    public Condominio Condominio { get; set; } = null!;
}
