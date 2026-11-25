using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class SolicitacoesCadastro : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SolicitacoesCadastro",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CondominioId = table.Column<int>(type: "int", nullable: false),
                    Nome = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Email = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    WhatsApp = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Bloco = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    NumeroApartamento = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    SenhaHash = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    DataSolicitacao = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DataResposta = table.Column<DateTime>(type: "datetime2", nullable: true),
                    RespondidaPorId = table.Column<int>(type: "int", nullable: true),
                    Motivo = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SolicitacoesCadastro", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SolicitacoesCadastro_Condominios_CondominioId",
                        column: x => x.CondominioId,
                        principalTable: "Condominios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SolicitacoesCadastro_CondominioId_Status",
                table: "SolicitacoesCadastro",
                columns: new[] { "CondominioId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_SolicitacoesCadastro_Email",
                table: "SolicitacoesCadastro",
                column: "Email");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SolicitacoesCadastro");
        }
    }
}
