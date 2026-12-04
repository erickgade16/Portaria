using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class CondominioConfiguration : IEntityTypeConfiguration<Condominio>
{
    public void Configure(EntityTypeBuilder<Condominio> builder)
    {
        builder.ToTable("Condominios");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Nome)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(x => x.Cnpj)
            .HasMaxLength(18);

        builder.Property(x => x.Endereco)
            .HasMaxLength(200);

        builder.Property(x => x.Numero)
            .HasMaxLength(20);

        builder.Property(x => x.Cidade)
            .HasMaxLength(100);

        builder.Property(x => x.Estado)
            .HasMaxLength(2);

        builder.Property(x => x.Tipo)
            .IsRequired()
            .HasDefaultValue(TipoCondominio.Residencial);

        builder.Property(x => x.ModulosDesativados)
            .HasMaxLength(500);

        builder.Property(x => x.Ativo)
            .IsRequired();

        builder.Property(x => x.DataCadastro)
            .IsRequired();
    }
}