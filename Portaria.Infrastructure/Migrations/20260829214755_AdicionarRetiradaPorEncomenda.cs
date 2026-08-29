using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AdicionarRetiradaPorEncomenda : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "RetiradaPorId",
                table: "Encomendas",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Encomendas_RetiradaPorId",
                table: "Encomendas",
                column: "RetiradaPorId");

            migrationBuilder.AddForeignKey(
                name: "FK_Encomendas_Usuarios_RetiradaPorId",
                table: "Encomendas",
                column: "RetiradaPorId",
                principalTable: "Usuarios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Encomendas_Usuarios_RetiradaPorId",
                table: "Encomendas");

            migrationBuilder.DropIndex(
                name: "IX_Encomendas_RetiradaPorId",
                table: "Encomendas");

            migrationBuilder.DropColumn(
                name: "RetiradaPorId",
                table: "Encomendas");
        }
    }
}
