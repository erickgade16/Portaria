using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Assinaturas;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

// Planos e cobrança dos condomínios: só o dono do sistema.
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin")]
public class AssinaturasController : ControllerBase
{
    private readonly AssinaturaService _service;

    public AssinaturasController(AssinaturaService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        return Ok(await _service.ListarAsync());
    }

    [HttpPut("{condominioId:int}")]
    public async Task<IActionResult> Salvar(
        int condominioId,
        [FromBody] SalvarAssinaturaRequest request)
    {
        try
        {
            var resposta = await _service.SalvarAsync(condominioId, request);

            return resposta is null ? NaoEncontrado() : Ok(resposta);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("{condominioId:int}/pagamentos")]
    public async Task<IActionResult> ListarPagamentos(int condominioId)
    {
        var pagamentos = await _service.ListarPagamentosAsync(condominioId);

        return pagamentos is null ? NaoEncontrado() : Ok(pagamentos);
    }

    [HttpPost("{condominioId:int}/pagamentos")]
    public async Task<IActionResult> RegistrarPagamento(
        int condominioId,
        [FromBody] RegistrarPagamentoRequest request)
    {
        try
        {
            var resposta =
                await _service.RegistrarPagamentoAsync(condominioId, request);

            return resposta is null ? NaoEncontrado() : Ok(resposta);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("pagamentos/{pagamentoId:int}")]
    public async Task<IActionResult> ExcluirPagamento(int pagamentoId)
    {
        var excluido = await _service.ExcluirPagamentoAsync(pagamentoId);

        return excluido
            ? NoContent()
            : NotFound(new { message = "Pagamento não encontrado." });
    }

    private IActionResult NaoEncontrado()
    {
        return NotFound(new { message = "Condomínio não encontrado." });
    }
}
