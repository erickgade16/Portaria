// Tipo do condomínio. Define o tipo de unidade sugerido ao cadastrar;
// o condomínio "Misto" aceita qualquer tipo.
public enum TipoCondominio
{
    Residencial = 1,
    Casas = 2,
    Comercial = 3,
    Misto = 4
}

public static class TipoCondominioExtensions
{
    public static TipoUnidade UnidadePadrao(this TipoCondominio tipo)
    {
        return tipo switch
        {
            TipoCondominio.Casas => TipoUnidade.Casa,
            TipoCondominio.Comercial => TipoUnidade.Sala,
            _ => TipoUnidade.Apartamento
        };
    }
}
