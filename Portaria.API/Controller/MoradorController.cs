using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portaria.Application.DTO.Autorizacoes;
using Portaria.Application.DTO.MoradorApp;
using Portaria.Application.DTO.Enquetes;
using Portaria.Application.DTO.Ocorrencias;
using Portaria.Application.DTO.Reservas;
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
    private readonly ReservaEspacoService _reservas;
    private readonly OcorrenciaService _ocorrencias;
    private readonly EnqueteService _enquetes;

    public MoradorController(
        MoradorAppService app,
        AutorizacaoEntradaService autorizacoes,
        ReservaEspacoService reservas,
        OcorrenciaService ocorrencias,
        EnqueteService enquetes)
    {
        _app = app;
        _autorizacoes = autorizacoes;
        _reservas = reservas;
        _ocorrencias = ocorrencias;
        _enquetes = enquetes;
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

    // E-mail de login. Pede a senha atual para confirmar que é o morador.
    [HttpPut("email")]
    public async Task<IActionResult> AlterarEmail(
        [FromBody] AlterarEmailMoradorRequest request)
    {
        return await Executar(async () =>
            Ok(await _app.AlterarEmailAsync(request)));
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

    // O aplicativo envia o token do aparelho para receber notificações.
    [HttpPut("push-token")]
    public async Task<IActionResult> RegistrarPush(
        [FromBody] RegistrarPushRequest request)
    {
        return await Executar(async () =>
        {
            await _app.RegistrarPushAsync(request.Token);

            return NoContent();
        });
    }

    // Chamado ao sair da conta para o aparelho parar de receber avisos.
    [HttpPost("push-token/remover")]
    public async Task<IActionResult> RemoverPush(
        [FromBody] RegistrarPushRequest request)
    {
        return await Executar(async () =>
        {
            await _app.RemoverPushAsync(request.Token);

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

    [HttpGet("espacos")]
    public async Task<IActionResult> Espacos()
    {
        return await Executar(async () =>
            Ok(await _reservas.ListarEspacosDoMoradorAsync()));
    }

    [HttpGet("espacos/{id:int}/disponibilidade")]
    public async Task<IActionResult> Disponibilidade(int id, [FromQuery] DateTime data)
    {
        return await Executar(async () =>
        {
            var d = await _reservas.DisponibilidadeAsync(id, data);

            return d is null
                ? NotFound(new { message = "Espaço não encontrado." })
                : Ok(d);
        });
    }

    [HttpGet("reservas")]
    public async Task<IActionResult> Reservas()
    {
        return await Executar(async () =>
            Ok(await _reservas.ListarDoMoradorAsync()));
    }

    [HttpPost("reservas")]
    public async Task<IActionResult> CriarReserva(
        [FromBody] CriarReservaRequest request)
    {
        return await Executar(async () =>
        {
            var criada = await _reservas.CriarComoMoradorAsync(request);

            return StatusCode(StatusCodes.Status201Created, criada);
        });
    }

    [HttpPost("reservas/{id:int}/cancelar")]
    public async Task<IActionResult> CancelarReserva(int id)
    {
        return await Executar(async () =>
        {
            var cancelada = await _reservas.CancelarComoMoradorAsync(id);

            return cancelada is null
                ? NotFound(new { message = "Reserva não encontrada." })
                : Ok(cancelada);
        });
    }

    [HttpGet("ocorrencias")]
    public async Task<IActionResult> Ocorrencias()
    {
        return await Executar(async () =>
            Ok(await _ocorrencias.ListarDoMoradorAsync()));
    }

    [HttpGet("ocorrencias/{id:int}/foto")]
    public async Task<IActionResult> FotoOcorrencia(int id)
    {
        return await Executar(async () =>
        {
            var foto = await _ocorrencias.ObterFotoDoMoradorAsync(id);

            return foto is null
                ? NotFound(new { message = "Foto não encontrada." })
                : Ok(foto);
        });
    }

    [HttpPost("ocorrencias")]
    public async Task<IActionResult> CriarOcorrencia(
        [FromBody] CriarOcorrenciaRequest request)
    {
        return await Executar(async () =>
        {
            var criada = await _ocorrencias.CriarComoMoradorAsync(request);

            return StatusCode(StatusCodes.Status201Created, criada);
        });
    }

    [HttpGet("enquetes")]
    public async Task<IActionResult> Enquetes()
    {
        return await Executar(async () =>
            Ok(await _enquetes.ListarDoMoradorAsync()));
    }

    [HttpPost("enquetes/{id:int}/votar")]
    public async Task<IActionResult> Votar(int id, [FromBody] VotarRequest request)
    {
        return await Executar(async () =>
        {
            var enquete = await _enquetes.VotarAsync(id, request.OpcaoId);

            return enquete is null
                ? NotFound(new { message = "Enquete não encontrada." })
                : Ok(enquete);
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
