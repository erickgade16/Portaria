using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Portaria.Domain.Entities;
using Portaria.Domain;

namespace Portaria.Infrastructure.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(PortariaDbContext context)
    {
        var superAdminExists = await context.Usuarios
            .AnyAsync(x => x.Perfil == PerfilUsuario.SuperAdmin);

        if (superAdminExists)
            return;

        var superAdmin = new Usuario
        {
            Nome = "admin",
            Email = "erickgade16@gmail.com",
            WhatsApp = "11915394887",
            SenhaHash = string.Empty,
            Perfil = PerfilUsuario.SuperAdmin,
            Ativo = true,
            CondominioId = null,
            ApartamentoId = null,
            DataCadastro = DateTime.UtcNow
        };

        var passwordHasher = new PasswordHasher<Usuario>();

        superAdmin.SenhaHash = passwordHasher.HashPassword(
            superAdmin,
            "123456"
        );

        context.Usuarios.Add(superAdmin);

        await context.SaveChangesAsync();
    }
}