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
    private readonly PortariaDbContext _context;
    private readonly ITokenService _tokenService;
    private readonly PasswordHasher<Usuario> _passwordHasher;

    public AuthController(
        PortariaDbContext context,
        ITokenService tokenService)
    {
        _context = context;
        _tokenService = tokenService;
        _passwordHasher = new PasswordHasher<Usuario>();
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request)
    {
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(x => x.Email == request.Email);

        if (usuario is null)
        {
            return Unauthorized(new
            {
                message = "E-mail ou senha inválidos."
            });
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
            request.Senha);

        if (passwordResult == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new
            {
                message = "E-mail ou senha inválidos."
            });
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
            CondominioId = usuario.CondominioId
        });
    }

    [HttpPost("register-test")]
    public async Task<IActionResult> RegisterTest()
    {
        var usuario = new Usuario
        {
            CondominioId = 3,
            Nome = "Administrador Teste",
            Email = "admin@teste.com",
            WhatsApp = "5511999999999",
            Perfil = PerfilUsuario.Administrador,
            Ativo = true
        };

        usuario.SenhaHash = _passwordHasher.HashPassword(
            usuario,
            "123456"
        );

        _context.Usuarios.Add(usuario);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Usuário criado com sucesso."
        });
    }

    [HttpPost("test-password")]
    public async Task<IActionResult> TestPassword(
    [FromQuery] string email,
    [FromQuery] string senha)
    {
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(x => x.Email == email);

        if (usuario == null)
            return NotFound("Usuário não encontrado.");

        var resultado = _passwordHasher.VerifyHashedPassword(
            usuario,
            usuario.SenhaHash,
            senha
        );

        return Ok(new
        {
            Email = usuario.Email,
            Resultado = resultado.ToString()
        });
    }
}