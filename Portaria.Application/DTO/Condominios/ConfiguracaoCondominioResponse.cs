namespace Portaria.Application.DTOs.Condominios;

public class ConfiguracaoCondominioResponse
{
    public int CondominioId { get; set; }

    public string NomeCondominio { get; set; } = string.Empty;

    public int DiasParada { get; set; }

    public int DiasCritica { get; set; }

    public string HorarioAbertura { get; set; } = string.Empty;

    public string HorarioFechamento { get; set; } = string.Empty;

    public string MensagemLembrete { get; set; } = string.Empty;

    public string? MensagemRodape { get; set; }

    // False enquanto o condomínio usa só os valores padrão.
    public bool Personalizada { get; set; }

    public DateTime? AtualizadoEm { get; set; }
}
