using Microsoft.AspNetCore.Identity;
using Portaria.Application.DTO.Usuarios;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;
using System.Text.RegularExpressions;

namespace Portaria.Infrastructure.Services;

public class UsuarioService
{
    private readonly IUsuarioRepository _repository;
    private readonly IApartamentoRepository _apartamentos;
    private readonly IUsuarioLogado _usuarioLogado;
    private readonly PasswordHasher<Usuario> _passwordHasher;

    public UsuarioService(
        IUsuarioRepository repository,
        IApartamentoRepository apartamentos,
        IUsuarioLogado usuarioLogado)
    {
        _repository = repository;
        _apartamentos = apartamentos;
        _usuarioLogado = usuarioLogado;
        _passwordHasher = new PasswordHasher<Usuario>();
    }

    private bool EhSuperAdmin =>
        _usuarioLogado.Perfil == nameof(PerfilUsuario.SuperAdmin);

    // SuperAdmin cadastra qualquer perfil; Administrador cadastra
    // porteiros e moradores; Porteiro cadastra só moradores.
    private bool PodeGerenciar(PerfilUsuario alvo) =>
        _usuarioLogado.Perfil switch
        {
            nameof(PerfilUsuario.SuperAdmin) =>
                alvo != PerfilUsuario.UsuarioSemPerfil,

            nameof(PerfilUsuario.Administrador) =>
                alvo is PerfilUsuario.Porteiro
                    or PerfilUsuario.Morador,

            nameof(PerfilUsuario.Porteiro) =>
                alvo == PerfilUsuario.Morador,

            _ => false
        };

    // Só enxerga usuários do próprio condomínio e dos perfis
    // que pode gerenciar. O SuperAdmin enxerga todos.
    private bool PodeVer(Usuario usuario) =>
        EhSuperAdmin ||
        (usuario.CondominioId == _usuarioLogado.CondominioId &&
         PodeGerenciar(usuario.Perfil));

    public async Task<List<UsuarioResponse>> ListarAsync(
        int? condominioId,
        PerfilUsuario? perfil,
        bool? ativo,
        int? apartamentoId = null)
    {
        if (!EhSuperAdmin)
        {
            condominioId = _usuarioLogado.CondominioId;
        }

        var usuarios = await _repository.ListarAsync(
            condominioId,
            perfil,
            ativo);

        if (apartamentoId.HasValue)
        {
            usuarios = usuarios
                .Where(x => x.ApartamentoId == apartamentoId.Value)
                .ToList();
        }

        return usuarios
            .Where(PodeVer)
            .Select(Mapear)
            .ToList();
    }

    public async Task<UsuarioResponse?> ObterPorIdAsync(int id)
    {
        var usuario = await _repository.ObterPorIdAsync(id);

        return usuario == null || !PodeVer(usuario)
            ? null
            : Mapear(usuario);
    }

    public async Task<UsuarioResponse> CriarAsync(
        CriarUsuarioRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Nome))
        {
            throw new ArgumentException(
                "O nome é obrigatório.");
        }

        ValidarPerfil(request.Perfil);

        if (!PodeGerenciar(request.Perfil))
        {
            throw new UnauthorizedAccessException(
                "Você não tem permissão para cadastrar este perfil.");
        }

        var condominioId = EhSuperAdmin
            ? request.CondominioId
            : _usuarioLogado.CondominioId;

        var apartamentoId = await ValidarVinculoAsync(
            request.Perfil,
            condominioId,
            request.ApartamentoId,
            request.Bloco,
            request.NumeroApartamento,
            request.TipoUnidade,
            request.Andar,
            request.Lote,
            request.Ocupante,
            request.NomeLoja);

        if (!string.IsNullOrWhiteSpace(request.Email))
        {
            var emailExistente =
                await _repository.ObterPorEmailAsync(
                    request.Email.Trim());

            if (emailExistente != null)
            {
                throw new InvalidOperationException(
                    "Já existe um usuário com este e-mail.");
            }
        }

        if (request.Perfil != PerfilUsuario.Morador &&
            string.IsNullOrWhiteSpace(request.Senha))
        {
            throw new ArgumentException(
                "A senha é obrigatória.");
        }

        var whatsApp = NormalizarWhatsApp(request.WhatsApp);

        if (request.Perfil == PerfilUsuario.Morador)
        {
            ValidarWhatsAppMorador(whatsApp);

            if (!string.IsNullOrEmpty(request.Senha))
            {
                ValidarAcessoMorador(request.Email, request.Senha);
            }
        }

        await ValidarWhatsAppUnicoAsync(whatsApp, null, apartamentoId);

        var usuario = new Usuario
        {
            CondominioId = condominioId,
            ApartamentoId = apartamentoId,

            Nome = request.Nome.Trim(),
            Email = request.Email?.Trim(),
            WhatsApp = whatsApp,

            Perfil = request.Perfil,
            Ativo = true,
            DataCadastro = DateTime.UtcNow,

            // Senha definida pela portaria: o morador troca no 1º acesso.
            DeveTrocarSenha = request.Perfil == PerfilUsuario.Morador &&
                !string.IsNullOrEmpty(request.Senha)
        };

        // Morador só acessa o aplicativo se tiver e-mail e senha.
        // Sem senha, o hash é de um valor aleatório e ninguém consegue logar.
        var senha = request.Perfil == PerfilUsuario.Morador
            ? (string.IsNullOrEmpty(request.Senha)
                ? Guid.NewGuid().ToString("N")
                : request.Senha)
            : request.Senha;

        usuario.SenhaHash = _passwordHasher.HashPassword(
            usuario,
            senha
        );

        await _repository.AdicionarAsync(usuario);

        var criado = await _repository.ObterPorIdAsync(usuario.Id);

        if (criado == null)
        {
            throw new InvalidOperationException(
                "Não foi possível consultar o usuário criado.");
        }

        return Mapear(criado);
    }

    public async Task AtualizarAsync(
       int id,
       AtualizarUsuarioRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Nome))
        {
            throw new ArgumentException(
                "O nome é obrigatório.");
        }

        ValidarPerfil(request.Perfil);

        var usuario = await _repository.ObterPorIdAsync(id);

        if (usuario == null || !PodeVer(usuario))
        {
            throw new KeyNotFoundException(
                "Usuário não encontrado.");
        }

        if (!PodeGerenciar(request.Perfil))
        {
            throw new UnauthorizedAccessException(
                "Você não tem permissão para atribuir este perfil.");
        }

        var condominioId = EhSuperAdmin
            ? request.CondominioId
            : _usuarioLogado.CondominioId;

        var apartamentoId = await ValidarVinculoAsync(
            request.Perfil,
            condominioId,
            request.ApartamentoId,
            request.Bloco,
            request.NumeroApartamento,
            request.TipoUnidade,
            request.Andar,
            request.Lote,
            request.Ocupante,
            request.NomeLoja);

        if (!string.IsNullOrWhiteSpace(request.Email))
        {
            var emailExistente =
                await _repository.ObterPorEmailAsync(
                    request.Email.Trim());

            if (emailExistente != null &&
                emailExistente.Id != id)
            {
                throw new InvalidOperationException(
                    "Já existe outro usuário com este e-mail.");
            }
        }

        var whatsApp = NormalizarWhatsApp(request.WhatsApp);

        if (request.Perfil == PerfilUsuario.Morador)
        {
            ValidarWhatsAppMorador(whatsApp);
        }

        await ValidarWhatsAppUnicoAsync(whatsApp, id, apartamentoId);

        usuario.Nome = request.Nome.Trim();
        usuario.Email = request.Email?.Trim();
        usuario.WhatsApp = whatsApp;
        usuario.CondominioId = condominioId;
        usuario.ApartamentoId = apartamentoId;
        usuario.Perfil = request.Perfil;

        // Morador: define ou troca a senha do aplicativo (vazio mantém).
        if (request.Perfil == PerfilUsuario.Morador &&
            !string.IsNullOrEmpty(request.Senha))
        {
            ValidarAcessoMorador(usuario.Email, request.Senha);

            usuario.SenhaHash = _passwordHasher.HashPassword(
                usuario,
                request.Senha);

            // A portaria definiu uma senha nova: o morador troca no próximo acesso.
            usuario.DeveTrocarSenha = true;
        }

        var atualizado =
            await _repository.AtualizarAsync(usuario);

        if (!atualizado)
        {
            throw new KeyNotFoundException(
                "Usuário não encontrado.");
        }
    }

    public async Task AlterarStatusAsync(int id)
    {
        var usuario = await _repository.ObterPorIdAsync(id);

        if (usuario == null || !PodeVer(usuario))
        {
            throw new KeyNotFoundException(
                "Usuário não encontrado.");
        }

        if (usuario.Id == _usuarioLogado.UsuarioId)
        {
            throw new InvalidOperationException(
                "Você não pode desativar o próprio usuário.");
        }

        var atualizado =
            await _repository.AlterarStatusAsync(id);

        if (!atualizado)
        {
            throw new KeyNotFoundException(
                "Usuário não encontrado.");
        }
    }

    // Confere condomínio e apartamento conforme o perfil e devolve
    // o apartamento a gravar (só morador tem apartamento).
    private async Task<int?> ValidarVinculoAsync(
        PerfilUsuario perfil,
        int? condominioId,
        int? apartamentoId,
        string? bloco = null,
        string? numeroApartamento = null,
        TipoUnidade? tipoUnidade = null,
        string? andar = null,
        string? lote = null,
        string? ocupante = null,
        string? nomeLoja = null)
    {
        if (perfil == PerfilUsuario.SuperAdmin)
        {
            return null;
        }

        if (!condominioId.HasValue)
        {
            throw new ArgumentException(
                "O condomínio é obrigatório.");
        }

        if (perfil != PerfilUsuario.Morador)
        {
            return null;
        }

        if (!apartamentoId.HasValue)
        {
            var numero = numeroApartamento?.Trim();

            if (string.IsNullOrWhiteSpace(numero))
            {
                throw new ArgumentException(
                    "O apartamento é obrigatório para o morador.");
            }

            var blocoLimpo = string.IsNullOrWhiteSpace(bloco)
                ? null
                : bloco.Trim();

            var existentes = await _apartamentos.ListarAsync(blocoLimpo);

            var encontrado = existentes.FirstOrDefault(x =>
                x.CondominioId == condominioId.Value &&
                x.Numero == numero &&
                string.IsNullOrWhiteSpace(x.Bloco) ==
                    string.IsNullOrWhiteSpace(blocoLimpo));

            if (encontrado != null)
            {
                if (!encontrado.Ativo)
                {
                    throw new ArgumentException(
                        "Este apartamento está inativo. " +
                        "Ative-o na tela de Apartamentos.");
                }

                return encontrado.Id;
            }

            var novo = new Apartamento
            {
                CondominioId = condominioId.Value,
                Bloco = blocoLimpo,
                Numero = numero,
                Tipo = tipoUnidade ?? TipoUnidade.Apartamento,
                Andar = string.IsNullOrWhiteSpace(andar) ? null : andar.Trim(),
                Lote = string.IsNullOrWhiteSpace(lote) ? null : lote.Trim(),
                Ocupante = string.IsNullOrWhiteSpace(ocupante)
                    ? null
                    : ocupante.Trim(),
                NomeLoja = string.IsNullOrWhiteSpace(nomeLoja)
                    ? null
                    : nomeLoja.Trim(),
                Ativo = true
            };

            await _apartamentos.AdicionarAsync(novo);

            return novo.Id;
        }

        var apartamento =
            await _apartamentos.ObterPorIdAsync(apartamentoId.Value);

        if (apartamento == null ||
            apartamento.CondominioId != condominioId.Value)
        {
            throw new ArgumentException(
                "Apartamento inválido para este condomínio.");
        }

        return apartamento.Id;
    }

    // O mesmo número pode ser de várias pessoas do MESMO apartamento
    // (família que divide o celular). Em apartamentos diferentes, ou
    // para quem não mora em apartamento (equipe), continua único.
    private async Task ValidarWhatsAppUnicoAsync(
        string? whatsApp,
        int? idAtual,
        int? apartamentoId)
    {
        if (whatsApp == null)
        {
            return;
        }

        var mesmoNumero =
            await _repository.ListarPorWhatsAppAsync(whatsApp);

        var conflito = mesmoNumero.Any(x =>
            x.Id != idAtual &&
            (apartamentoId == null ||
             x.ApartamentoId != apartamentoId));

        if (conflito)
        {
            throw new InvalidOperationException(
                "Este WhatsApp já pertence a um usuário de outro " +
                "apartamento ou da equipe.");
        }
    }

    // Guarda só os dígitos (DDD + número), sem o 55 do país.
    private static string? NormalizarWhatsApp(string? valor)
    {
        var digitos = Regex.Replace(valor ?? string.Empty, @"\D", "");

        if (digitos.Length is 12 or 13 && digitos.StartsWith("55"))
        {
            digitos = digitos[2..];
        }

        return digitos.Length == 0 ? null : digitos;
    }

    private static void ValidarWhatsAppMorador(string? whatsApp)
    {
        if (string.IsNullOrEmpty(whatsApp))
        {
            throw new ArgumentException(
                "O WhatsApp é obrigatório para o morador.");
        }

        if (whatsApp.Length is not (10 or 11))
        {
            throw new ArgumentException(
                "WhatsApp inválido. Use DDD + número.");
        }
    }

    // Para o morador entrar no aplicativo: e-mail válido e senha de 6+.
    private static void ValidarAcessoMorador(string? email, string senha)
    {
        if (string.IsNullOrWhiteSpace(email) ||
            !Regex.IsMatch(email.Trim(), @"^[^\s@]+@[^\s@]+\.[^\s@]+$"))
        {
            throw new ArgumentException(
                "Informe um e-mail válido para o morador acessar o aplicativo.");
        }

        if (senha.Length < 6)
        {
            throw new ArgumentException(
                "A senha deve ter pelo menos 6 caracteres.");
        }
    }

    private static void ValidarPerfil(
        PerfilUsuario perfil)
    {
        if (!Enum.IsDefined(typeof(PerfilUsuario), perfil))
        {
            throw new ArgumentException(
                "Perfil de usuário inválido.");
        }
    }

    private static UsuarioResponse Mapear(
        Usuario usuario)
    {
        return new UsuarioResponse
        {
            Id = usuario.Id,

            CondominioId = usuario.CondominioId,
            NomeCondominio = usuario.Condominio?.Nome,
            ApartamentoId = usuario.ApartamentoId,

            Bloco = usuario.Apartamento?.Bloco,
            NumeroApartamento =
                usuario.Apartamento?.Numero,
            TipoUnidade = usuario.Apartamento?.Tipo,
            Andar = usuario.Apartamento?.Andar,
            Lote = usuario.Apartamento?.Lote,
            Ocupante = usuario.Apartamento?.Ocupante,
            NomeLoja = usuario.Apartamento?.NomeLoja,

            Nome = usuario.Nome,
            Email = usuario.Email,
            WhatsApp = usuario.WhatsApp,

            Ativo = usuario.Ativo,
            Perfil = usuario.Perfil,

            DataCadastro = usuario.DataCadastro
        };
    }
}