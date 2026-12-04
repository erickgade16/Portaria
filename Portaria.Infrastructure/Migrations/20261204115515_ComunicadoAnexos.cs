using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ComunicadoAnexos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Foto",
                table: "Anuncios");

            migrationBuilder.DropColumn(
                name: "FotoTipo",
                table: "Anuncios");

            migrationBuilder.AddColumn<int>(
                name: "ComunicadoId",
                table: "AvisosMoradores",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "AnuncioFotos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AnuncioId = table.Column<int>(type: "int", nullable: false),
                    Ordem = table.Column<int>(type: "int", nullable: false),
                    Foto = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                    Tipo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AnuncioFotos", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AnuncioFotos_Anuncios_AnuncioId",
                        column: x => x.AnuncioId,
                        principalTable: "Anuncios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Comunicados",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EnviadoPorId = table.Column<int>(type: "int", nullable: false),
                    DataEnvio = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Comunicados", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ComunicadoAnexos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ComunicadoId = table.Column<int>(type: "int", nullable: false),
                    Ordem = table.Column<int>(type: "int", nullable: false),
                    Nome = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Tipo = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Conteudo = table.Column<byte[]>(type: "varbinary(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ComunicadoAnexos", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ComunicadoAnexos_Comunicados_ComunicadoId",
                        column: x => x.ComunicadoId,
                        principalTable: "Comunicados",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AvisosMoradores_ComunicadoId",
                table: "AvisosMoradores",
                column: "ComunicadoId");

            migrationBuilder.CreateIndex(
                name: "IX_AnuncioFotos_AnuncioId_Ordem",
                table: "AnuncioFotos",
                columns: new[] { "AnuncioId", "Ordem" });

            migrationBuilder.CreateIndex(
                name: "IX_ComunicadoAnexos_ComunicadoId_Ordem",
                table: "ComunicadoAnexos",
                columns: new[] { "ComunicadoId", "Ordem" });

            migrationBuilder.AddForeignKey(
                name: "FK_AvisosMoradores_Comunicados_ComunicadoId",
                table: "AvisosMoradores",
                column: "ComunicadoId",
                principalTable: "Comunicados",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AvisosMoradores_Comunicados_ComunicadoId",
                table: "AvisosMoradores");

            migrationBuilder.DropTable(
                name: "AnuncioFotos");

            migrationBuilder.DropTable(
                name: "ComunicadoAnexos");

            migrationBuilder.DropTable(
                name: "Comunicados");

            migrationBuilder.DropIndex(
                name: "IX_AvisosMoradores_ComunicadoId",
                table: "AvisosMoradores");

            migrationBuilder.DropColumn(
                name: "ComunicadoId",
                table: "AvisosMoradores");

            migrationBuilder.AddColumn<byte[]>(
                name: "Foto",
                table: "Anuncios",
                type: "varbinary(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FotoTipo",
                table: "Anuncios",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);
        }
    }
}
