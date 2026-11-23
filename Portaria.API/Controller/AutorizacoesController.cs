using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Autorizacoes;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class AutorizacoesController : ControllerBase
{
    private readonly AutorizacaoEntradaService _service;

    public AutorizacoesController(AutorizacaoEntradaService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        return Ok(await _service.ListarAsync());
    }

    [HttpPost]
    public async Task<IActionResult> Criar(
        [FromBody] CriarAutorizacaoRequest request)
    {
        try
        {
            var autorizacao = await _service.CriarAsync(request);

            return StatusCode(StatusCodes.Status201Created, autorizacao);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("{id:int}/entrada")]
    public async Task<IActionResult> RegistrarEntrada(int id)
    {
        try
        {
            var autorizacao = await _service.RegistrarEntradaAsync(id);

            return autorizacao is null ? NaoEncontrada() : Ok(autorizacao);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("{id:int}/cancelar")]
    public async Task<IActionResult> Cancelar(int id)
    {
        try
        {
            var autorizacao = await _service.CancelarAsync(id);

            return autorizacao is null ? NaoEncontrada() : Ok(autorizacao);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    private IActionResult NaoEncontrada()
    {
        return NotFound(new { message = "Autorização não encontrada." });
    }
}
