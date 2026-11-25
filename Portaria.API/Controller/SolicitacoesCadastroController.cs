using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Solicitacoes;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

// Pedidos de cadastro de moradores que a portaria aprova ou recusa.
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class SolicitacoesCadastroController : ControllerBase
{
    private readonly SolicitacaoCadastroService _service;

    public SolicitacoesCadastroController(SolicitacaoCadastroService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] StatusSolicitacao? status)
    {
        return Ok(await _service.ListarAsync(status));
    }

    [HttpPost("{id:int}/aprovar")]
    public async Task<IActionResult> Aprovar(int id)
    {
        return await Executar(async () =>
        {
            var resposta = await _service.AprovarAsync(id);

            return resposta is null
                ? NotFound(new { message = "Solicitação não encontrada." })
                : Ok(resposta);
        });
    }

    [HttpPost("{id:int}/recusar")]
    public async Task<IActionResult> Recusar(
        int id,
        [FromBody] RecusarSolicitacaoRequest? request)
    {
        return await Executar(async () =>
        {
            var resposta = await _service.RecusarAsync(id, request?.Motivo);

            return resposta is null
                ? NotFound(new { message = "Solicitação não encontrada." })
                : Ok(resposta);
        });
    }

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
