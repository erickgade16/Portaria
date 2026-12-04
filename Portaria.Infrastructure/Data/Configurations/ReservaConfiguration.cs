using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class EspacoComumConfiguration : IEntityTypeConfiguration<EspacoComum>
{
    public void Configure(EntityTypeBuilder<EspacoComum> builder)
    {
        builder.ToTable("EspacosComuns");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Nome).IsRequired().HasMaxLength(100);
        builder.Property(x => x.Regras).HasMaxLength(1000);
        builder.Property(x => x.HoraAbertura).HasColumnType("time");
        builder.Property(x => x.HoraFechamento).HasColumnType("time");

        builder.HasOne(x => x.Condominio)
            .WithMany()
            .HasForeignKey(x => x.CondominioId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => x.CondominioId);
    }
}

public class ReservaEspacoConfiguration
    : IEntityTypeConfiguration<ReservaEspaco>
{
    public void Configure(EntityTypeBuilder<ReservaEspaco> builder)
    {
        builder.ToTable("ReservasEspaco");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Data).HasColumnType("date");
        builder.Property(x => x.HoraInicio).HasColumnType("time");
        builder.Property(x => x.HoraFim).HasColumnType("time");
        builder.Property(x => x.Observacao).HasMaxLength(200);
        builder.Property(x => x.Motivo).HasMaxLength(200);

        builder.HasOne(x => x.Condominio)
            .WithMany()
            .HasForeignKey(x => x.CondominioId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Espaco)
            .WithMany()
            .HasForeignKey(x => x.EspacoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Apartamento)
            .WithMany()
            .HasForeignKey(x => x.ApartamentoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Morador)
            .WithMany()
            .HasForeignKey(x => x.MoradorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new { x.EspacoId, x.Data });
        builder.HasIndex(x => x.CondominioId);
    }
}
