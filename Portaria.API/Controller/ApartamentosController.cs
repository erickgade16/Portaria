using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Apartamentos;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controller;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class ApartamentosController : ControllerBase
{
    private readonly ApartamentoService _service;

    public ApartamentosController(ApartamentoService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] string? bloco)
    {
        var apartamentos = await _service.ListarAsync(bloco);

        return Ok(apartamentos);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> ObterPorId(int id)
    {
        var apartamento = await _service.ObterPorIdAsync(id);

        if (apartamento == null)
        {
            return NotFound(new
            {
                message = "Apartamento não encontrado."
            });
        }

        return Ok(apartamento);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(
        [FromBody] CriarApartamentoRequest request)
    {
        try
        {
            var apartamento = await _service.CriarAsync(request);

            return CreatedAtAction(
                nameof(ObterPorId),
                new { id = apartamento.Id },
                apartamento);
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

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(
        int id,
        [FromBody] AtualizarApartamentoRequest request)
    {
        try
        {
            await _service.AtualizarAsync(id, request);

            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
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

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> AlterarStatus(int id)
    {
        try
        {
            await _service.AlterarStatusAsync(id);

            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new
            {
                message = ex.Message
            });
        }
    }
}