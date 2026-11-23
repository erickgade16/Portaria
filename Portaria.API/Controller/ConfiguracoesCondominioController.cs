using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTOs.Condominios;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

[ApiController]
public class ConfiguracoesCondominioController : ControllerBase
{
    private readonly ConfiguracaoCondominioService _service;

    public ConfiguracoesCondominioController(
        ConfiguracaoCondominioService service)
    {
        _service = service;
    }

    // Configuração do condomínio de quem está logado (usada pelas telas
    // da portaria: encomendas paradas, mensagens de WhatsApp...).
    [HttpGet("api/Configuracao")]
    [Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
    public async Task<IActionResult> ObterMinha()
    {
        return Ok(await _service.ObterMinhaAsync());
    }

    [HttpGet("api/Condominios/{condominioId:int}/configuracao")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> Obter(int condominioId)
    {
        var configuracao = await _service.ObterAsync(condominioId);

        return configuracao is null
            ? NaoEncontrado()
            : Ok(configuracao);
    }

    [HttpPut("api/Condominios/{condominioId:int}/configuracao")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> Salvar(
        int condominioId,
        [FromBody] SalvarConfiguracaoCondominioRequest request)
    {
        try
        {
            var configuracao = await _service.SalvarAsync(
                condominioId,
                request);

            return configuracao is null
                ? NaoEncontrado()
                : Ok(configuracao);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("api/Condominios/{condominioId:int}/resumo")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> ObterResumo(int condominioId)
    {
        var resumo = await _service.ObterResumoAsync(condominioId);

        return resumo is null
            ? NaoEncontrado()
            : Ok(resumo);
    }

    private IActionResult NaoEncontrado()
    {
        return NotFound(new { message = "Condomínio não encontrado." });
    }
}
