namespace Portaria.Application.DTOs.Condominios;

public class SalvarConfiguracaoCondominioRequest
{
    public int DiasParada { get; set; }

    public int DiasCritica { get; set; }

    public string HorarioAbertura { get; set; } = string.Empty;

    public string HorarioFechamento { get; set; } = string.Empty;

    public string? MensagemLembrete { get; set; }

    public string? MensagemRodape { get; set; }
}
