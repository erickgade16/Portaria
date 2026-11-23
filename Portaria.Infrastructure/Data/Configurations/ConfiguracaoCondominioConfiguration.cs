using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class ConfiguracaoCondominioConfiguration
    : IEntityTypeConfiguration<ConfiguracaoCondominio>
{
    public void Configure(EntityTypeBuilder<ConfiguracaoCondominio> builder)
    {
        builder.ToTable("ConfiguracoesCondominio");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.DiasParada).IsRequired();

        builder.Property(x => x.DiasCritica).IsRequired();

        builder.Property(x => x.HorarioAbertura)
            .IsRequired()
            .HasMaxLength(5);

        builder.Property(x => x.HorarioFechamento)
            .IsRequired()
            .HasMaxLength(5);

        builder.Property(x => x.MensagemLembrete)
            .IsRequired()
            .HasMaxLength(500);

        builder.Property(x => x.MensagemRodape)
            .HasMaxLength(200);

        builder.Property(x => x.AtualizadoEm).IsRequired();

        builder.HasOne(x => x.Condominio)
            .WithMany()
            .HasForeignKey(x => x.CondominioId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => x.CondominioId)
            .IsUnique();
    }
}
