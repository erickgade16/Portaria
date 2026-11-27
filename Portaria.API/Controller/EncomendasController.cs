using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Portaria.Application.DTO.Encomendas;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Services;
using System.Security.Claims;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class EncomendasController : ControllerBase
{
    private readonly EncomendaService _service;

    public EncomendasController(EncomendaService service)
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
        var encomenda = await _service.ObterPorIdAsync(id);

        if (encomenda == null)
        {
            return NotFound(new
            {
                message = "Encomenda não encontrada."
            });
        }

        return Ok(encomenda);
    }

    [HttpGet("{id:int}/notificacoes")]
    public async Task<IActionResult> ListarNotificacoes(int id)
    {
        var notificacoes = await _service.ListarNotificacoesAsync(id);

        if (notificacoes == null)
        {
            return NotFound(new
            {
                message = "Encomenda não encontrada."
            });
        }

        return Ok(notificacoes);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(
        [FromBody] CriarEncomendaRequest request)
    {
        try
        {
            var encomenda = await _service.CriarAsync(request);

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
    }

    [HttpPatch("{id:int}/retirada")]
    public async Task<IActionResult> RegistrarRetirada(
        int id,
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)]
        RegistrarRetiradaRequest? request)
    {
        var usuarioIdClaim =
            User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(usuarioIdClaim, out var usuarioId))
        {
            return Unauthorized(new
            {
                message = "Usuário não identificado."
            });
        }

        try
        {
            await _service.RegistrarRetiradaAsync(
                id,
                usuarioId,
                request?.Codigo);

            return Ok(new
            {
                message = "Retirada registrada com sucesso."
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
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }

    [HttpPost("{id:int}/avisos")]
    public async Task<IActionResult> RegistrarAviso(int id)
    {
        try
        {
            await _service.RegistrarAvisoAsync(id);

            return Ok(new
            {
                message = "Aviso registrado com sucesso."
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

    // POST: api/Encomendas/5/aviso-chegada
    [HttpPost("{id:int}/aviso-chegada")]
    public async Task<IActionResult> RegistrarAvisoChegada(int id)
    {
        try
        {
            await _service.RegistrarAvisoChegadaAsync(id);

            return Ok(new
            {
                message = "Aviso registrado com sucesso."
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