namespace Portaria.Application.DTO.Solicitacoes;

public class CriarSolicitacaoRequest
{
    // Endereço do condomínio: é por ele que o sistema acha o condomínio.
    public string EnderecoCondominio { get; set; } = string.Empty;

    public string NumeroCondominio { get; set; } = string.Empty;

    public string CidadeCondominio { get; set; } = string.Empty;

    public string Nome { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string WhatsApp { get; set; } = string.Empty;

    public string? Bloco { get; set; }

    public string NumeroApartamento { get; set; } = string.Empty;

    public string? Andar { get; set; }

    public string? Lote { get; set; }

    public string? Ocupante { get; set; }

    public string? NomeLoja { get; set; }

    public string Senha { get; set; } = string.Empty;
}

public class RecusarSolicitacaoRequest
{
    public string? Motivo { get; set; }
}

public class RedefinirSenhaMoradorRequest
{
    public string Email { get; set; } = string.Empty;

    public string WhatsApp { get; set; } = string.Empty;

    public string NovaSenha { get; set; } = string.Empty;
}

public class BuscarCondominioRequest
{
    public string Endereco { get; set; } = string.Empty;

    public string Numero { get; set; } = string.Empty;

    public string Cidade { get; set; } = string.Empty;
}

public class CondominioEncontradoResponse
{
    public string Nome { get; set; } = string.Empty;

    // Tipo de unidade padrão do condomínio (o app adapta os campos).
    public TipoUnidade TipoUnidade { get; set; } = TipoUnidade.Apartamento;
}

public class SolicitacaoResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string CondominioNome { get; set; } = string.Empty;

    public string Nome { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string WhatsApp { get; set; } = string.Empty;

    public string? Bloco { get; set; }

    public string NumeroApartamento { get; set; } = string.Empty;

    public string? Andar { get; set; }

    public string? Lote { get; set; }

    public string? Ocupante { get; set; }

    public string? NomeLoja { get; set; }

    public TipoUnidade TipoUnidade { get; set; } = TipoUnidade.Apartamento;

    // Pendente, Aprovada ou Recusada.
    public string Status { get; set; } = string.Empty;

    public DateTime DataSolicitacao { get; set; }

    public DateTime? DataResposta { get; set; }

    public string? Motivo { get; set; }
}
