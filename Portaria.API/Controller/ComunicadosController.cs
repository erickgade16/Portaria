using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Comunicados;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class ComunicadosController : ControllerBase
{
    private readonly ComunicadoService _service;

    public ComunicadosController(ComunicadoService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar() =>
        Ok(await _service.ListarAsync());

    [HttpGet("anexos/{id:int}")]
    public async Task<IActionResult> Anexo(int id)
    {
        var anexo = await _service.ObterAnexoAsync(id);

        return anexo is null
            ? NotFound(new { message = "Anexo não encontrado." })
            : Ok(anexo);
    }

    [HttpPost]
    public async Task<IActionResult> Enviar(
        [FromBody] EnviarComunicadoRequest request)
    {
        try
        {
            var resposta = await _service.EnviarAsync(request);

            return Ok(resposta);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }
}
