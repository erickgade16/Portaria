using Portaria.Domain.Entities;

namespace Portaria.Application.Interfaces;

public interface IUsuarioRepository
{
    Task<List<Usuario>> ListarAsync(
        int? condominioId = null,
        PerfilUsuario? perfil = null,
        bool? ativo = null);

    Task<Usuario?> ObterPorIdAsync(int id);

    Task<Usuario?> ObterPorEmailAsync(string email);

    Task AdicionarAsync(Usuario usuario);

    Task AtualizarAsync(Usuario usuario);
}