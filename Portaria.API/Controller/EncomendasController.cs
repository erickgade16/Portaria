using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Encomendas;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controller;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class EncomendasController : ControllerBase
{
    private readonly EncomendaService _service;

    public EncomendasController(
        EncomendaService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] int? apartamentoId,
        [FromQuery] int? moradorId,
        [FromQuery] StatusEncomenda? status)
    {
        var encomendas = await _service.ListarAsync(
            apartamentoId,
            moradorId,
            status);

        return Ok(encomendas);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> ObterPorId(int id)
    {
        var encomenda =
            await _service.ObterPorIdAsync(id);

        if (encomenda == null)
        {
            return NotFound(new
            {
                message = "Encomenda não encontrada."
            });
        }

        return Ok(encomenda);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(
        [FromBody] CriarEncomendaRequest request)
    {
        try
        {
            var encomenda =
                await _service.CriarAsync(request);

            return CreatedAtAction(
                nameof(ObterPorId),
                new { id = encomenda.Id },
                encomenda);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(
    int id,
    [FromBody] AtualizarEncomendaRequest request)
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
    }
}