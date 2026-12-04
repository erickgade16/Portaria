using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class OcorrenciaConfiguration : IEntityTypeConfiguration<Ocorrencia>
{
    public void Configure(EntityTypeBuilder<Ocorrencia> builder)
    {
        builder.ToTable("Ocorrencias");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Titulo).IsRequired().HasMaxLength(100);
        builder.Property(x => x.Descricao).IsRequired().HasMaxLength(1000);
        builder.Property(x => x.Resposta).HasMaxLength(500);
        builder.Property(x => x.FotoTipo).HasMaxLength(20);
        builder.Property(x => x.Foto).HasColumnType("varbinary(max)");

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

        builder.HasIndex(x => new { x.CondominioId, x.Status });
    }
}
