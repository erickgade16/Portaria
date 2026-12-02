using System.Net.Mail;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Portaria.Application.DTOs.Avaliacoes;
using Portaria.Domain.Entities;
using Portaria.Infrastructure.Data;

namespace Portaria.Infrastructure.Services;

// Cria uma conta de avaliação: um condomínio de demonstração, com dados de
// exemplo, que só pode ser usado por 48 horas (depois disso o login é
// bloqueado, mas os dados ficam guardados).
public class AvaliacaoService
{
    public const int HorasDeAvaliacao = 48;

    // Sem 0/O, 1/l/I: a senha vai ser digitada à mão.
    private const string LetrasDaSenha =
        "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

    private static readonly string[] Transportadoras =
        { "Correios", "Mercado Livre", "Amazon", "Shopee", "Jadlog", "Magalu" };

    private readonly PortariaDbContext _context;
    private readonly PasswordHasher<Usuario> _hasher = new();

    public AvaliacaoService(PortariaDbContext context)
    {
        _context = context;
    }

    public async Task<AvaliacaoResponse> CriarAsync(
        CriarAvaliacaoRequest request)
    {
        var nome = request.Nome?.Trim() ?? string.Empty;
        var email = request.Email?.Trim() ?? string.Empty;

        if (nome.Length < 3)
        {
            throw new ArgumentException("Informe o nome de quem vai testar.");
        }

        if (!EmailValido(email))
        {
            throw new ArgumentException("Informe um e-mail válido.");
        }

        if (await _context.Usuarios.AnyAsync(x => x.Email == email))
        {
            throw new InvalidOperationException(
                "Já existe um usuário com este e-mail.");
        }

        var agora = DateTime.UtcNow;
        var expiraEm = agora.AddHours(HorasDeAvaliacao);
        var senha = GerarSenha();

        await using var transacao =
            await _context.Database.BeginTransactionAsync();

        var condominio = new Condominio
        {
            Nome = $"Avaliação - {nome}",
            Endereco = "Rua de Demonstração",
            Numero = "100",
            Cidade = "São Paulo",
            Estado = "SP",
            Tipo = TipoCondominio.Residencial,
            Ativo = true,
            AvaliacaoExpiraEm = expiraEm,
            DataCadastro = agora
        };

        _context.Condominios.Add(condominio);
        await _context.SaveChangesAsync();

        // O morador de demonstração entra no aplicativo com este e-mail.
        var emailMorador = $"morador.{condominio.Id}@avaliacao.gadeport.app";

        var administrador = NovoUsuario(
            condominio.Id, null, nome, email,
            PerfilUsuario.Administrador, senha);

        _context.Usuarios.Add(administrador);

        var apartamentos = new List<Apartamento>();

        foreach (var numero in new[] { "101", "102", "103", "201", "202", "203" })
        {
            apartamentos.Add(new Apartamento
            {
                CondominioId = condominio.Id,
                Bloco = "A",
                Numero = numero,
                Tipo = TipoUnidade.Apartamento,
                Andar = numero[..1],
                Ativo = true
            });
        }

        _context.Apartamentos.AddRange(apartamentos);
        await _context.SaveChangesAsync();

        // Moradores: o primeiro tem acesso ao aplicativo; os outros só
        // aparecem na lista (a senha deles é um valor que ninguém conhece).
        var nomesMoradores = new (string Nome, int Apto, bool App)[]
        {
            ("Morador Demonstração", 0, true),
            ("Marcos Souza", 0, false),
            ("Carlos Lima", 1, false),
            ("Beatriz Alves", 2, false),
            ("Diego Rocha", 3, false),
            ("Fernanda Costa", 4, false),
            ("Gustavo Reis", 5, false)
        };

        var moradores = nomesMoradores
            .Select(x => (
                Apto: apartamentos[x.Apto],
                Usuario: NovoUsuario(
                    condominio.Id,
                    apartamentos[x.Apto].Id,
                    x.Nome,
                    x.App ? emailMorador : null,
                    PerfilUsuario.Morador,
                    x.App ? senha : Guid.NewGuid().ToString("N"))))
            .ToList();

        _context.Usuarios.AddRange(moradores.Select(x => x.Usuario));
        await _context.SaveChangesAsync();

        var ano = agora.Year;
        var sequencial = 0;

        // (morador, horas desde que chegou, já retirada?)
        var modelos = new (int Morador, int Horas, bool Retirada)[]
        {
            (0, 2, false),
            (2, 5, false),
            (3, 30, false),
            (4, 52, false),
            (5, 20, true),
            (6, 70, true)
        };

        foreach (var modelo in modelos)
        {
            var morador = moradores[modelo.Morador];
            var recebida = agora.AddHours(-modelo.Horas);
            sequencial++;

            _context.Encomendas.Add(new Encomenda
            {
                CondominioId = condominio.Id,
                Ano = ano,
                Sequencial = sequencial,
                ApartamentoId = morador.Apto.Id,
                MoradorId = morador.Usuario.Id,
                RecebidaPorId = administrador.Id,
                RetiradaPorId = modelo.Retirada ? administrador.Id : null,
                Transportadora = Transportadoras[(sequencial - 1) % Transportadoras.Length],
                CodigoRastreio = $"BR{RandomNumberGenerator.GetInt32(100000000, 999999999)}",
                CodigoRetirada = RandomNumberGenerator.GetInt32(1000, 10000).ToString(),
                Status = modelo.Retirada
                    ? StatusEncomenda.Retirada
                    : StatusEncomenda.AguardandoRetirada,
                DataRecebimento = recebida,
                DataRetirada = modelo.Retirada ? recebida.AddHours(3) : null,
                // Evita o aviso automático de "encomenda parada" na demonstração.
                AlertaParadaEm = modelo.Horas >= 24 ? agora : null
            });
        }

        await _context.SaveChangesAsync();
        await transacao.CommitAsync();

        return new AvaliacaoResponse
        {
            CondominioId = condominio.Id,
            NomeCondominio = condominio.Nome,
            ExpiraEm = expiraEm,
            Email = email,
            EmailMorador = emailMorador,
            Senha = senha
        };
    }

    private Usuario NovoUsuario(
        int condominioId,
        int? apartamentoId,
        string nome,
        string? email,
        PerfilUsuario perfil,
        string senha)
    {
        var usuario = new Usuario
        {
            CondominioId = condominioId,
            ApartamentoId = apartamentoId,
            Nome = nome,
            Email = email,
            Perfil = perfil,
            Ativo = true,
            DataCadastro = DateTime.UtcNow
        };

        usuario.SenhaHash = _hasher.HashPassword(usuario, senha);

        return usuario;
    }

    private static string GerarSenha()
    {
        return new string(
            Enumerable.Range(0, 8)
                .Select(_ => LetrasDaSenha[
                    RandomNumberGenerator.GetInt32(LetrasDaSenha.Length)])
                .ToArray());
    }

    private static bool EmailValido(string email)
    {
        return MailAddress.TryCreate(email, out var endereco) &&
               endereco.Address == email;
    }
}
