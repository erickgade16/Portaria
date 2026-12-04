using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Ocorrencias;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

// Painel: a equipe acompanha e atualiza as ocorrências dos moradores.
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class OcorrenciasController : ControllerBase
{
    private readonly OcorrenciaService _service;

    public OcorrenciasController(OcorrenciaService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar() =>
        Ok(await _service.ListarAsync());

    [HttpGet("{id:int}/foto")]
    public async Task<IActionResult> Foto(int id)
    {
        var foto = await _service.ObterFotoAsync(id);

        return foto is null
            ? NotFound(new { message = "Foto não encontrada." })
            : Ok(foto);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(
        int id,
        [FromBody] AtualizarOcorrenciaRequest request)
    {
        try
        {
            var atualizada = await _service.AtualizarAsync(id, request);

            return atualizada is null
                ? NotFound(new { message = "Ocorrência não encontrada." })
                : Ok(atualizada);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
