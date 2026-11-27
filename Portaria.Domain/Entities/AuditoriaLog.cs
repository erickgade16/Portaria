namespace Portaria.Domain.Entities;

// Registro de auditoria: quem fez o quê, em qual condomínio e quando.
// Só é gravado pelo sistema; ninguém edita nem apaga pela API.
public class AuditoriaLog
{
    public int Id { get; set; }

    // Sempre em UTC.
    public DateTime DataHora { get; set; }

    // Vazio quando não há usuário logado (login errado, rotina automática).
    public int? UsuarioId { get; set; }

    public string UsuarioNome { get; set; } = string.Empty;

    public string? Perfil { get; set; }

    public int? CondominioId { get; set; }

    // Criou, Alterou, Excluiu, Login ou LoginFalhou.
    public string Acao { get; set; } = string.Empty;

    // Nome da entidade afetada (Encomenda, Usuario...) ou "Sessao" no login.
    public string Entidade { get; set; } = string.Empty;

    public string? EntidadeId { get; set; }

    // JSON com os campos: { "Campo": { "de": "...", "para": "..." } } ao
    // alterar, ou { "Campo": "valor" } ao criar/excluir.
    public string? Detalhes { get; set; }

    public string? Ip { get; set; }
}
