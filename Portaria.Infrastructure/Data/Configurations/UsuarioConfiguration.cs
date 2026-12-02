using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class UsuarioConfiguration : IEntityTypeConfiguration<Usuario>
{
    public void Configure(EntityTypeBuilder<Usuario> builder)
    {
        builder.ToTable("Usuarios");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Nome)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(x => x.Email)
            .HasMaxLength(150);


        builder.Property(x => x.WhatsApp)
            .IsRequired(false)
            .HasMaxLength(20);

        builder.Property(x => x.SenhaHash)
    .IsRequired()
    .HasMaxLength(500);

        builder.Property(x => x.Perfil)
            .IsRequired();

        builder.Property(x => x.Ativo)
            .IsRequired();

        builder.Property(x => x.DeveTrocarSenha)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(x => x.DataCadastro)
            .IsRequired();

        builder.HasOne(x => x.Condominio)
    .WithMany(x => x.Usuarios)
    .HasForeignKey(x => x.CondominioId)
    .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Apartamento)
            .WithMany(x => x.Moradores)
            .HasForeignKey(x => x.ApartamentoId)
            .OnDelete(DeleteBehavior.Restrict);

        // Não é único no banco: a regra (mesmo número só dentro do mesmo
        // apartamento) fica no UsuarioService.
        builder.HasIndex(x => x.WhatsApp);
    }
}