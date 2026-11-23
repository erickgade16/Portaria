namespace Portaria.Application.DTOs.Condominios;

public class ResumoCondominioResponse
{
    public int TotalApartamentos { get; set; }

    public int ApartamentosAtivos { get; set; }

    public int Moradores { get; set; }

    public int Administradores { get; set; }

    public int Porteiros { get; set; }

    public int EncomendasAguardando { get; set; }

    public int EncomendasParadas { get; set; }

    public int EncomendasRetiradasUltimos30Dias { get; set; }

    public int EncomendasTotal { get; set; }

    public DateTime? UltimaEncomenda { get; set; }
}
