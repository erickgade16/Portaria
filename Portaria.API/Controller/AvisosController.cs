using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Avisos;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class AvisosController : ControllerBase
{
    private readonly AvisoService _service;

    public AvisosController(AvisoService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        var avisos = await _service.ListarAsync();

        return Ok(avisos);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(
        [FromBody] CriarAvisoRequest request)
    {
        try
        {
            var aviso = await _service.CriarAsync(request);

            return StatusCode(StatusCodes.Status201Created, aviso);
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
}
