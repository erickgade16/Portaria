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

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(
            typeof(PortariaDbContext).Assembly);
    }
}