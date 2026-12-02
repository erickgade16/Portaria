using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CamposDaUnidade : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Andar",
                table: "SolicitacoesCadastro",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Lote",
                table: "SolicitacoesCadastro",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NomeLoja",
                table: "SolicitacoesCadastro",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Ocupante",
                table: "SolicitacoesCadastro",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Andar",
                table: "Apartamentos",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Lote",
                table: "Apartamentos",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NomeLoja",
                table: "Apartamentos",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Ocupante",
                table: "Apartamentos",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Andar",
                table: "SolicitacoesCadastro");

            migrationBuilder.DropColumn(
                name: "Lote",
                table: "SolicitacoesCadastro");

            migrationBuilder.DropColumn(
                name: "NomeLoja",
                table: "SolicitacoesCadastro");

            migrationBuilder.DropColumn(
                name: "Ocupante",
                table: "SolicitacoesCadastro");

            migrationBuilder.DropColumn(
                name: "Andar",
                table: "Apartamentos");

            migrationBuilder.DropColumn(
                name: "Lote",
                table: "Apartamentos");

            migrationBuilder.DropColumn(
                name: "NomeLoja",
                table: "Apartamentos");

            migrationBuilder.DropColumn(
                name: "Ocupante",
                table: "Apartamentos");
        }
    }
}
