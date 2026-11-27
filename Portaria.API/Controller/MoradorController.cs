using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Autorizacoes;
using Portaria.Application.DTO.MoradorApp;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

// Rotas do aplicativo do morador. Só o perfil Morador entra aqui, e tudo
// é do próprio morador logado.
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Morador")]
public class MoradorController : ControllerBase
{
    private readonly MoradorAppService _app;
    private readonly AutorizacaoEntradaService _autorizacoes;

    public MoradorController(
        MoradorAppService app,
        AutorizacaoEntradaService autorizacoes)
    {
        _app = app;
        _autorizacoes = autorizacoes;
    }

    [HttpGet("perfil")]
    public async Task<IActionResult> Perfil()
    {
        return await Executar(async () => Ok(await _app.ObterPerfilAsync()));
    }

    [HttpPut("perfil")]
    public async Task<IActionResult> AtualizarPerfil(
        [FromBody] AtualizarDadosMoradorRequest request)
    {
        return await Executar(async () =>
            Ok(await _app.AtualizarDadosAsync(request)));
    }

    [HttpPut("senha")]
    public async Task<IActionResult> AlterarSenha(
        [FromBody] AlterarSenhaMoradorRequest request)
    {
        return await Executar(async () =>
        {
            await _app.AlterarSenhaAsync(request);

            return NoContent();
        });
    }

    [HttpGet("encomendas")]
    public async Task<IActionResult> Encomendas()
    {
        return await Executar(async () =>
            Ok(await _app.ListarEncomendasAsync()));
    }

    [HttpGet("avisos")]
    public async Task<IActionResult> Avisos()
    {
        return await Executar(async () => Ok(await _app.ListarAvisosAsync()));
    }

    [HttpGet("autorizacoes")]
    public async Task<IActionResult> Autorizacoes()
    {
        return await Executar(async () =>
            Ok(await _autorizacoes.ListarDoMoradorAsync()));
    }

    [HttpPost("autorizacoes")]
    public async Task<IActionResult> CriarAutorizacao(
        [FromBody] CriarAutorizacaoRequest request)
    {
        return await Executar(async () =>
        {
            var criada = await _autorizacoes.CriarComoMoradorAsync(request);

            return StatusCode(StatusCodes.Status201Created, criada);
        });
    }

    [HttpPost("autorizacoes/{id:int}/cancelar")]
    public async Task<IActionResult> CancelarAutorizacao(int id)
    {
        return await Executar(async () =>
        {
            var cancelada = await _autorizacoes.CancelarComoMoradorAsync(id);

            return cancelada is null
                ? NotFound(new { message = "Autorização não encontrada." })
                : Ok(cancelada);
        });
    }

    private async Task<IActionResult> Executar(Func<Task<IActionResult>> acao)
    {
        try
        {
            return await acao();
        }
        catch (UnauthorizedAccessException)
        {
            return Unauthorized(new
            {
                message = "Acesso do morador inválido. Entre novamente."
            });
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
