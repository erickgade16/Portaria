using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Data;

public static class DbSeeder
{
    // Cria o primeiro SuperAdmin se ainda não existir nenhum.
    // Email e senha vêm da configuração (Seed:SuperAdmin:*).
    public static void Seed(
        PortariaDbContext context,
        IConfiguration configuration)
    {
        if (context.Usuarios.Any(x =>
                x.Perfil == PerfilUsuario.SuperAdmin))
        {
            return;
        }

        var email = configuration["Seed:SuperAdmin:Email"];
        var senha = configuration["Seed:SuperAdmin:Senha"];

        if (string.IsNullOrWhiteSpace(email) ||
            string.IsNullOrWhiteSpace(senha))
        {
            return;
        }

        var nome = configuration["Seed:SuperAdmin:Nome"]
            ?? "Super Admin";

        var usuario = new Usuario
        {
            Nome = nome,
            Email = email.Trim(),
            Perfil = PerfilUsuario.SuperAdmin,
            Ativo = true,
            DataCadastro = DateTime.UtcNow
        };

        usuario.SenhaHash = new PasswordHasher<Usuario>()
            .HashPassword(usuario, senha);

        context.Usuarios.Add(usuario);
        context.SaveChanges();
    }
}
