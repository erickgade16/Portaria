using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Solicitacoes;
using Portaria.Infrastructure.Services;

namespace Portaria.API.Controllers;

// Rotas abertas (sem login) do aplicativo do morador: cadastro novo,
// que a portaria precisa aprovar, e "esqueci minha senha".
[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class AcessoMoradorController : ControllerBase
{
    private readonly SolicitacaoCadastroService _service;

    public AcessoMoradorController(SolicitacaoCadastroService service)
    {
        _service = service;
    }

    // Confere se o condomínio do endereço informado existe.
    [HttpPost("buscar-condominio")]
    public async Task<IActionResult> BuscarCondominio(
        [FromBody] BuscarCondominioRequest request)
    {
        var condominio = await _service.BuscarCondominioAsync(request);

        return condominio is null
            ? NotFound(new
            {
                message = "Condomínio não encontrado. Confira o endereço, o número e a cidade."
            })
            : Ok(condominio);
    }

    [HttpPost("solicitar-cadastro")]
    public async Task<IActionResult> SolicitarCadastro(
        [FromBody] CriarSolicitacaoRequest request)
    {
        return await Executar(async () =>
        {
            await _service.CriarAsync(request);

            return Ok(new
            {
                message = "Solicitação enviada. A portaria vai analisar o seu cadastro."
            });
        });
    }

    [HttpPost("redefinir-senha")]
    public async Task<IActionResult> RedefinirSenha(
        [FromBody] RedefinirSenhaMoradorRequest request)
    {
        return await Executar(async () =>
        {
            await _service.RedefinirSenhaAsync(request);

            return Ok(new { message = "Senha redefinida com sucesso." });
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
