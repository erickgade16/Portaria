using Portaria.Domain.Entities;

namespace Portaria.Application.DTO.Classificados;

public class CriarAnuncioRequest
{
    public string Titulo { get; set; } = string.Empty;

    public string? Descricao { get; set; }

    // Vazio = a combinar.
    public decimal? Preco { get; set; }

    // WhatsApp do vendedor. Vazio = usa o do cadastro.
    public string? Contato { get; set; }

    // Até 5 fotos em base64, sem o prefixo "data:...". Opcional.
    public List<string>? FotosBase64 { get; set; }
}

// Anúncio cadastrado pela equipe, em nome de um morador.
public class CriarAnuncioPelaEquipeRequest : CriarAnuncioRequest
{
    public int MoradorId { get; set; }
}

public class EditarAnuncioRequest : CriarAnuncioRequest
{
    // Ids das fotos atuais que devem ser removidas.
    public List<int>? RemoverFotoIds { get; set; }
}

public class MotivoAnuncioRequest
{
    public string? Motivo { get; set; }
}

public class AnuncioResponse
{
    public int Id { get; set; }

    public int CondominioId { get; set; }

    public string CondominioNome { get; set; } = string.Empty;

    public int ApartamentoId { get; set; }

    public string? Bloco { get; set; }

    public string NumeroApartamento { get; set; } = string.Empty;

    public TipoUnidade TipoUnidade { get; set; }

    public int MoradorId { get; set; }

    public string NomeMorador { get; set; } = string.Empty;

    public string Titulo { get; set; } = string.Empty;

    public string? Descricao { get; set; }

    public decimal? Preco { get; set; }

    // Ids das fotos, na ordem. Os bytes só vêm quando a foto é aberta.
    public List<int> FotoIds { get; set; } = new();

    // Só vem para a equipe, para o dono e quando o anúncio está aprovado.
    public string? Contato { get; set; }

    public StatusAnuncio Status { get; set; }

    // Pendente, Aprovado, Recusado, Vendido, Removido
    public string Situacao { get; set; } = string.Empty;

    public string? Motivo { get; set; }

    // No app: o anúncio é do próprio morador.
    public bool Meu { get; set; }

    public DateTime DataCriacao { get; set; }
}

public class AnuncioFotoResponse
{
    public string Tipo { get; set; } = string.Empty;

    public string Base64 { get; set; } = string.Empty;
}
