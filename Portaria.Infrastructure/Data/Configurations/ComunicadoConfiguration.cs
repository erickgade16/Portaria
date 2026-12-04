using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class ComunicadoConfiguration : IEntityTypeConfiguration<Comunicado>
{
    public void Configure(EntityTypeBuilder<Comunicado> builder)
    {
        builder.ToTable("Comunicados");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.DataEnvio).IsRequired();
        builder.Property(x => x.Mensagem).IsRequired().HasMaxLength(1500);

        builder.HasOne(x => x.EnviadoPor)
            .WithMany()
            .HasForeignKey(x => x.EnviadoPorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new { x.CondominioId, x.DataEnvio });
    }
}

public class ComunicadoAnexoConfiguration : IEntityTypeConfiguration<ComunicadoAnexo>
{
    public void Configure(EntityTypeBuilder<ComunicadoAnexo> builder)
    {
        builder.ToTable("ComunicadoAnexos");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Nome).IsRequired().HasMaxLength(150);
        builder.Property(x => x.Tipo).IsRequired().HasMaxLength(50);
        builder.Property(x => x.Conteudo)
            .IsRequired()
            .HasColumnType("varbinary(max)");

        builder.HasOne(x => x.Comunicado)
            .WithMany(x => x.Anexos)
            .HasForeignKey(x => x.ComunicadoId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(x => new { x.ComunicadoId, x.Ordem });
    }
}
