using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class SolicitacaoCadastroConfiguration
    : IEntityTypeConfiguration<SolicitacaoCadastro>
{
    public void Configure(EntityTypeBuilder<SolicitacaoCadastro> builder)
    {
        builder.ToTable("SolicitacoesCadastro");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Nome).IsRequired().HasMaxLength(100);

        builder.Property(x => x.Email).IsRequired().HasMaxLength(150);

        builder.Property(x => x.WhatsApp).IsRequired().HasMaxLength(20);

        builder.Property(x => x.Bloco).HasMaxLength(20);

        builder.Property(x => x.NumeroApartamento)
            .IsRequired()
            .HasMaxLength(20);

        builder.Property(x => x.SenhaHash).IsRequired();

        builder.Property(x => x.Motivo).HasMaxLength(200);

        builder.HasOne(x => x.Condominio)
            .WithMany()
            .HasForeignKey(x => x.CondominioId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new { x.CondominioId, x.Status });

        builder.HasIndex(x => x.Email);
    }
}
