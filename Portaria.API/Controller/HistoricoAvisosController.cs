using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class HistoricoAvisosController : ControllerBase
{
    private readonly HistoricoAvisosService _service;

    public HistoricoAvisosController(HistoricoAvisosService service)
    {
        _service = service;
    }

    // GET: api/HistoricoAvisos?dias=90&condominioId=1
    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] int dias = 90,
        [FromQuery] int? condominioId = null)
    {
        try
        {
            var itens = await _service.ListarAsync(dias, condominioId);

            return Ok(itens);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(
                StatusCodes.Status403Forbidden,
                new { message = ex.Message });
        }
    }
}
