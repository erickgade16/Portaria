using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ConfiguracaoCondominio : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ConfiguracoesCondominio",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CondominioId = table.Column<int>(type: "int", nullable: false),
                    DiasParada = table.Column<int>(type: "int", nullable: false),
                    DiasCritica = table.Column<int>(type: "int", nullable: false),
                    HorarioAbertura = table.Column<string>(type: "nvarchar(5)", maxLength: 5, nullable: false),
                    HorarioFechamento = table.Column<string>(type: "nvarchar(5)", maxLength: 5, nullable: false),
                    MensagemLembrete = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    MensagemRodape = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    AtualizadoEm = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ConfiguracoesCondominio", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ConfiguracoesCondominio_Condominios_CondominioId",
                        column: x => x.CondominioId,
                        principalTable: "Condominios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ConfiguracoesCondominio_CondominioId",
                table: "ConfiguracoesCondominio",
                column: "CondominioId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ConfiguracoesCondominio");
        }
    }
}
