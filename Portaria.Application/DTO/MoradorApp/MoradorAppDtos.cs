namespace Portaria.Application.DTO.MoradorApp;

public class MoradorLoginResponse
{
    public string Token { get; set; } = string.Empty;

    public int UsuarioId { get; set; }

    public string Nome { get; set; } = string.Empty;

    public string Perfil { get; set; } = string.Empty;

    public int? CondominioId { get; set; }

    public string? NomeCondominio { get; set; }

    public int? ApartamentoId { get; set; }

    public string? Bloco { get; set; }

    public string? NumeroApartamento { get; set; }

    public TipoUnidade? TipoUnidade { get; set; }

    // Senha definida pela portaria: o app pede para criar a própria senha.
    public bool DeveTrocarSenha { get; set; }

    // Abas do app desligadas para o condomínio (chaves "app.xxx").
    public List<string> ModulosDesativados { get; set; } = new();
}

public class MoradorPerfilResponse
{
    public int Id { get; set; }

    public string Nome { get; set; } = string.Empty;

    public string? Email { get; set; }

    public string? WhatsApp { get; set; }

    public string? NomeCondominio { get; set; }

    public string? Bloco { get; set; }

    public string? NumeroApartamento { get; set; }

    public TipoUnidade? TipoUnidade { get; set; }

    public string? HorarioAbertura { get; set; }

    public string? HorarioFechamento { get; set; }

    public List<string> ModulosDesativados { get; set; } = new();
}

public class MoradorEncomendaResponse
{
    public int Id { get; set; }

    // Ex.: 2026-0042. Nulo em encomendas antigas ainda sem número.
    public string? Numero { get; set; }

    public string? Transportadora { get; set; }

    public string? CodigoRastreio { get; set; }

    public string? Observacao { get; set; }

    // Código que o morador informa na portaria ao retirar (só enquanto aguarda).
    public string? CodigoRetirada { get; set; }

    // Aguardando, Retirada ou Contestada.
    public string Status { get; set; } = string.Empty;

    public string NomeMorador { get; set; } = string.Empty;

    public DateTime DataRecebimento { get; set; }

    public DateTime? DataRetirada { get; set; }
}

public class MoradorAvisoResponse
{
    public int Id { get; set; }

    // Motoboy, IFood, Visita, Outro ou Comunicado.
    public string Tipo { get; set; } = string.Empty;

    public string? Descricao { get; set; }

    // Texto completo (comunicados); no aviso rápido é o mesmo da Descricao.
    public string? Mensagem { get; set; }

    // Quem da portaria enviou; vazio nos avisos automáticos de encomenda.
    public string? NomeEnviadoPor { get; set; }

    public DateTime DataEnvio { get; set; }

    // Fotos e PDFs do comunicado. O conteúdo só vem ao abrir o anexo.
    public List<AnexoAvisoResponse> Anexos { get; set; } = new();
}

public class AnexoAvisoResponse
{
    public int Id { get; set; }

    public string Nome { get; set; } = string.Empty;

    // image/jpeg, image/png ou application/pdf
    public string Tipo { get; set; } = string.Empty;
}

public class AnexoArquivoResponse
{
    public string Nome { get; set; } = string.Empty;

    public string Tipo { get; set; } = string.Empty;

    public string Base64 { get; set; } = string.Empty;
}

public class RegistrarPushRequest
{
    public string Token { get; set; } = string.Empty;
}

public class AtualizarDadosMoradorRequest
{
    public string Nome { get; set; } = string.Empty;

    public string WhatsApp { get; set; } = string.Empty;
}

public class AlterarEmailMoradorRequest
{
    public string NovoEmail { get; set; } = string.Empty;

    public string SenhaAtual { get; set; } = string.Empty;
}

public class AlterarSenhaMoradorRequest
{
    public string SenhaAtual { get; set; } = string.Empty;

    public string NovaSenha { get; set; } = string.Empty;
}
