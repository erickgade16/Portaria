using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portaria.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class PlanosEAutorizacoes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AssinaturasCondominio",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CondominioId = table.Column<int>(type: "int", nullable: false),
                    Plano = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    ValorMensal = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    DiaVencimento = table.Column<int>(type: "int", nullable: false),
                    DataInicio = table.Column<DateTime>(type: "date", nullable: false),
                    Suspensa = table.Column<bool>(type: "bit", nullable: false),
                    Observacao = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    AtualizadoEm = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AssinaturasCondominio", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AssinaturasCondominio_Condominios_CondominioId",
                        column: x => x.CondominioId,
                        principalTable: "Condominios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "AutorizacoesEntrada",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CondominioId = table.Column<int>(type: "int", nullable: false),
                    ApartamentoId = table.Column<int>(type: "int", nullable: false),
                    MoradorId = table.Column<int>(type: "int", nullable: false),
                    RegistradaPorId = table.Column<int>(type: "int", nullable: false),
                    NomeVisitante = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Documento = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Tipo = table.Column<int>(type: "int", nullable: false),
                    ValidaDe = table.Column<DateTime>(type: "date", nullable: false),
                    ValidaAte = table.Column<DateTime>(type: "date", nullable: false),
                    Observacao = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Status = table.Column<int>(type: "int", nullable: false),
                    DataEntrada = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DataRegistro = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AutorizacoesEntrada", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AutorizacoesEntrada_Apartamentos_ApartamentoId",
                        column: x => x.ApartamentoId,
                        principalTable: "Apartamentos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AutorizacoesEntrada_Condominios_CondominioId",
                        column: x => x.CondominioId,
                        principalTable: "Condominios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AutorizacoesEntrada_Usuarios_MoradorId",
                        column: x => x.MoradorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AutorizacoesEntrada_Usuarios_RegistradaPorId",
                        column: x => x.RegistradaPorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "PagamentosAssinatura",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CondominioId = table.Column<int>(type: "int", nullable: false),
                    Competencia = table.Column<DateTime>(type: "date", nullable: false),
                    Valor = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    DataPagamento = table.Column<DateTime>(type: "date", nullable: false),
                    Forma = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Observacao = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    CriadoEm = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PagamentosAssinatura", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PagamentosAssinatura_Condominios_CondominioId",
                        column: x => x.CondominioId,
                        principalTable: "Condominios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AssinaturasCondominio_CondominioId",
                table: "AssinaturasCondominio",
                column: "CondominioId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AutorizacoesEntrada_ApartamentoId",
                table: "AutorizacoesEntrada",
                column: "ApartamentoId");

            migrationBuilder.CreateIndex(
                name: "IX_AutorizacoesEntrada_CondominioId_ValidaDe",
                table: "AutorizacoesEntrada",
                columns: new[] { "CondominioId", "ValidaDe" });

            migrationBuilder.CreateIndex(
                name: "IX_AutorizacoesEntrada_MoradorId",
                table: "AutorizacoesEntrada",
                column: "MoradorId");

            migrationBuilder.CreateIndex(
                name: "IX_AutorizacoesEntrada_RegistradaPorId",
                table: "AutorizacoesEntrada",
                column: "RegistradaPorId");

            migrationBuilder.CreateIndex(
                name: "IX_PagamentosAssinatura_CondominioId_Competencia",
                table: "PagamentosAssinatura",
                columns: new[] { "CondominioId", "Competencia" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AssinaturasCondominio");

            migrationBuilder.DropTable(
                name: "AutorizacoesEntrada");

            migrationBuilder.DropTable(
                name: "PagamentosAssinatura");
        }
    }
}
