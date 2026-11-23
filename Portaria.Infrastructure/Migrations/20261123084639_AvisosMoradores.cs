using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AvisosMoradores : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // O banco pode ter índices antigos sobre a coluna WhatsApp (ex.:
            // IX_Usuarios_CondominioId_WhatsApp, que não existe mais no modelo),
            // e o SQL Server não deixa alterar a coluna com eles. Apaga todos
            // os índices que usam WhatsApp; o índice correto é recriado abaixo.
            migrationBuilder.Sql(
                @"DECLARE @sql nvarchar(max) = N'';
                  SELECT @sql += N'DROP INDEX [' + i.name + N'] ON [Usuarios];'
                  FROM sys.indexes i
                  JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
                  JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
                  WHERE i.object_id = OBJECT_ID(N'Usuarios')
                    AND c.name = N'WhatsApp'
                    AND i.is_primary_key = 0
                    AND i.is_unique_constraint = 0;
                  EXEC sp_executesql @sql;");

            migrationBuilder.AlterColumn<string>(
                name: "WhatsApp",
                table: "Usuarios",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(20)",
                oldMaxLength: 20);

            migrationBuilder.CreateTable(
                name: "AvisosMoradores",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CondominioId = table.Column<int>(type: "int", nullable: false),
                    ApartamentoId = table.Column<int>(type: "int", nullable: false),
                    MoradorId = table.Column<int>(type: "int", nullable: false),
                    EnviadoPorId = table.Column<int>(type: "int", nullable: false),
                    Tipo = table.Column<int>(type: "int", nullable: false),
                    Descricao = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    DataEnvio = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AvisosMoradores", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AvisosMoradores_Apartamentos_ApartamentoId",
                        column: x => x.ApartamentoId,
                        principalTable: "Apartamentos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AvisosMoradores_Condominios_CondominioId",
                        column: x => x.CondominioId,
                        principalTable: "Condominios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AvisosMoradores_Usuarios_EnviadoPorId",
                        column: x => x.EnviadoPorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AvisosMoradores_Usuarios_MoradorId",
                        column: x => x.MoradorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios",
                column: "WhatsApp",
                unique: true,
                filter: "[WhatsApp] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_AvisosMoradores_ApartamentoId",
                table: "AvisosMoradores",
                column: "ApartamentoId");

            migrationBuilder.CreateIndex(
                name: "IX_AvisosMoradores_CondominioId_DataEnvio",
                table: "AvisosMoradores",
                columns: new[] { "CondominioId", "DataEnvio" });

            migrationBuilder.CreateIndex(
                name: "IX_AvisosMoradores_EnviadoPorId",
                table: "AvisosMoradores",
                column: "EnviadoPorId");

            migrationBuilder.CreateIndex(
                name: "IX_AvisosMoradores_MoradorId",
                table: "AvisosMoradores",
                column: "MoradorId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AvisosMoradores");

            migrationBuilder.DropIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios");

            migrationBuilder.AlterColumn<string>(
                name: "WhatsApp",
                table: "Usuarios",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(20)",
                oldMaxLength: 20,
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_WhatsApp",
                table: "Usuarios",
                column: "WhatsApp",
                unique: true);
        }
    }
}
