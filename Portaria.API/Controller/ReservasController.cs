using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Reservas;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

// Painel: a equipe vê, aprova, recusa e cancela reservas e cadastra espaços.
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class ReservasController : ControllerBase
{
    private readonly ReservaEspacoService _service;

    public ReservasController(ReservaEspacoService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar() =>
        Ok(await _service.ListarAsync());

    [HttpPost("{id:int}/aprovar")]
    public Task<IActionResult> Aprovar(int id) =>
        Executar(async () => Resposta(await _service.AprovarAsync(id)));

    [HttpPost("{id:int}/recusar")]
    public Task<IActionResult> Recusar(int id, [FromBody] MotivoRequest request) =>
        Executar(async () =>
            Resposta(await _service.RecusarAsync(id, request?.Motivo)));

    [HttpPost("{id:int}/cancelar")]
    public Task<IActionResult> Cancelar(int id, [FromBody] MotivoRequest request) =>
        Executar(async () =>
            Resposta(await _service.CancelarPelaEquipeAsync(id, request?.Motivo)));

    [HttpGet("espacos")]
    public async Task<IActionResult> Espacos() =>
        Ok(await _service.ListarEspacosAsync());

    [HttpPost("espacos")]
    [Authorize(Roles = "SuperAdmin,Administrador")]
    public Task<IActionResult> CriarEspaco([FromBody] SalvarEspacoRequest request) =>
        Executar(async () =>
            StatusCode(
                StatusCodes.Status201Created,
                await _service.CriarEspacoAsync(request)));

    [HttpPut("espacos/{id:int}")]
    [Authorize(Roles = "SuperAdmin,Administrador")]
    public Task<IActionResult> AtualizarEspaco(
        int id,
        [FromBody] SalvarEspacoRequest request) =>
        Executar(async () =>
            Resposta(await _service.AtualizarEspacoAsync(id, request)));

    private IActionResult Resposta(object? item) =>
        item is null
            ? NotFound(new { message = "Registro não encontrado." })
            : Ok(item);

    private async Task<IActionResult> Executar(Func<Task<IActionResult>> acao)
    {
        try
        {
            return await acao();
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
}
