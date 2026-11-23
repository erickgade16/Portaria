using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Usuarios;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class UsuariosController : ControllerBase
{
    private readonly UsuarioService _service;

    public UsuariosController(UsuarioService service)
    {
        _service = service;
    }

    // GET: api/Usuarios
    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] int? condominioId,
        [FromQuery] PerfilUsuario? perfil,
        [FromQuery] bool? ativo,
        [FromQuery] int? apartamentoId)
    {
        var usuarios = await _service.ListarAsync(
            condominioId,
            perfil,
            ativo,
            apartamentoId);

        return Ok(usuarios);
    }

    // GET: api/Usuarios/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> ObterPorId(int id)
    {
        var usuario = await _service.ObterPorIdAsync(id);

        if (usuario == null)
        {
            return NotFound(new
            {
                message = "Usuário não encontrado."
            });
        }

        return Ok(usuario);
    }

    // POST: api/Usuarios
    [HttpPost]
    public async Task<IActionResult> Criar(
        [FromBody] CriarUsuarioRequest request)
    {
        try
        {
            var usuario = await _service.CriarAsync(request);

            return CreatedAtAction(
                nameof(ObterPorId),
                new { id = usuario.Id },
                usuario);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(
                StatusCodes.Status403Forbidden,
                new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                message = ex.Message
            });
        }
    }

    // PUT: api/Usuarios/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(
        int id,
        [FromBody] AtualizarUsuarioRequest request)
    {
        try
        {
            await _service.AtualizarAsync(id, request);

            return NoContent();
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(
                StatusCodes.Status403Forbidden,
                new { message = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new
            {
                message = ex.Message
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                message = ex.Message
            });
        }
    }

    // PATCH: api/Usuarios/1/status
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> AlterarStatus(int id)
    {
        try
        {
            await _service.AlterarStatusAsync(id);

            return Ok(new
            {
                message = "Status do usuário alterado com sucesso."
            });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new
            {
                message = ex.Message
            });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                message = ex.Message
            });
        }
    }
}