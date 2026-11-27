using System.Runtime.CompilerServices;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data;

// Grava um AuditoriaLog para tudo que for criado, alterado ou excluído
// pelo Entity Framework, em qualquer tela. Registrado uma vez no
// AddDbContext; não precisa mexer nos serviços.
public class AuditoriaInterceptor : SaveChangesInterceptor
{
    // Campos cujo valor nunca vai para o histórico.
    private static readonly string[] CamposOcultos =
        { "Senha", "Hash", "Token", "CodigoRetirada" };

    private const int LimiteDetalhes = 3900;

    private static readonly JsonSerializerOptions OpcoesJson = new()
    {
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    private readonly IHttpContextAccessor _http;
    private readonly ILogger<AuditoriaInterceptor> _logger;
    private readonly DbContextOptions<PortariaDbContext> _opcoesGravacao;

    // Mudanças de cada contexto, guardadas entre o "vai salvar" e o "salvou".
    private readonly ConditionalWeakTable<DbContext, List<Pendente>> _pendentes = new();

    public AuditoriaInterceptor(
        IHttpContextAccessor http,
        IConfiguration configuracao,
        ILogger<AuditoriaInterceptor> logger)
    {
        _http = http;
        _logger = logger;

        // O log é gravado por um contexto próprio (sem este interceptor):
        // assim não entra em laço e não mistura com a transação da tela.
        _opcoesGravacao = new DbContextOptionsBuilder<PortariaDbContext>()
            .UseSqlServer(configuracao.GetConnectionString("DefaultConnection"))
            .Options;
    }

    private sealed class Pendente
    {
        public string Acao { get; init; } = string.Empty;
        public string Entidade { get; init; } = string.Empty;
        public string? EntidadeId { get; set; }
        public string? Detalhes { get; init; }
        public int? CondominioId { get; set; }
        // Só nos "Criou": a chave só existe depois de salvar.
        public EntityEntry? Entrada { get; init; }
    }

    public override InterceptionResult<int> SavingChanges(
        DbContextEventData eventData,
        InterceptionResult<int> result)
    {
        Coletar(eventData.Context);
        return result;
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        Coletar(eventData.Context);
        return ValueTask.FromResult(result);
    }

    public override int SavedChanges(
        SaveChangesCompletedEventData eventData,
        int result)
    {
        var logs = Montar(eventData.Context);

        if (logs.Count > 0)
        {
            try
            {
                using var contexto = new PortariaDbContext(_opcoesGravacao);
                contexto.AuditoriaLogs.AddRange(logs);
                contexto.SaveChanges();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Não foi possível gravar a auditoria.");
            }
        }

        return result;
    }

    public override async ValueTask<int> SavedChangesAsync(
        SaveChangesCompletedEventData eventData,
        int result,
        CancellationToken cancellationToken = default)
    {
        var logs = Montar(eventData.Context);

        if (logs.Count > 0)
        {
            try
            {
                await using var contexto = new PortariaDbContext(_opcoesGravacao);
                contexto.AuditoriaLogs.AddRange(logs);

                // Sem o token do pedido: a mudança já foi salva, o log também.
                await contexto.SaveChangesAsync(CancellationToken.None);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Não foi possível gravar a auditoria.");
            }
        }

        return result;
    }

    public override void SaveChangesFailed(DbContextErrorEventData eventData)
    {
        Descartar(eventData.Context);
    }

    public override Task SaveChangesFailedAsync(
        DbContextErrorEventData eventData,
        CancellationToken cancellationToken = default)
    {
        Descartar(eventData.Context);
        return Task.CompletedTask;
    }

    private void Descartar(DbContext? contexto)
    {
        if (contexto is not null)
            _pendentes.Remove(contexto);
    }

    private void Coletar(DbContext? contexto)
    {
        if (contexto is null)
            return;

        var lista = new List<Pendente>();

        foreach (var entrada in contexto.ChangeTracker.Entries())
        {
            if (entrada.Entity is AuditoriaLog or DispositivoPush)
                continue;

            var acao = entrada.State switch
            {
                EntityState.Added => "Criou",
                EntityState.Modified => "Alterou",
                EntityState.Deleted => "Excluiu",
                _ => null
            };

            if (acao is null)
                continue;

            var detalhes = MontarDetalhes(entrada);

            // Marcada como alterada, mas nenhum valor mudou de fato.
            if (entrada.State == EntityState.Modified && detalhes is null)
                continue;

            var entidade = entrada.Metadata.ClrType.Name;

            lista.Add(new Pendente
            {
                Acao = acao,
                Entidade = entidade,
                EntidadeId = entrada.State == EntityState.Added
                    ? null
                    : Chave(entrada),
                Detalhes = detalhes,
                CondominioId = LerCondominio(entrada),
                Entrada = entrada.State == EntityState.Added ? entrada : null
            });
        }

        _pendentes.Remove(contexto);

        if (lista.Count > 0)
            _pendentes.Add(contexto, lista);
    }

    private List<AuditoriaLog> Montar(DbContext? contexto)
    {
        var logs = new List<AuditoriaLog>();

        if (contexto is null || !_pendentes.TryGetValue(contexto, out var lista))
            return logs;

        _pendentes.Remove(contexto);

        var (usuarioId, nome, perfil, condominioDoUsuario) = Autor();
        var ip = ObterIp();
        var agora = DateTime.UtcNow;

        foreach (var item in lista)
        {
            if (item.Entrada is not null)
            {
                item.EntidadeId = Chave(item.Entrada);
            }

            // Para o próprio condomínio, o "condomínio" do registro é ele.
            if (item.Entidade == nameof(Condominio) &&
                int.TryParse(item.EntidadeId, out var idCondominio))
            {
                item.CondominioId = idCondominio;
            }

            logs.Add(new AuditoriaLog
            {
                DataHora = agora,
                UsuarioId = usuarioId,
                UsuarioNome = nome,
                Perfil = perfil,
                CondominioId = item.CondominioId ?? condominioDoUsuario,
                Acao = item.Acao,
                Entidade = item.Entidade,
                EntidadeId = item.EntidadeId,
                Detalhes = item.Detalhes,
                Ip = ip
            });
        }

        return logs;
    }

    private (int? Id, string Nome, string? Perfil, int? CondominioId) Autor()
    {
        var http = _http.HttpContext;

        // Sem pedido web: rotina automática (aviso de encomenda parada, seed).
        if (http is null)
            return (null, "Sistema", null, null);

        var usuario = http.User;

        if (usuario.Identity?.IsAuthenticated != true)
            return (null, "Visitante (sem login)", null, null);

        int? id = int.TryParse(usuario.FindFirst("userId")?.Value, out var i)
            ? i
            : null;

        int? condominio = int.TryParse(
            usuario.FindFirst("condominioId")?.Value,
            out var c)
            ? c
            : null;

        return (
            id,
            usuario.FindFirst(ClaimTypes.Name)?.Value ?? "Desconhecido",
            usuario.FindFirst(ClaimTypes.Role)?.Value,
            condominio);
    }

    private string? ObterIp()
    {
        return _http.HttpContext?.Connection.RemoteIpAddress?.ToString();
    }

    private static string? Chave(EntityEntry entrada)
    {
        var chave = entrada.Metadata.FindPrimaryKey();

        if (chave is null)
            return null;

        return string.Join(
            ",",
            chave.Properties.Select(p =>
                entrada.Property(p.Name).CurrentValue?.ToString()));
    }

    private static int? LerCondominio(EntityEntry entrada)
    {
        if (entrada.Metadata.FindProperty("CondominioId") is null)
            return null;

        return entrada.Property("CondominioId").CurrentValue is int valor
            ? valor
            : null;
    }

    private static bool Oculto(string campo)
    {
        return CamposOcultos.Any(x =>
            campo.Contains(x, StringComparison.OrdinalIgnoreCase));
    }

    private static string? Formatar(object? valor)
    {
        return valor switch
        {
            null => null,
            DateTime data => data.ToString("yyyy-MM-dd HH:mm:ss"),
            Enum e => e.ToString(),
            _ => Convert.ToString(valor, System.Globalization.CultureInfo.InvariantCulture)
        };
    }

    private static string? MontarDetalhes(EntityEntry entrada)
    {
        var dados = new Dictionary<string, object?>();

        foreach (var propriedade in entrada.Properties)
        {
            var campo = propriedade.Metadata.Name;

            if (propriedade.Metadata.IsPrimaryKey())
                continue;

            var oculto = Oculto(campo);

            switch (entrada.State)
            {
                case EntityState.Added:
                    if (propriedade.CurrentValue is null) continue;

                    dados[campo] = oculto
                        ? "(oculto)"
                        : Formatar(propriedade.CurrentValue);
                    break;

                case EntityState.Deleted:
                    if (propriedade.OriginalValue is null) continue;

                    dados[campo] = oculto
                        ? "(oculto)"
                        : Formatar(propriedade.OriginalValue);
                    break;

                case EntityState.Modified:
                    if (!propriedade.IsModified) continue;

                    if (Equals(propriedade.OriginalValue, propriedade.CurrentValue))
                        continue;

                    dados[campo] = new
                    {
                        de = oculto ? "(oculto)" : Formatar(propriedade.OriginalValue),
                        para = oculto ? "(oculto)" : Formatar(propriedade.CurrentValue)
                    };
                    break;
            }
        }

        if (dados.Count == 0)
            return null;

        var json = JsonSerializer.Serialize(dados, OpcoesJson);

        return json.Length > LimiteDetalhes ? json[..LimiteDetalhes] : json;
    }
}
