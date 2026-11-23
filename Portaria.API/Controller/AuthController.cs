using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTOs.Auth;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private const int TamanhoMinimoSenha = 6;

    private readonly PortariaDbContext _context;
    private readonly ITokenService _tokenService;
    private readonly IUsuarioLogado _usuarioLogado;
    private readonly PasswordHasher<Usuario> _passwordHasher;

    public AuthController(
        PortariaDbContext context,
        ITokenService tokenService,
        IUsuarioLogado usuarioLogado)
    {
        _context = context;
        _tokenService = tokenService;
        _usuarioLogado = usuarioLogado;
        _passwordHasher = new PasswordHasher<Usuario>();
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request)
    {
        var email = request.Email?.Trim();

        if (string.IsNullOrWhiteSpace(email))
        {
            return CredenciaisInvalidas();
        }

        var usuario = await _context.Usuarios
            .Include(x => x.Condominio)
            .FirstOrDefaultAsync(x => x.Email == email);

        // Morador não tem conta: só recebe aviso no WhatsApp.
        if (usuario is null ||
            usuario.Perfil == PerfilUsuario.Morador)
        {
            return CredenciaisInvalidas();
        }

        if (!usuario.Ativo)
        {
            return Unauthorized(new
            {
                message = "Usuário inativo."
            });
        }

        var passwordResult = _passwordHasher.VerifyHashedPassword(
            usuario,
            usuario.SenhaHash,
            request.Senha ?? string.Empty);

        if (passwordResult == PasswordVerificationResult.Failed)
        {
            return CredenciaisInvalidas();
        }

        var token = _tokenService.GenerateToken(
            usuario.Id,
            usuario.CondominioId,
            usuario.Nome,
            usuario.Perfil.ToString());

        return Ok(new LoginResponse
        {
            Token = token,
            UsuarioId = usuario.Id,
            Nome = usuario.Nome,
            Perfil = usuario.Perfil.ToString(),
            CondominioId = usuario.CondominioId,
            NomeCondominio = usuario.Condominio?.Nome
        });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var usuario = await _context.Usuarios
            .AsNoTracking()
            .Include(x => x.Condominio)
            .FirstOrDefaultAsync(x => x.Id == _usuarioLogado.UsuarioId);

        if (usuario is null)
        {
            return NotFound(new
            {
                message = "Usuário não encontrado."
            });
        }

        return Ok(new
        {
            id = usuario.Id,
            nome = usuario.Nome,
            email = usuario.Email,
            whatsApp = usuario.WhatsApp,
            perfil = usuario.Perfil.ToString(),
            condominioId = usuario.CondominioId,
            nomeCondominio = usuario.Condominio?.Nome
        });
    }

    [HttpPut("senha")]
    [Authorize]
    public async Task<IActionResult> AlterarSenha(
        [FromBody] AlterarSenhaRequest request)
    {
        if ((request.NovaSenha ?? string.Empty).Length <
            TamanhoMinimoSenha)
        {
            return BadRequest(new
            {
                message =
                    $"A nova senha deve ter pelo menos {TamanhoMinimoSenha} caracteres."
            });
        }

        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(x => x.Id == _usuarioLogado.UsuarioId);

        if (usuario is null)
        {
            return NotFound(new
            {
                message = "Usuário não encontrado."
            });
        }

        var resultado = _passwordHasher.VerifyHashedPassword(
            usuario,
            usuario.SenhaHash,
            request.SenhaAtual ?? string.Empty);

        if (resultado == PasswordVerificationResult.Failed)
        {
            return BadRequest(new
            {
                message = "A senha atual está incorreta."
            });
        }

        usuario.SenhaHash = _passwordHasher.HashPassword(
            usuario,
            request.NovaSenha!);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Senha alterada com sucesso."
        });
    }

    // Solução provisória ("Esqueci minha senha" sem confirmação por
    // e-mail). Não protege contra quem souber o e-mail de outro
    // usuário: trocar por link/código enviado por e-mail antes de
    // colocar o sistema em produção.
    [HttpPost("redefinir-senha")]
    public async Task<IActionResult> RedefinirSenha(
        [FromBody] RedefinirSenhaRequest request)
    {
        var mensagemPadrao = new
        {
            message = "Não foi possível redefinir a senha."
        };

        var email = request.Email?.Trim();

        if (string.IsNullOrWhiteSpace(email) ||
            (request.NovaSenha ?? string.Empty).Length <
                TamanhoMinimoSenha)
        {
            return BadRequest(new
            {
                message =
                    $"Informe o e-mail e uma senha com pelo menos {TamanhoMinimoSenha} caracteres."
            });
        }

        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(x => x.Email == email);

        // Nunca por aqui para SuperAdmin (conta mais sensível) nem
        // para morador (que não tem conta).
        if (usuario is null ||
            !usuario.Ativo ||
            usuario.Perfil is PerfilUsuario.SuperAdmin
                or PerfilUsuario.Morador)
        {
            return BadRequest(mensagemPadrao);
        }

        usuario.SenhaHash = _passwordHasher.HashPassword(
            usuario,
            request.NovaSenha!);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Senha redefinida com sucesso."
        });
    }

    private IActionResult CredenciaisInvalidas()
    {
        return Unauthorized(new
        {
            message = "E-mail ou senha inválidos."
        });
    }
}
