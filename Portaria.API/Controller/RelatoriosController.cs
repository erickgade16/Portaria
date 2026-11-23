using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador")]
public class RelatoriosController : ControllerBase
{
    private readonly RelatorioService _service;

    public RelatoriosController(RelatorioService service)
    {
        _service = service;
    }

    // GET: api/Relatorios/encomendas?inicio=...&fim=...&fusoMinutos=-180
    [HttpGet("encomendas")]
    public async Task<IActionResult> Encomendas(
        [FromQuery] DateTimeOffset inicio,
        [FromQuery] DateTimeOffset fim,
        [FromQuery] int? condominioId,
        [FromQuery] int fusoMinutos = 0)
    {
        try
        {
            var relatorio = await _service.GerarEncomendasAsync(
                inicio.UtcDateTime,
                fim.UtcDateTime,
                condominioId,
                fusoMinutos);

            return Ok(relatorio);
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
