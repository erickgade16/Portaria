namespace Portaria.Domain.Entities;

public record ModuloInfo(string Chave, string Nome, string Grupo);

// Módulos que o SuperAdmin pode ligar ou desligar por condomínio.
// A chave "site.xxx" é uma aba do painel; "app.xxx" é uma aba do aplicativo.
public static class ModulosCondominio
{
    public const string GrupoSite = "Painel (site)";
    public const string GrupoApp = "Aplicativo do morador";

    public static readonly IReadOnlyList<ModuloInfo> Todos = new List<ModuloInfo>
    {
        new("site.inicio", "Início", GrupoSite),
        new("site.encomendas", "Encomendas", GrupoSite),
        new("site.paradas", "Paradas", GrupoSite),
        new("site.autorizacoes", "Autorização de entrada", GrupoSite),
        new("site.avisos", "Avisar morador", GrupoSite),
        new("site.comunicados", "Comunicados", GrupoSite),
        new("site.historico", "Histórico de avisos", GrupoSite),
        new("site.moradores", "Moradores", GrupoSite),
        new("site.solicitacoes", "Solicitações", GrupoSite),
        new("site.apartamentos", "Unidades", GrupoSite),
        new("site.usuarios", "Equipe", GrupoSite),
        new("site.relatorios", "Relatórios", GrupoSite),
        new("site.reservas", "Reservas de áreas comuns", GrupoSite),
        new("site.ocorrencias", "Ocorrências", GrupoSite),
        new("site.enquetes", "Enquetes e votações", GrupoSite),
        new("site.classificados", "Classificados", GrupoSite),

        new("app.inicio", "Início", GrupoApp),
        new("app.encomendas", "Encomendas", GrupoApp),
        new("app.autorizacoes", "Visitas", GrupoApp),
        new("app.avisos", "Avisos", GrupoApp),
        new("app.reservas", "Reservas", GrupoApp),
        new("app.ocorrencias", "Ocorrências", GrupoApp),
        new("app.enquetes", "Enquetes", GrupoApp),
        new("app.classificados", "Classificados", GrupoApp),
    };

    public static bool Existe(string chave) =>
        Todos.Any(m => m.Chave == chave);
}
