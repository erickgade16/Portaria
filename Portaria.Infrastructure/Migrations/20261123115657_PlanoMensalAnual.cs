using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class PlanoMensalAnual : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Plano",
                table: "AssinaturasCondominio");

            migrationBuilder.RenameColumn(
                name: "ValorMensal",
                table: "AssinaturasCondominio",
                newName: "Valor");

            migrationBuilder.AddColumn<int>(
                name: "Periodicidade",
                table: "AssinaturasCondominio",
                type: "int",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Periodicidade",
                table: "AssinaturasCondominio");

            migrationBuilder.RenameColumn(
                name: "Valor",
                table: "AssinaturasCondominio",
                newName: "ValorMensal");

            migrationBuilder.AddColumn<string>(
                name: "Plano",
                table: "AssinaturasCondominio",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: false,
                defaultValue: "");
        }
    }
}
