using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class EnquetesEVotacoes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Enquetes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CondominioId = table.Column<int>(type: "int", nullable: false),
                    Titulo = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Descricao = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Prazo = table.Column<DateTime>(type: "date", nullable: false),
                    ResultadoVisivelMoradores = table.Column<bool>(type: "bit", nullable: false),
                    Encerrada = table.Column<bool>(type: "bit", nullable: false),
                    CriadaPorId = table.Column<int>(type: "int", nullable: false),
                    DataCriacao = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Enquetes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Enquetes_Condominios_CondominioId",
                        column: x => x.CondominioId,
                        principalTable: "Condominios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "EnqueteOpcoes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EnqueteId = table.Column<int>(type: "int", nullable: false),
                    Texto = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Ordem = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EnqueteOpcoes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EnqueteOpcoes_Enquetes_EnqueteId",
                        column: x => x.EnqueteId,
                        principalTable: "Enquetes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "EnqueteVotos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EnqueteId = table.Column<int>(type: "int", nullable: false),
                    OpcaoId = table.Column<int>(type: "int", nullable: false),
                    ApartamentoId = table.Column<int>(type: "int", nullable: false),
                    MoradorId = table.Column<int>(type: "int", nullable: false),
                    DataVoto = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EnqueteVotos", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EnqueteVotos_Apartamentos_ApartamentoId",
                        column: x => x.ApartamentoId,
                        principalTable: "Apartamentos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_EnqueteVotos_EnqueteOpcoes_OpcaoId",
                        column: x => x.OpcaoId,
                        principalTable: "EnqueteOpcoes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_EnqueteVotos_Enquetes_EnqueteId",
                        column: x => x.EnqueteId,
                        principalTable: "Enquetes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_EnqueteVotos_Usuarios_MoradorId",
                        column: x => x.MoradorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_EnqueteOpcoes_EnqueteId",
                table: "EnqueteOpcoes",
                column: "EnqueteId");

            migrationBuilder.CreateIndex(
                name: "IX_Enquetes_CondominioId",
                table: "Enquetes",
                column: "CondominioId");

            migrationBuilder.CreateIndex(
                name: "IX_EnqueteVotos_ApartamentoId",
                table: "EnqueteVotos",
                column: "ApartamentoId");

            migrationBuilder.CreateIndex(
                name: "IX_EnqueteVotos_EnqueteId_ApartamentoId",
                table: "EnqueteVotos",
                columns: new[] { "EnqueteId", "ApartamentoId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_EnqueteVotos_MoradorId",
                table: "EnqueteVotos",
                column: "MoradorId");

            migrationBuilder.CreateIndex(
                name: "IX_EnqueteVotos_OpcaoId",
                table: "EnqueteVotos",
                column: "OpcaoId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "EnqueteVotos");

            migrationBuilder.DropTable(
                name: "EnqueteOpcoes");

            migrationBuilder.DropTable(
                name: "Enquetes");
        }
    }
}
