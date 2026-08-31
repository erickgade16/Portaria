using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class TornarWhatsAppOpcional2 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios");

            migrationBuilder.AlterColumn<string>(
                name: "WhatsApp",
                table: "Usuarios",
                type: "nvarchar(20)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(20)");

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios",
                column: "WhatsApp",
                unique: true,
                filter: "[WhatsApp] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios");

            migrationBuilder.AlterColumn<string>(
                name: "WhatsApp",
                table: "Usuarios",
                type: "nvarchar(20)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(20)",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios",
                column: "WhatsApp",
                unique: true);
        }
    }
}
