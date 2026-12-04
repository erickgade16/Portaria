using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTOs.Condominios;
using Portaria.Application.Interfaces;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin")]
public class CondominiosController : ControllerBase
{
    private readonly ICondominioService _service;

    public CondominiosController(
        ICondominioService service)
    {
        _service = service;
    }

    [HttpPost]
    public async Task<IActionResult> Criar(
        [FromBody] CriarCondominioRequest request)
    {
        var condominio = await _service.CriarAsync(request);

        return CreatedAtAction(
            nameof(ObterPorId),
            new { id = condominio.Id },
            condominio);
    }

    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        var condominios = await _service.ListarAsync();

        return Ok(condominios);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> ObterPorId(int id)
    {
        var condominio = await _service.ObterPorIdAsync(id);

        if (condominio is null)
            return NotFound(new
            {
                message = "Condomínio não encontrado."
            });

        return Ok(condominio);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(
        int id,
        [FromBody] AtualizarCondominioRequest request)
    {
        var atualizado = await _service.AtualizarAsync(
            id,
            request);

        if (!atualizado)
        {
            return NotFound(new
            {
                message = "Condomínio não encontrado."
            });
        }

        return NoContent();
    }

    // Módulos (abas do painel e do aplicativo) ligados em cada condomínio.
    [HttpGet("{id:int}/modulos")]
    public async Task<IActionResult> ListarModulos(int id)
    {
        var modulos = await _service.ListarModulosAsync(id);

        if (modulos is null)
        {
            return NotFound(new
            {
                message = "Condomínio não encontrado."
            });
        }

        return Ok(modulos);
    }

    [HttpPut("{id:int}/modulos")]
    public async Task<IActionResult> SalvarModulos(
        int id,
        [FromBody] SalvarModulosRequest request)
    {
        var salvo = await _service.SalvarModulosAsync(id, request);

        if (!salvo)
        {
            return NotFound(new
            {
                message = "Condomínio não encontrado."
            });
        }

        return NoContent();
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> AlterarStatus(int id)
    {
        var atualizado = await _service.AlterarStatusAsync(id);

        if (!atualizado)
        {
            return NotFound(new
            {
                message = "Condomínio não encontrado."
            });
        }

        return NoContent();
    }
}