using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data.Configurations;

public class AuditoriaLogConfiguration : IEntityTypeConfiguration<AuditoriaLog>
{
    public void Configure(EntityTypeBuilder<AuditoriaLog> builder)
    {
        builder.ToTable("AuditoriaLogs");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.UsuarioNome)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(x => x.Perfil)
            .HasMaxLength(30);

        builder.Property(x => x.Acao)
            .IsRequired()
            .HasMaxLength(20);

        builder.Property(x => x.Entidade)
            .IsRequired()
            .HasMaxLength(60);

        builder.Property(x => x.EntidadeId)
            .HasMaxLength(100);

        builder.Property(x => x.Detalhes)
            .HasMaxLength(4000);

        builder.Property(x => x.Ip)
            .HasMaxLength(64);

        // Sem chave estrangeira de propósito: o histórico precisa
        // sobreviver à exclusão do usuário ou do condomínio.
        builder.HasIndex(x => x.DataHora);
        builder.HasIndex(x => x.UsuarioId);
        builder.HasIndex(x => x.CondominioId);
        builder.HasIndex(x => x.Entidade);
    }
}
