using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTO.MoradorApp;
using Portaria.Application.DTOs.Auth;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private const int TamanhoMinimoSenha = 6;

    private const string MensagemAvaliacaoEncerrada =
        "O período de avaliação de 48 horas terminou. Entre em contato para contratar o GadePort.";

    private static bool AvaliacaoEncerrada(Condominio? condominio) =>
        condominio?.AvaliacaoExpiraEm is { } fim && fim <= DateTime.UtcNow;

    private readonly PortariaDbContext _context;
    private readonly ITokenService _tokenService;
    private readonly IUsuarioLogado _usuarioLogado;
    private readonly PasswordHasher<Usuario> _passwordHasher;

    public AuthController(
        PortariaDbContext context,
        ITokenService tokenService,
        IUsuarioLogado usuarioLogado)
    {
        _context = context;
        _tokenService = tokenService;
        _usuarioLogado = usuarioLogado;
        _passwordHasher = new PasswordHasher<Usuario>();
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request)
    {
        var resultado = await LoginEquipeAsync(request);

        await RegistrarLoginAsync(request.Email, "Site", resultado);

        return resultado;
    }

    private async Task<IActionResult> LoginEquipeAsync(
        LoginRequest request)
    {
        var email = request.Email?.Trim();

        if (string.IsNullOrWhiteSpace(email))
        {
            return CredenciaisInvalidas();
        }

        var usuario = await _context.Usuarios
            .Include(x => x.Condominio)
            .FirstOrDefaultAsync(x => x.Email == email);

        // Morador não tem conta: só recebe aviso no WhatsApp.
        if (usuario is null ||
            usuario.Perfil == PerfilUsuario.Morador)
        {
            return CredenciaisInvalidas();
        }

        if (!usuario.Ativo)
        {
            return Unauthorized(new
            {
                message = "Usuário inativo."
            });
        }

        var passwordResult = _passwordHasher.VerifyHashedPassword(
            usuario,
            usuario.SenhaHash,
            request.Senha ?? string.Empty);

        if (passwordResult == PasswordVerificationResult.Failed)
        {
            return CredenciaisInvalidas();
        }

        if (AvaliacaoEncerrada(usuario.Condominio))
        {
            return Unauthorized(new { message = MensagemAvaliacaoEncerrada });
        }

        var token = _tokenService.GenerateToken(
            usuario.Id,
            usuario.CondominioId,
            usuario.Nome,
            usuario.Perfil.ToString(),
            validoAte: usuario.Condominio?.AvaliacaoExpiraEm);

        return Ok(new LoginResponse
        {
            Token = token,
            UsuarioId = usuario.Id,
            Nome = usuario.Nome,
            Perfil = usuario.Perfil.ToString(),
            CondominioId = usuario.CondominioId,
            NomeCondominio = usuario.Condominio?.Nome,
            ModulosDesativados =
                usuario.Condominio?.ListarModulosDesativados() ?? new List<string>()
        });
    }

    // Login do morador no aplicativo (e-mail e senha cadastrados no morador).
    // A equipe continua usando /login; cada rota só aceita o seu perfil.
    [HttpPost("login-morador")]
    public async Task<IActionResult> LoginMorador(
        [FromBody] LoginRequest request)
    {
        var resultado = await LoginMoradorAsync(request);

        await RegistrarLoginAsync(request.Email, "App do morador", resultado);

        return resultado;
    }

    private async Task<IActionResult> LoginMoradorAsync(
        LoginRequest request)
    {
        var email = request.Email?.Trim();

        if (string.IsNullOrWhiteSpace(email))
        {
            return CredenciaisInvalidas();
        }

        var usuario = await _context.Usuarios
            .Include(x => x.Condominio)
            .Include(x => x.Apartamento)
            .FirstOrDefaultAsync(x => x.Email == email);

        // Quem pediu cadastro e ainda não foi aprovado vê o motivo, em vez
        // de "e-mail ou senha inválidos".
        if (usuario is null)
        {
            var pedido = await _context.SolicitacoesCadastro
                .AsNoTracking()
                .Where(x => x.Email == email)
                .OrderByDescending(x => x.DataSolicitacao)
                .FirstOrDefaultAsync();

            if (pedido?.Status == StatusSolicitacao.Pendente)
            {
                return Unauthorized(new
                {
                    message = "Seu cadastro está aguardando a aprovação da portaria."
                });
            }

            if (pedido?.Status == StatusSolicitacao.Recusada)
            {
                return Unauthorized(new
                {
                    message = string.IsNullOrWhiteSpace(pedido.Motivo)
                        ? "Seu cadastro foi recusado pela portaria."
                        : $"Seu cadastro foi recusado pela portaria: {pedido.Motivo}"
                });
            }
        }

        if (usuario is null ||
            usuario.Perfil != PerfilUsuario.Morador ||
            usuario.ApartamentoId is null)
        {
            return CredenciaisInvalidas();
        }

        if (!usuario.Ativo)
        {
            return Unauthorized(new { message = "Usuário inativo." });
        }

        if (usuario.Condominio is { Ativo: false })
        {
            return Unauthorized(new { message = "O condomínio está inativo." });
        }

        PasswordVerificationResult senhaOk;

        try
        {
            senhaOk = _passwordHasher.VerifyHashedPassword(
                usuario,
                usuario.SenhaHash,
                request.Senha ?? string.Empty);
        }
        catch (FormatException)
        {
            // Morador cadastrado sem acesso ao aplicativo.
            return CredenciaisInvalidas();
        }

        if (senhaOk == PasswordVerificationResult.Failed)
        {
            return CredenciaisInvalidas();
        }

        if (AvaliacaoEncerrada(usuario.Condominio))
        {
            return Unauthorized(new { message = MensagemAvaliacaoEncerrada });
        }

        // No celular a pessoa fica logada por mais tempo (7 dias); numa
        // conta de avaliação, só até o fim do teste.
        var token = _tokenService.GenerateToken(
            usuario.Id,
            usuario.CondominioId,
            usuario.Nome,
            usuario.Perfil.ToString(),
            7 * 24 * 60,
            usuario.Condominio?.AvaliacaoExpiraEm);

        return Ok(new MoradorLoginResponse
        {
            Token = token,
            UsuarioId = usuario.Id,
            Nome = usuario.Nome,
            Perfil = usuario.Perfil.ToString(),
            CondominioId = usuario.CondominioId,
            NomeCondominio = usuario.Condominio?.Nome,
            ApartamentoId = usuario.ApartamentoId,
            Bloco = usuario.Apartamento?.Bloco,
            NumeroApartamento = usuario.Apartamento?.Numero,
            TipoUnidade = usuario.Apartamento?.Tipo,
            DeveTrocarSenha = usuario.DeveTrocarSenha,
            ModulosDesativados =
                usuario.Condominio?.ListarModulosDesativados() ?? new List<string>()
        });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var usuario = await _context.Usuarios
            .AsNoTracking()
            .Include(x => x.Condominio)
            .FirstOrDefaultAsync(x => x.Id == _usuarioLogado.UsuarioId);

        if (usuario is null)
        {
            return NotFound(new
            {
                message = "Usuário não encontrado."
            });
        }

        var condominio = usuario.Condominio;

        var configuracao = usuario.CondominioId is null
            ? null
            : await _context.ConfiguracoesCondominio
                .AsNoTracking()
                .FirstOrDefaultAsync(x =>
                    x.CondominioId == usuario.CondominioId);

        return Ok(new
        {
            id = usuario.Id,
            nome = usuario.Nome,
            email = usuario.Email,
            whatsApp = usuario.WhatsApp,
            perfil = usuario.Perfil.ToString(),
            ativo = usuario.Ativo,
            dataCadastro = usuario.DataCadastro,
            condominioId = usuario.CondominioId,
            nomeCondominio = condominio?.Nome,
            modulosDesativados =
                condominio?.ListarModulosDesativados() ?? new List<string>(),
            condominio = condominio is null
                ? null
                : new
                {
                    id = condominio.Id,
                    nome = condominio.Nome,
                    cnpj = condominio.Cnpj,
                    endereco = condominio.Endereco,
                    numero = condominio.Numero,
                    cidade = condominio.Cidade,
                    estado = condominio.Estado,
                    ativo = condominio.Ativo,
                    horarioAbertura = configuracao?.HorarioAbertura
                        ?? ConfiguracaoCondominio.HorarioAberturaPadrao,
                    horarioFechamento = configuracao?.HorarioFechamento
                        ?? ConfiguracaoCondominio.HorarioFechamentoPadrao
                }
        });
    }

    // Edita só os dados pessoais de quem está logado. Perfil e condomínio
    // não mudam por aqui.
    [HttpPut("me")]
    [Authorize]
    public async Task<IActionResult> AtualizarMeuPerfil(
        [FromBody] AtualizarPerfilRequest request)
    {
        var nome = request.Nome?.Trim();
        var email = request.Email?.Trim();

        if (string.IsNullOrWhiteSpace(nome))
        {
            return BadRequest(new { message = "O nome é obrigatório." });
        }

        if (nome.Length > 150)
        {
            return BadRequest(new
            {
                message = "O nome aceita no máximo 150 caracteres."
            });
        }

        if (string.IsNullOrWhiteSpace(email) ||
            email.Length > 150 ||
            !Regex.IsMatch(email, @"^[^\s@]+@[^\s@]+\.[^\s@]+$"))
        {
            return BadRequest(new
            {
                message = "Informe um e-mail válido."
            });
        }

        var digitos = Regex.Replace(request.WhatsApp ?? "", @"\D", "");

        if (digitos.Length is 12 or 13 && digitos.StartsWith("55"))
        {
            digitos = digitos[2..];
        }

        if (digitos.Length != 0 && digitos.Length is not (10 or 11))
        {
            return BadRequest(new
            {
                message = "WhatsApp inválido. Use DDD + número."
            });
        }

        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(x => x.Id == _usuarioLogado.UsuarioId);

        if (usuario is null)
        {
            return NotFound(new { message = "Usuário não encontrado." });
        }

        if (await _context.Usuarios.AnyAsync(x =>
                x.Id != usuario.Id && x.Email == email))
        {
            return Conflict(new
            {
                message = "Já existe um usuário com este e-mail."
            });
        }

        // Mesmo número só é aceito dentro do mesmo apartamento.
        if (digitos.Length != 0 &&
            await _context.Usuarios.AnyAsync(x =>
                x.Id != usuario.Id &&
                x.WhatsApp == digitos &&
                (usuario.ApartamentoId == null ||
                 x.ApartamentoId != usuario.ApartamentoId)))
        {
            return Conflict(new
            {
                message = "Este WhatsApp já pertence a outro usuário."
            });
        }

        usuario.Nome = nome;
        usuario.Email = email;
        usuario.WhatsApp = digitos.Length == 0 ? null : digitos;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            nome = usuario.Nome,
            email = usuario.Email,
            whatsApp = usuario.WhatsApp
        });
    }

    // Quanto a pessoa já trabalhou no sistema.
    [HttpGet("me/atividade")]
    [Authorize]
    public async Task<IActionResult> MinhaAtividade()
    {
        var id = _usuarioLogado.UsuarioId;
        var desde = DateTime.UtcNow.AddDays(-30);

        var registradas = _context.Encomendas
            .AsNoTracking()
            .Where(x => x.RecebidaPorId == id);

        var retiradas = _context.Encomendas
            .AsNoTracking()
            .Where(x => x.RetiradaPorId == id);

        var avisos = _context.AvisosMoradores
            .AsNoTracking()
            .Where(x => x.EnviadoPorId == id);

        var ultimaRegistro = await registradas
            .OrderByDescending(x => x.DataRecebimento)
            .Select(x => (DateTime?)x.DataRecebimento)
            .FirstOrDefaultAsync();

        var ultimaRetirada = await retiradas
            .OrderByDescending(x => x.DataRetirada)
            .Select(x => x.DataRetirada)
            .FirstOrDefaultAsync();

        var ultimoAviso = await avisos
            .OrderByDescending(x => x.DataEnvio)
            .Select(x => (DateTime?)x.DataEnvio)
            .FirstOrDefaultAsync();

        var ultima = new[] { ultimaRegistro, ultimaRetirada, ultimoAviso }
            .Max();

        return Ok(new
        {
            encomendasRegistradas = await registradas.CountAsync(),
            encomendasRegistradasUltimos30Dias = await registradas
                .CountAsync(x => x.DataRecebimento >= desde),
            retiradasRegistradas = await retiradas.CountAsync(),
            retiradasRegistradasUltimos30Dias = await retiradas
                .CountAsync(x => x.DataRetirada >= desde),
            avisosEnviados = await avisos.CountAsync(),
            avisosEnviadosUltimos30Dias = await avisos
                .CountAsync(x => x.DataEnvio >= desde),
            ultimaAtividade = ultima
        });
    }

    [HttpPut("senha")]
    [Authorize]
    public async Task<IActionResult> AlterarSenha(
        [FromBody] AlterarSenhaRequest request)
    {
        if ((request.NovaSenha ?? string.Empty).Length <
            TamanhoMinimoSenha)
        {
            return BadRequest(new
            {
                message =
                    $"A nova senha deve ter pelo menos {TamanhoMinimoSenha} caracteres."
            });
        }

        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(x => x.Id == _usuarioLogado.UsuarioId);

        if (usuario is null)
        {
            return NotFound(new
            {
                message = "Usuário não encontrado."
            });
        }

        var resultado = _passwordHasher.VerifyHashedPassword(
            usuario,
            usuario.SenhaHash,
            request.SenhaAtual ?? string.Empty);

        if (resultado == PasswordVerificationResult.Failed)
        {
            return BadRequest(new
            {
                message = "A senha atual está incorreta."
            });
        }

        usuario.SenhaHash = _passwordHasher.HashPassword(
            usuario,
            request.NovaSenha!);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Senha alterada com sucesso."
        });
    }

    // Solução provisória ("Esqueci minha senha" sem confirmação por
    // e-mail). Não protege contra quem souber o e-mail de outro
    // usuário: trocar por link/código enviado por e-mail antes de
    // colocar o sistema em produção.
    [HttpPost("redefinir-senha")]
    public async Task<IActionResult> RedefinirSenha(
        [FromBody] RedefinirSenhaRequest request)
    {
        var mensagemPadrao = new
        {
            message = "Não foi possível redefinir a senha."
        };

        var email = request.Email?.Trim();

        if (string.IsNullOrWhiteSpace(email) ||
            (request.NovaSenha ?? string.Empty).Length <
                TamanhoMinimoSenha)
        {
            return BadRequest(new
            {
                message =
                    $"Informe o e-mail e uma senha com pelo menos {TamanhoMinimoSenha} caracteres."
            });
        }

        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(x => x.Email == email);

        // Nunca por aqui para SuperAdmin (conta mais sensível) nem
        // para morador (que não tem conta).
        if (usuario is null ||
            !usuario.Ativo ||
            usuario.Perfil is PerfilUsuario.SuperAdmin
                or PerfilUsuario.Morador)
        {
            return BadRequest(mensagemPadrao);
        }

        usuario.SenhaHash = _passwordHasher.HashPassword(
            usuario,
            request.NovaSenha!);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Senha redefinida com sucesso."
        });
    }

    // Auditoria dos logins: quem entrou e as tentativas que falharam
    // (a senha digitada nunca é gravada).
    private async Task RegistrarLoginAsync(
        string? email,
        string origem,
        IActionResult resultado)
    {
        var log = new AuditoriaLog
        {
            DataHora = DateTime.UtcNow,
            Entidade = "Sessao",
            Ip = HttpContext.Connection.RemoteIpAddress?.ToString()
        };

        if (resultado is OkObjectResult { Value: LoginResponse equipe })
        {
            log.Acao = "Login";
            log.UsuarioId = equipe.UsuarioId;
            log.UsuarioNome = equipe.Nome;
            log.Perfil = equipe.Perfil;
            log.CondominioId = equipe.CondominioId;
            log.EntidadeId = equipe.UsuarioId.ToString();
            log.Detalhes = JsonSerializer.Serialize(new { origem });
        }
        else if (resultado is OkObjectResult { Value: MoradorLoginResponse morador })
        {
            log.Acao = "Login";
            log.UsuarioId = morador.UsuarioId;
            log.UsuarioNome = morador.Nome;
            log.Perfil = morador.Perfil;
            log.CondominioId = morador.CondominioId;
            log.EntidadeId = morador.UsuarioId.ToString();
            log.Detalhes = JsonSerializer.Serialize(new { origem });
        }
        else
        {
            var valor = (resultado as ObjectResult)?.Value;

            var motivo = valor?
                .GetType()
                .GetProperty("message")?
                .GetValue(valor) as string;

            log.Acao = "LoginFalhou";
            log.UsuarioNome = string.IsNullOrWhiteSpace(email)
                ? "Desconhecido"
                : email.Trim();
            log.Detalhes = JsonSerializer.Serialize(new { origem, motivo });
        }

        try
        {
            _context.AuditoriaLogs.Add(log);
            await _context.SaveChangesAsync();
        }
        catch
        {
            // A auditoria nunca pode impedir o login.
            _context.Entry(log).State = EntityState.Detached;
        }
    }

    private IActionResult CredenciaisInvalidas()
    {
        return Unauthorized(new
        {
            message = "E-mail ou senha inválidos."
        });
    }
}
