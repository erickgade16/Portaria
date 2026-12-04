using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class AvisoMoradorConfiguration : IEntityTypeConfiguration<AvisoMorador>
{
    public void Configure(EntityTypeBuilder<AvisoMorador> builder)
    {
        builder.ToTable("AvisosMoradores");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Tipo)
            .IsRequired();

        builder.Property(x => x.Descricao)
            .HasMaxLength(200);

        builder.Property(x => x.Mensagem)
            .HasMaxLength(1000);

        builder.Property(x => x.DataEnvio)
            .IsRequired();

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

        builder.HasOne(x => x.EnviadoPor)
            .WithMany()
            .HasForeignKey(x => x.EnviadoPorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Comunicado)
            .WithMany()
            .HasForeignKey(x => x.ComunicadoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new
        {
            x.CondominioId,
            x.DataEnvio
        });
    }
}
