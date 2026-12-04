using Microsoft.EntityFrameworkCore;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data;

public class PortariaDbContext : DbContext
{
    public PortariaDbContext(
        DbContextOptions<PortariaDbContext> options)
        : base(options)
    {
    }

    public DbSet<Condominio> Condominios => Set<Condominio>();

    public DbSet<Usuario> Usuarios => Set<Usuario>();

    public DbSet<Apartamento> Apartamentos => Set<Apartamento>();

    public DbSet<Encomenda> Encomendas => Set<Encomenda>();

    public DbSet<Notificacao> Notificacoes => Set<Notificacao>();

    public DbSet<AvisoMorador> AvisosMoradores => Set<AvisoMorador>();

    public DbSet<DispositivoPush> DispositivosPush => Set<DispositivoPush>();

    public DbSet<AuditoriaLog> AuditoriaLogs => Set<AuditoriaLog>();

    public DbSet<ConfiguracaoCondominio> ConfiguracoesCondominio =>
        Set<ConfiguracaoCondominio>();

    public DbSet<AutorizacaoEntrada> AutorizacoesEntrada =>
        Set<AutorizacaoEntrada>();

    public DbSet<SolicitacaoCadastro> SolicitacoesCadastro =>
        Set<SolicitacaoCadastro>();

    public DbSet<AssinaturaCondominio> AssinaturasCondominio =>
        Set<AssinaturaCondominio>();

    public DbSet<PagamentoAssinatura> PagamentosAssinatura =>
        Set<PagamentoAssinatura>();

    public DbSet<EspacoComum> Espacos => Set<EspacoComum>();

    public DbSet<ReservaEspaco> Reservas => Set<ReservaEspaco>();

    public DbSet<Ocorrencia> Ocorrencias => Set<Ocorrencia>();

    public DbSet<Enquete> Enquetes => Set<Enquete>();

    public DbSet<EnqueteOpcao> EnqueteOpcoes => Set<EnqueteOpcao>();

    public DbSet<EnqueteVoto> EnqueteVotos => Set<EnqueteVoto>();

    public DbSet<Anuncio> Anuncios => Set<Anuncio>();

    public DbSet<AnuncioFoto> AnuncioFotos => Set<AnuncioFoto>();

    public DbSet<Comunicado> Comunicados => Set<Comunicado>();

    public DbSet<ComunicadoAnexo> ComunicadoAnexos => Set<ComunicadoAnexo>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(
            typeof(PortariaDbContext).Assembly);
    }
}