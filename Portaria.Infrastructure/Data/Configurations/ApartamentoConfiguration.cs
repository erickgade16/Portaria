using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class ApartamentoConfiguration : IEntityTypeConfiguration<Apartamento>
{
    public void Configure(EntityTypeBuilder<Apartamento> builder)
    {
        builder.ToTable("Apartamentos");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Bloco)
            .HasMaxLength(50);

        builder.Property(x => x.Numero)
            .IsRequired()
            .HasMaxLength(20);

        builder.Property(x => x.Tipo)
            .IsRequired()
            .HasDefaultValue(TipoUnidade.Apartamento);

        builder.Property(x => x.Andar).HasMaxLength(20);

        builder.Property(x => x.Lote).HasMaxLength(20);

        builder.Property(x => x.Ocupante).HasMaxLength(150);

        builder.Property(x => x.NomeLoja).HasMaxLength(150);

        builder.Property(x => x.Ativo)
            .IsRequired();

        builder.HasOne(x => x.Condominio)
            .WithMany(x => x.Apartamentos)
            .HasForeignKey(x => x.CondominioId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new
        {
            x.CondominioId,
            x.Bloco,
            x.Numero
        })
        .IsUnique();
    }
}