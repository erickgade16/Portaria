using Portaria.Domain.Entities;

namespace Portaria.Application.DTO.Usuarios;

public class UsuarioResponse
{
    public int Id { get; set; }

    public int? CondominioId { get; set; }

    public string? NomeCondominio { get; set; }

    public int? ApartamentoId { get; set; }

    public string? Bloco { get; set; }

    public string? NumeroApartamento { get; set; }

    public TipoUnidade? TipoUnidade { get; set; }

    public string Nome { get; set; } = string.Empty;

    public string? Email { get; set; }

    public string? WhatsApp { get; set; }

    public bool Ativo { get; set; }

    public PerfilUsuario Perfil { get; set; }

    public DateTime DataCadastro { get; set; }
}