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

    Task<List<Usuario>> ListarPorWhatsAppAsync(string whatsApp);

    Task AdicionarAsync(Usuario usuario);

    Task<bool> AtualizarAsync(Usuario usuario);

    Task<bool> AlterarStatusAsync(int id);
}