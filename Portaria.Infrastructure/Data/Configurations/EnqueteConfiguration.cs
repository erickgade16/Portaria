using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class EnqueteConfiguration : IEntityTypeConfiguration<Enquete>
{
    public void Configure(EntityTypeBuilder<Enquete> builder)
    {
        builder.ToTable("Enquetes");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Titulo).IsRequired().HasMaxLength(120);
        builder.Property(x => x.Descricao).HasMaxLength(500);
        builder.Property(x => x.Prazo).HasColumnType("date");

        builder.HasOne(x => x.Condominio)
            .WithMany()
            .HasForeignKey(x => x.CondominioId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => x.CondominioId);
    }
}

public class EnqueteOpcaoConfiguration : IEntityTypeConfiguration<EnqueteOpcao>
{
    public void Configure(EntityTypeBuilder<EnqueteOpcao> builder)
    {
        builder.ToTable("EnqueteOpcoes");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Texto).IsRequired().HasMaxLength(100);

        builder.HasOne(x => x.Enquete)
            .WithMany(x => x.Opcoes)
            .HasForeignKey(x => x.EnqueteId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class EnqueteVotoConfiguration : IEntityTypeConfiguration<EnqueteVoto>
{
    public void Configure(EntityTypeBuilder<EnqueteVoto> builder)
    {
        builder.ToTable("EnqueteVotos");
        builder.HasKey(x => x.Id);

        builder.HasOne(x => x.Enquete)
            .WithMany()
            .HasForeignKey(x => x.EnqueteId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Opcao)
            .WithMany()
            .HasForeignKey(x => x.OpcaoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Apartamento)
            .WithMany()
            .HasForeignKey(x => x.ApartamentoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Morador)
            .WithMany()
            .HasForeignKey(x => x.MoradorId)
            .OnDelete(DeleteBehavior.Restrict);

        // Um voto por unidade em cada enquete.
        builder.HasIndex(x => new { x.EnqueteId, x.ApartamentoId })
            .IsUnique();
    }
}
