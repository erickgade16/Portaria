using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class AutorizacaoEntradaConfiguration
    : IEntityTypeConfiguration<AutorizacaoEntrada>
{
    public void Configure(EntityTypeBuilder<AutorizacaoEntrada> builder)
    {
        builder.ToTable("AutorizacoesEntrada");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.NomeVisitante)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(x => x.Documento).HasMaxLength(30);

        builder.Property(x => x.Observacao).HasMaxLength(200);

        builder.Property(x => x.Tipo).IsRequired();

        builder.Property(x => x.Status).IsRequired();

        builder.Property(x => x.ValidaDe).HasColumnType("date");

        builder.Property(x => x.ValidaAte).HasColumnType("date");

        builder.HasOne(x => x.Condominio)
            .WithMany()
            .HasForeignKey(x => x.CondominioId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Apartamento)
            .WithMany()
            .HasForeignKey(x => x.ApartamentoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Morador)
            .WithMany()
            .HasForeignKey(x => x.MoradorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.RegistradaPor)
            .WithMany()
            .HasForeignKey(x => x.RegistradaPorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new { x.CondominioId, x.ValidaDe });
    }
}
