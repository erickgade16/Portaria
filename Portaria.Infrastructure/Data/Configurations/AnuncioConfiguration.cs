using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class AnuncioConfiguration : IEntityTypeConfiguration<Anuncio>
{
    public void Configure(EntityTypeBuilder<Anuncio> builder)
    {
        builder.ToTable("Anuncios");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Titulo).IsRequired().HasMaxLength(100);
        builder.Property(x => x.Descricao).HasMaxLength(1000);
        builder.Property(x => x.Preco).HasColumnType("decimal(10,2)");
        builder.Property(x => x.Contato).IsRequired().HasMaxLength(20);
        builder.Property(x => x.Motivo).HasMaxLength(200);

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

public class AnuncioFotoConfiguration : IEntityTypeConfiguration<AnuncioFoto>
{
    public void Configure(EntityTypeBuilder<AnuncioFoto> builder)
    {
        builder.ToTable("AnuncioFotos");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Foto)
            .IsRequired()
            .HasColumnType("varbinary(max)");
        builder.Property(x => x.Tipo).IsRequired().HasMaxLength(20);

        builder.HasOne(x => x.Anuncio)
            .WithMany(x => x.Fotos)
            .HasForeignKey(x => x.AnuncioId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(x => new { x.AnuncioId, x.Ordem });
    }
}
