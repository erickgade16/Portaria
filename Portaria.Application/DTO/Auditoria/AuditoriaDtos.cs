namespace Portaria.Application.DTO.Auditoria;

public class AuditoriaFiltro
{
    // Instantes ISO (UTC); "fim" é exclusivo.
    public string? Inicio { get; set; }

    public string? Fim { get; set; }

    public string? Usuario { get; set; }

    public string? Acao { get; set; }

    public string? Entidade { get; set; }

    public int? CondominioId { get; set; }

    // Procura em usuário, entidade, id e detalhes.
    public string? Busca { get; set; }

    public int Pagina { get; set; } = 1;

    public int TamanhoPagina { get; set; } = 25;
}

public class AuditoriaItemResponse
{
    public int Id { get; set; }

    public DateTime DataHora { get; set; }

    public int? UsuarioId { get; set; }

    public string UsuarioNome { get; set; } = string.Empty;

    public string? Perfil { get; set; }

    public int? CondominioId { get; set; }

    public string? NomeCondominio { get; set; }

    public string Acao { get; set; } = string.Empty;

    public string Entidade { get; set; } = string.Empty;

    public string? EntidadeId { get; set; }

    public string? Detalhes { get; set; }

    public string? Ip { get; set; }
}

public class AuditoriaPaginaResponse
{
    public int Total { get; set; }

    public int Pagina { get; set; }

    public int TamanhoPagina { get; set; }

    public List<AuditoriaItemResponse> Itens { get; set; } = new();
}

public class AuditoriaOpcoesResponse
{
    public List<string> Entidades { get; set; } = new();
}
