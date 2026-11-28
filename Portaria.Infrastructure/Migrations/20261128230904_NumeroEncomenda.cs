using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class NumeroEncomenda : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Ano",
                table: "Encomendas",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "Sequencial",
                table: "Encomendas",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateIndex(
                name: "IX_Encomendas_CondominioId_Ano_Sequencial",
                table: "Encomendas",
                columns: new[] { "CondominioId", "Ano", "Sequencial" },
                unique: true,
                filter: "[Sequencial] > 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Encomendas_CondominioId_Ano_Sequencial",
                table: "Encomendas");

            migrationBuilder.DropColumn(
                name: "Ano",
                table: "Encomendas");

            migrationBuilder.DropColumn(
                name: "Sequencial",
                table: "Encomendas");
        }
    }
}
