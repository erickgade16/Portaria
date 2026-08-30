using Portaria.Application.DTO.Usuarios;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Microsoft.AspNetCore.Identity;

namespace Portaria.Infrastructure.Services;

public class UsuarioService
{
    private readonly IUsuarioRepository _repository;
    private readonly PasswordHasher<Usuario> _passwordHasher;

    public UsuarioService(IUsuarioRepository repository)
    {
        _repository = repository;
        _passwordHasher = new PasswordHasher<Usuario>();
    }

    public async Task<List<UsuarioResponse>> ListarAsync(
        int? condominioId,
        PerfilUsuario? perfil,
        bool? ativo)
    {
        var usuarios = await _repository.ListarAsync(
            condominioId,
            perfil,
            ativo);

        return usuarios
            .Select(Mapear)
            .ToList();
    }

    public async Task<UsuarioResponse?> ObterPorIdAsync(int id)
    {
        var usuario = await _repository.ObterPorIdAsync(id);

        return usuario == null
            ? null
            : Mapear(usuario);
    }

    public async Task<UsuarioResponse> CriarAsync(
        CriarUsuarioRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Nome))
        {
            throw new ArgumentException(
                "O nome é obrigatório.");
        }

        if (string.IsNullOrWhiteSpace(request.Senha))
        {
            throw new ArgumentException(
                "A senha é obrigatória.");
        }

        if (string.IsNullOrWhiteSpace(request.WhatsApp))
        {
            throw new ArgumentException(
                "O WhatsApp é obrigatório.");
        }

        if (!string.IsNullOrWhiteSpace(request.Email))
        {
            var emailExistente =
                await _repository.ObterPorEmailAsync(
                    request.Email.Trim());

            if (emailExistente != null)
            {
                throw new InvalidOperationException(
                    "Já existe um usuário com este e-mail.");
            }
        }

        ValidarPerfil(request.Perfil);

        if (request.Perfil == PerfilUsuario.Morador)
        {
            if (!request.CondominioId.HasValue)
            {
                throw new ArgumentException(
                    "O condomínio é obrigatório para o morador.");
            }

            if (!request.ApartamentoId.HasValue)
            {
                throw new ArgumentException(
                    "O apartamento é obrigatório para o morador.");
            }
        }

        var usuario = new Usuario
        {
            CondominioId = request.CondominioId,
            ApartamentoId = request.ApartamentoId,

            Nome = request.Nome.Trim(),
            Email = request.Email?.Trim(),
            WhatsApp = request.WhatsApp.Trim(),

            Perfil = request.Perfil,
            Ativo = true,
            DataCadastro = DateTime.UtcNow
        };

        usuario.SenhaHash = _passwordHasher.HashPassword(
            usuario,
            request.Senha
        );

        await _repository.AdicionarAsync(usuario);

        var criado = await _repository.ObterPorIdAsync(usuario.Id);

        if (criado == null)
        {
            throw new InvalidOperationException(
                "Não foi possível consultar o usuário criado.");
        }

        return Mapear(criado);
    }

    public async Task AtualizarAsync(
        int id,
        AtualizarUsuarioRequest request)
    {
        var usuario = await _repository.ObterPorIdAsync(id);

        if (usuario == null)
        {
            throw new KeyNotFoundException(
                "Usuário não encontrado.");
        }

        if (string.IsNullOrWhiteSpace(request.Nome))
        {
            throw new ArgumentException(
                "O nome é obrigatório.");
        }

        if (string.IsNullOrWhiteSpace(request.WhatsApp))
        {
            throw new ArgumentException(
                "O WhatsApp é obrigatório.");
        }

        ValidarPerfil(request.Perfil);

        if (!string.IsNullOrWhiteSpace(request.Email))
        {
            var emailExistente =
                await _repository.ObterPorEmailAsync(
                    request.Email.Trim());

            if (emailExistente != null &&
                emailExistente.Id != id)
            {
                throw new InvalidOperationException(
                    "Já existe outro usuário com este e-mail.");
            }
        }

        if (request.Perfil == PerfilUsuario.Morador)
        {
            if (!request.CondominioId.HasValue)
            {
                throw new ArgumentException(
                    "O condomínio é obrigatório para o morador.");
            }

            if (!request.ApartamentoId.HasValue)
            {
                throw new ArgumentException(
                    "O apartamento é obrigatório para o morador.");
            }
        }

        usuario.CondominioId = request.CondominioId;
        usuario.ApartamentoId = request.ApartamentoId;

        usuario.Nome = request.Nome.Trim();
        usuario.Email = request.Email?.Trim();
        usuario.WhatsApp = request.WhatsApp.Trim();

        usuario.Perfil = request.Perfil;

        await _repository.AtualizarAsync(usuario);
    }

    public async Task AlterarStatusAsync(int id)
    {
        var usuario = await _repository.ObterPorIdAsync(id);

        if (usuario == null)
        {
            throw new KeyNotFoundException(
                "Usuário não encontrado.");
        }

        usuario.Ativo = !usuario.Ativo;

        await _repository.AtualizarAsync(usuario);
    }

    private static void ValidarPerfil(
        PerfilUsuario perfil)
    {
        if (!Enum.IsDefined(typeof(PerfilUsuario), perfil))
        {
            throw new ArgumentException(
                "Perfil de usuário inválido.");
        }
    }

    private static UsuarioResponse Mapear(
        Usuario usuario)
    {
        return new UsuarioResponse
        {
            Id = usuario.Id,

            CondominioId = usuario.CondominioId,
            ApartamentoId = usuario.ApartamentoId,

            Bloco = usuario.Apartamento?.Bloco,
            NumeroApartamento =
                usuario.Apartamento?.Numero,

            Nome = usuario.Nome,
            Email = usuario.Email,
            WhatsApp = usuario.WhatsApp,

            Ativo = usuario.Ativo,
            Perfil = usuario.Perfil,

            DataCadastro = usuario.DataCadastro
        };
    }
}