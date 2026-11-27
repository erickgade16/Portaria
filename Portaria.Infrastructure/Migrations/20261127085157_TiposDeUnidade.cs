using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class TiposDeUnidade : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Tipo",
                table: "Condominios",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<int>(
                name: "Tipo",
                table: "Apartamentos",
                type: "int",
                nullable: false,
                defaultValue: 1);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Tipo",
                table: "Condominios");

            migrationBuilder.DropColumn(
                name: "Tipo",
                table: "Apartamentos");
        }
    }
}
