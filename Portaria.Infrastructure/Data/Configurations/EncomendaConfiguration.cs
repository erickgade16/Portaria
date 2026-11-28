using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class EncomendaConfiguration : IEntityTypeConfiguration<Encomenda>
{
    public void Configure(EntityTypeBuilder<Encomenda> builder)
    {
        builder.ToTable("Encomendas");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Transportadora)
            .HasMaxLength(100);

        builder.Property(x => x.CodigoRastreio)
            .HasMaxLength(100);

        builder.Property(x => x.Observacao)
            .HasMaxLength(500);

        builder.Property(x => x.CodigoRetirada)
            .HasMaxLength(4);

        builder.Property(x => x.Ano)
            .IsRequired()
            .HasDefaultValue(0);

        builder.Property(x => x.Sequencial)
            .IsRequired()
            .HasDefaultValue(0);

        builder.Property(x => x.Status)
            .IsRequired();

        builder.Property(x => x.DataRecebimento)
            .IsRequired();

        builder.Property(x => x.CriadoEm)
            .IsRequired();

        builder.HasOne(x => x.Condominio)
            .WithMany(x => x.Encomendas)
            .HasForeignKey(x => x.CondominioId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Apartamento)
            .WithMany(x => x.Encomendas)
            .HasForeignKey(x => x.ApartamentoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Morador)
            .WithMany(x => x.Encomendas)
            .HasForeignKey(x => x.MoradorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.RecebidaPor)
            .WithMany(x => x.EncomendasRecebidas)
            .HasForeignKey(x => x.RecebidaPorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.RetiradaPor)
            .WithMany()
            .HasForeignKey(x => x.RetiradaPorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new
        {
            x.CondominioId,
            x.CodigoRastreio
        });

        // Número único por condomínio e ano. Encomendas antigas (sequencial
        // 0) ficam de fora até receberem número.
        builder.HasIndex(x => new
        {
            x.CondominioId,
            x.Ano,
            x.Sequencial
        })
        .IsUnique()
        .HasFilter("[Sequencial] > 0");
    }
}