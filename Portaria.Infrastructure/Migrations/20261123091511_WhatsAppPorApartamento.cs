using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class WhatsAppPorApartamento : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios");

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios",
                column: "WhatsApp");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios");

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios",
                column: "WhatsApp",
                unique: true,
                filter: "[WhatsApp] IS NOT NULL");
        }
    }
}
