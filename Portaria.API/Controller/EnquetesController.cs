using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Enquetes;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

// Painel: a equipe cria enquetes e acompanha o resultado.
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class EnquetesController : ControllerBase
{
    private readonly EnqueteService _service;

    public EnquetesController(EnqueteService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar() =>
        Ok(await _service.ListarAsync());

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Administrador")]
    public async Task<IActionResult> Criar([FromBody] CriarEnqueteRequest request)
    {
        try
        {
            return StatusCode(
                StatusCodes.Status201Created,
                await _service.CriarAsync(request));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("{id:int}/encerrar")]
    [Authorize(Roles = "SuperAdmin,Administrador")]
    public async Task<IActionResult> Encerrar(int id)
    {
        var enquete = await _service.EncerrarAsync(id);

        return enquete is null
            ? NotFound(new { message = "Enquete não encontrada." })
            : Ok(enquete);
    }
}
