using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Classificados;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

// Painel: a equipe modera os anúncios dos moradores.
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,Administrador,Porteiro")]
public class ClassificadosController : ControllerBase
{
    private readonly AnuncioService _service;

    public ClassificadosController(AnuncioService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Listar() =>
        Ok(await _service.ListarAsync());

    [HttpPost]
    public Task<IActionResult> Criar(
        [FromBody] CriarAnuncioPelaEquipeRequest request) =>
        Executar(async () =>
            StatusCode(
                StatusCodes.Status201Created,
                await _service.CriarPelaEquipeAsync(request)));

    [HttpGet("fotos/{fotoId:int}")]
    public async Task<IActionResult> Foto(int fotoId)
    {
        var foto = await _service.ObterFotoAsync(fotoId);

        return foto is null
            ? NotFound(new { message = "Foto não encontrada." })
            : Ok(foto);
    }

    [HttpPost("{id:int}/remover")]
    public Task<IActionResult> Remover(
        int id,
        [FromBody] MotivoAnuncioRequest request) =>
        Executar(async () =>
            Resposta(await _service.RemoverPelaEquipeAsync(id, request?.Motivo)));

    private IActionResult Resposta(object? item) =>
        item is null
            ? NotFound(new { message = "Anúncio não encontrado." })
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
