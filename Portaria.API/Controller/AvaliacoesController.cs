using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTOs.Avaliacoes;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

// Contas de avaliação (48 horas): só o dono do sistema cria.
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin")]
public class AvaliacoesController : ControllerBase
{
    private readonly AvaliacaoService _service;

    public AvaliacoesController(AvaliacaoService service)
    {
        _service = service;
    }

    [HttpPost]
    public async Task<IActionResult> Criar(
        [FromBody] CriarAvaliacaoRequest request)
    {
        try
        {
            var avaliacao = await _service.CriarAsync(request);

            return Ok(avaliacao);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
