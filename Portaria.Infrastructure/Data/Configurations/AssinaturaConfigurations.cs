using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class AssinaturaCondominioConfiguration
    : IEntityTypeConfiguration<AssinaturaCondominio>
{
    public void Configure(EntityTypeBuilder<AssinaturaCondominio> builder)
    {
        builder.ToTable("AssinaturasCondominio");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Plano).IsRequired().HasMaxLength(60);

        builder.Property(x => x.ValorMensal).HasPrecision(10, 2);

        builder.Property(x => x.DiaVencimento).IsRequired();

        builder.Property(x => x.DataInicio).HasColumnType("date");

        builder.Property(x => x.Observacao).HasMaxLength(300);

        builder.HasOne(x => x.Condominio)
            .WithMany()
            .HasForeignKey(x => x.CondominioId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => x.CondominioId).IsUnique();
    }
}

public class PagamentoAssinaturaConfiguration
    : IEntityTypeConfiguration<PagamentoAssinatura>
{
    public void Configure(EntityTypeBuilder<PagamentoAssinatura> builder)
    {
        builder.ToTable("PagamentosAssinatura");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Competencia).HasColumnType("date");

        builder.Property(x => x.DataPagamento).HasColumnType("date");

        builder.Property(x => x.Valor).HasPrecision(10, 2);

        builder.Property(x => x.Forma).HasMaxLength(30);

        builder.Property(x => x.Observacao).HasMaxLength(300);

        builder.HasOne(x => x.Condominio)
            .WithMany()
            .HasForeignKey(x => x.CondominioId)
            .OnDelete(DeleteBehavior.Restrict);

        // Um pagamento por mês de cada condomínio.
        builder.HasIndex(x => new { x.CondominioId, x.Competencia })
            .IsUnique();
    }
}
