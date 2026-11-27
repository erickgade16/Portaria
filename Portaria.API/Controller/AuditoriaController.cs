using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Auditoria;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin")]
public class AuditoriaController : ControllerBase
{
    private readonly AuditoriaService _service;

    public AuditoriaController(AuditoriaService service)
    {
        _service = service;
    }

    // GET: api/Auditoria?inicio=...&fim=...&usuario=...&acao=Criou&entidade=Encomenda&condominioId=1&busca=...&pagina=1&tamanhoPagina=25
    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] AuditoriaFiltro filtro)
    {
        return Ok(await _service.ListarAsync(filtro));
    }

    // GET: api/Auditoria/opcoes
    [HttpGet("opcoes")]
    public async Task<IActionResult> Opcoes()
    {
        return Ok(await _service.ObterOpcoesAsync());
    }
}
