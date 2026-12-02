import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  GlobalStyles,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";

import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import PrintRoundedIcon from "@mui/icons-material/PrintRounded";

import DataTable from "../../components/DataTable";
import { baixarXlsx } from "../../utils/xlsx";

import { useAuth } from "../../context/AuthContext";
import {
  buscarCondominios,
  buscarRelatorioEncomendas,
} from "../../services/api";

const PERIODOS = [
  { valor: "hoje", rotulo: "Hoje" },
  { valor: "7", rotulo: "7 dias" },
  { valor: "30", rotulo: "30 dias" },
  { valor: "90", rotulo: "90 dias" },
  { valor: "mes", rotulo: "Este mês" },
  { valor: "custom", rotulo: "Personalizado" },
];

const MAXIMO_DIAS = 366;
const SEM_BLOCO = "Sem bloco";

function doisDigitos(n) {
  return String(n).padStart(2, "0");
}

// "2026-11-23" a partir de uma data local.
function paraInput(data) {
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(
    data.getDate()
  )}`;
}

function deInput(texto) {
  const [ano, mes, dia] = String(texto).split("-").map(Number);

  return new Date(ano, mes - 1, dia);
}

function formatarDia(texto) {
  const [ano, mes, dia] = String(texto).split("-");

  return `${dia}/${mes}/${ano}`;
}

// Dias (início e fim inclusive) escolhidos na tela, em data local.
function calcularIntervalo(periodo, inicioCustom, fimCustom) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  if (periodo === "custom") {
    if (!inicioCustom || !fimCustom) return null;

    return { inicio: deInput(inicioCustom), fim: deInput(fimCustom) };
  }

  if (periodo === "hoje") {
    return { inicio: hoje, fim: hoje };
  }

  if (periodo === "mes") {
    return {
      inicio: new Date(hoje.getFullYear(), hoje.getMonth(), 1),
      fim: hoje,
    };
  }

  const dias = Number(periodo);
  const inicio = new Date(hoje);
  inicio.setDate(inicio.getDate() - (dias - 1));

  return { inicio, fim: hoje };
}

// 5,5 h -> "5 h 30 min"; 52 h -> "2 d 4 h".
function formatarDuracao(horas) {
  if (horas === null || horas === undefined) return "—";

  if (horas < 1) return `${Math.round(horas * 60)} min`;

  if (horas < 24) {
    const h = Math.floor(horas);
    const min = Math.round((horas - h) * 60);

    return min > 0 ? `${h} h ${min} min` : `${h} h`;
  }

  const dias = Math.floor(horas / 24);
  const resto = Math.round(horas - dias * 24);

  return resto > 0 ? `${dias} d ${resto} h` : `${dias} d`;
}

const STATUS = {
  AguardandoRetirada: { rotulo: "Aguardando", cor: "#B45309", fundo: "#FEF3C7" },
  Retirada: { rotulo: "Retirada", cor: "#15803D", fundo: "#DCFCE7" },
  Contestada: { rotulo: "Contestada", cor: "#B91C1C", fundo: "#FEE2E2" },
};

function infoStatus(status) {
  return (
    STATUS[status] ?? { rotulo: status, cor: "var(--c-text2)", fundo: "#F1F5F9" }
  );
}

// A API devolve a data em UTC, às vezes sem o "Z" no final.
function lerData(valor) {
  if (!valor) return null;

  const texto = String(valor);
  const comFuso = /(Z|[+-]\d{2}:?\d{2})$/.test(texto) ? texto : `${texto}Z`;
  const data = new Date(comFuso);

  return Number.isNaN(data.getTime()) ? null : data;
}

function formatarDataHora(valor) {
  const data = lerData(valor);

  if (!data) return "—";

  return `${doisDigitos(data.getDate())}/${doisDigitos(
    data.getMonth() + 1
  )}/${data.getFullYear()} ${doisDigitos(data.getHours())}:${doisDigitos(
    data.getMinutes()
  )}`;
}

function formatarWhatsApp(valor) {
  const d = String(valor ?? "").replace(/\D/g, "");

  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;

  return valor || "—";
}

// Planilha .xlsx de verdade: cada informação na sua coluna, cabeçalho em
// negrito, colunas já com largura, filtro e primeira linha congelada.
function baixarExcel({ itens, periodoTexto, mostrarCondominio }) {
  const colunas = [
    { titulo: "Nº", largura: 12 },
    ...(mostrarCondominio ? [{ titulo: "Condomínio", largura: 24 }] : []),
    { titulo: "Recebida em", largura: 18 },
    { titulo: "Bloco", largura: 12 },
    { titulo: "Apartamento", largura: 14 },
    { titulo: "Morador", largura: 28 },
    { titulo: "WhatsApp", largura: 17 },
    { titulo: "Transportadora", largura: 18 },
    { titulo: "Código de rastreio", largura: 20 },
    { titulo: "Status", largura: 13 },
    { titulo: "Recebida por", largura: 22 },
    { titulo: "Retirada em", largura: 18 },
    { titulo: "Retirada por", largura: 22 },
    { titulo: "Tempo até retirar (min)", largura: 14, tipo: "numero" },
    { titulo: "Observação", largura: 34 },
  ];

  const linhas = itens.map((i) => [
    i.numero || String(i.id),
    ...(mostrarCondominio ? [i.condominio] : []),
    formatarDataHora(i.dataRecebimento),
    i.bloco || "",
    i.apartamento,
    i.morador,
    formatarWhatsApp(i.whatsApp),
    i.transportadora,
    i.codigoRastreio,
    infoStatus(i.status).rotulo,
    i.recebidaPor,
    i.dataRetirada ? formatarDataHora(i.dataRetirada) : "",
    i.retiradaPor,
    i.tempoRetiradaHoras == null
      ? ""
      : Math.round(i.tempoRetiradaHoras * 60),
    i.observacao,
  ]);

  baixarXlsx({
    nomeArquivo: `relatorio-encomendas-${periodoTexto
      .replace(/\//g, "-")
      .replace(/ a /, "_a_")}.xlsx`,
    nomeAba: "Livro de registro",
    colunas,
    linhas,
  });
}

function escaparHtml(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Imprime só o livro de registro, numa página própria (sem menu nem filtros).
// A coluna de assinatura sai em branco para o morador assinar no papel.
function imprimirLivro({
  itens,
  periodoTexto,
  nomeCondominio,
  mostrarCondominio,
  blocoAtivo,
  statusAtivo,
}) {
  const retiradas = itens.filter((i) => i.status === "Retirada").length;
  const filtros = [
    blocoAtivo !== "todos" ? `Bloco: ${blocoAtivo}` : "",
    statusAtivo !== "todos" ? `Status: ${infoStatus(statusAtivo).rotulo}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const aguardando = itens.filter((i) => i.status === "AguardandoRetirada").length;
  const agora = new Date();

  const linhas = itens
    .map(
      (i) => `<tr>
        <td>${escaparHtml(i.numero || String(i.id))}</td>
        ${mostrarCondominio ? `<td>${escaparHtml(i.condominio)}</td>` : ""}
        <td>${formatarDataHora(i.dataRecebimento)}</td>
        <td>${escaparHtml(i.bloco || "—")}</td>
        <td>${escaparHtml(i.apartamento)}</td>
        <td>${escaparHtml(i.morador)}</td>
        <td>${escaparHtml(i.transportadora || "—")}</td>
        <td>${escaparHtml(i.codigoRastreio || "—")}</td>
        <td>${escaparHtml(infoStatus(i.status).rotulo)}</td>
        <td>${escaparHtml(i.recebidaPor)}</td>
        <td>${i.dataRetirada ? formatarDataHora(i.dataRetirada) : "—"}</td>
        <td>${escaparHtml(i.retiradaPor || "—")}</td>
        <td>${escaparHtml(i.observacao || "")}</td>
        <td class="assinatura"></td>
      </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Livro de registro de encomendas</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0; font-size: 10px; }
  h1 { font-size: 16px; margin: 0 0 2px; }
  .sub { color: #444; margin-bottom: 4px; font-size: 11px; }
  .resumo { margin-bottom: 8px; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #555; padding: 4px 5px; text-align: left; vertical-align: middle; }
  th { background: #E5E7EB; font-weight: 700; }
  td.assinatura { width: 130px; height: 28px; }
</style>
</head>
<body>
  <h1>Livro de registro de encomendas</h1>
  <div class="sub">${escaparHtml(nomeCondominio ? nomeCondominio + " · " : "")}Período: ${escaparHtml(periodoTexto)}${filtros ? " · " + escaparHtml(filtros) : ""} · Emitido em ${formatarDataHora(agora.toISOString())}</div>
  <div class="resumo"><b>${itens.length}</b> encomendas · <b>${retiradas}</b> retiradas · <b>${aguardando}</b> aguardando retirada</div>
  <table>
    <thead><tr>
      <th>Nº</th>
      ${mostrarCondominio ? "<th>Condomínio</th>" : ""}
      <th>Recebida em</th>
      <th>Bloco</th>
      <th>Apto</th>
      <th>Morador</th>
      <th>Transportadora</th>
      <th>Rastreio</th>
      <th>Status</th>
      <th>Recebida por</th>
      <th>Retirada em</th>
      <th>Retirada por</th>
      <th>Observação</th>
      <th>Assinatura</th>
    </tr></thead>
    <tbody>${linhas}</tbody>
  </table>
</body>
</html>`;

  const quadro = document.createElement("iframe");

  quadro.style.cssText =
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(quadro);

  const doc = quadro.contentWindow.document;

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    quadro.contentWindow.focus();
    quadro.contentWindow.print();
    setTimeout(() => quadro.remove(), 2000);
  }, 300);
}

function Indicador({ titulo, valor, detalhe, cor = "var(--c-text)" }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 170,
        p: 2.5,
        border: "1px solid var(--c-border)",
        borderRadius: 3,
      }}
    >
      <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>{titulo}</Typography>

      <Typography sx={{ fontSize: 28, fontWeight: 700, color: cor }}>
        {valor}
      </Typography>

      {detalhe && (
        <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>
          {detalhe}
        </Typography>
      )}
    </Paper>
  );
}

function GraficoPorDia({ dias }) {
  const maximo = Math.max(1, ...dias.flatMap((d) => [d.recebidas, d.retiradas]));
  const passo = Math.ceil(dias.length / 12);

  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-end",
          gap: "4px",
          height: 160,
          minWidth: dias.length * 18,
          borderBottom: "1px solid var(--c-border)",
        }}
      >
        {dias.map((d) => (
          <Tooltip
            key={d.data}
            title={`${formatarDia(d.data)}: ${d.recebidas} recebidas · ${d.retiradas} retiradas`}
          >
            <Box
              sx={{
                flex: 1,
                minWidth: 14,
                height: "100%",
                display: "flex",
                alignItems: "flex-end",
                gap: "1px",
              }}
            >
              <Box
                sx={{
                  flex: 1,
                  height: `${(d.recebidas / maximo) * 100}%`,
                  minHeight: d.recebidas > 0 ? 3 : 0,
                  backgroundColor: "#2563EB",
                  borderRadius: "3px 3px 0 0",
                }}
              />
              <Box
                sx={{
                  flex: 1,
                  height: `${(d.retiradas / maximo) * 100}%`,
                  minHeight: d.retiradas > 0 ? 3 : 0,
                  backgroundColor: "#16A34A",
                  borderRadius: "3px 3px 0 0",
                }}
              />
            </Box>
          </Tooltip>
        ))}
      </Box>

      <Box sx={{ display: "flex", gap: "4px", minWidth: dias.length * 18 }}>
        {dias.map((d, indice) => (
          <Typography
            key={d.data}
            sx={{
              flex: 1,
              minWidth: 14,
              fontSize: 10,
              color: "var(--c-muted)",
              textAlign: "center",
              whiteSpace: "nowrap",
              overflow: "visible",
            }}
          >
            {indice % passo === 0 ? d.data.slice(8) + "/" + d.data.slice(5, 7) : ""}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}

export default function Relatorios() {
  const { isSuperAdmin, usuario } = useAuth();

  const [periodo, setPeriodo] = useState("30");
  const [inicioCustom, setInicioCustom] = useState("");
  const [fimCustom, setFimCustom] = useState("");
  const [condominios, setCondominios] = useState([]);
  const [condominioId, setCondominioId] = useState("todos");

  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("todos");
  const [blocoFiltro, setBlocoFiltro] = useState("todos");

  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!isSuperAdmin) return;

    buscarCondominios()
      .then((lista) => setCondominios(Array.isArray(lista) ? lista : []))
      .catch((error) => console.error(error));
  }, [isSuperAdmin]);

  const intervalo = useMemo(
    () => calcularIntervalo(periodo, inicioCustom, fimCustom),
    [periodo, inicioCustom, fimCustom]
  );

  const diasDoIntervalo = intervalo
    ? Math.round((intervalo.fim - intervalo.inicio) / 86400000) + 1
    : 0;

  const erroIntervalo = !intervalo
    ? "Informe a data inicial e a final."
    : diasDoIntervalo < 1
      ? "A data final deve ser igual ou depois da inicial."
      : diasDoIntervalo > MAXIMO_DIAS
        ? "O período máximo é de 1 ano."
        : "";

  const inicioChave = intervalo ? paraInput(intervalo.inicio) : "";
  const fimChave = intervalo ? paraInput(intervalo.fim) : "";

  useEffect(() => {
    if (erroIntervalo) {
      setDados(null);
      return;
    }

    let ativo = true;

    async function carregar() {
      try {
        setLoading(true);
        setErro("");

        const inicio = deInput(inicioChave);
        const fimExclusivo = deInput(fimChave);
        fimExclusivo.setDate(fimExclusivo.getDate() + 1);

        const resultado = await buscarRelatorioEncomendas({
          inicio: inicio.toISOString(),
          fim: fimExclusivo.toISOString(),
          condominioId:
            isSuperAdmin && condominioId !== "todos" ? condominioId : undefined,
          fusoMinutos: -new Date().getTimezoneOffset(),
        });

        if (ativo) setDados(resultado);
      } catch (error) {
        console.error(error);
        if (ativo) {
          setDados(null);
          setErro(error?.message || "Erro ao gerar o relatório.");
        }
      } finally {
        if (ativo) setLoading(false);
      }
    }

    carregar();

    return () => {
      ativo = false;
    };
  }, [erroIntervalo, inicioChave, fimChave, condominioId, isSuperAdmin]);

  const periodoTexto = intervalo
    ? `${formatarDia(inicioChave)} a ${formatarDia(fimChave)}`
    : "";

  const nomeCondominio = isSuperAdmin
    ? condominioId === "todos"
      ? "Todos os condomínios"
      : (condominios.find((c) => c.id === condominioId)?.nome ?? "")
    : (usuario?.nomeCondominio ?? "");

  const taxaRetirada =
    dados && dados.total > 0
      ? `${Math.round((dados.retiradas / dados.total) * 100)}% retiradas`
      : undefined;

  const mostrarCondominio = isSuperAdmin && condominioId === "todos";

  // Blocos que aparecem nas encomendas do período (para o filtro).
  const blocos = useMemo(() => {
    const lista = new Set();

    (dados?.itens ?? []).forEach((i) => lista.add(i.bloco || SEM_BLOCO));

    return [...lista].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
  }, [dados]);

  const blocoAtivo = blocos.includes(blocoFiltro) ? blocoFiltro : "todos";

  const itens = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    const emOrdem = [...(dados?.itens ?? [])].sort(
      (a, b) => new Date(a.dataRecebimento) - new Date(b.dataRecebimento)
    );

    return emOrdem.filter((i) => {
      if (statusFiltro !== "todos" && i.status !== statusFiltro) return false;

      if (blocoAtivo !== "todos" && (i.bloco || SEM_BLOCO) !== blocoAtivo) {
        return false;
      }

      if (!termo) return true;

      return [
        i.numero,
        i.morador,
        i.apartamento,
        i.bloco,
        i.transportadora,
        i.codigoRastreio,
        i.recebidaPor,
        i.retiradaPor,
        i.observacao,
        i.condominio,
      ]
        .filter(Boolean)
        .some((campo) => String(campo).toLowerCase().includes(termo));
    });
  }, [dados, busca, statusFiltro, blocoAtivo]);

  const colunasTransportadora = [
    { field: "nome", label: "Transportadora" },
    { field: "total", label: "Recebidas" },
    { field: "retiradas", label: "Retiradas" },
    { field: "aguardando", label: "Aguardando" },
    {
      field: "tempoMedioRetiradaHoras",
      label: "Tempo médio de retirada",
      render: (row) => formatarDuracao(row.tempoMedioRetiradaHoras),
    },
  ];

  return (
    <Box>
      {/* No PDF/impressão sai só o relatório, sem menu e sem filtros. */}
      <GlobalStyles
        styles={{
          "@media print": {
            "@page": { size: "A4 landscape", margin: "10mm" },
            ".no-print, .MuiDrawer-root": { display: "none !important" },
            "html, body, #root": {
              height: "auto !important",
              overflow: "visible !important",
            },
            main: {
              padding: "0 !important",
              backgroundColor: "var(--c-surface) !important",
              height: "auto !important",
              overflow: "visible !important",
            },
            ".tabela-relatorio": {
              maxHeight: "none !important",
              overflow: "visible !important",
              border: "none !important",
            },
            ".tabela-relatorio td, .tabela-relatorio th": {
              fontSize: "9px !important",
              padding: "3px 5px !important",
            },
            ".tabela-relatorio thead": { display: "table-header-group" },
            ".tabela-relatorio tr": { breakInside: "avoid" },
            "*": {
              WebkitPrintColorAdjust: "exact",
              printColorAdjust: "exact",
            },
          },
        }}
      />

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 2,
          flexWrap: "wrap",
          mb: 3,
        }}
      >
        <Box>
          <Typography sx={{ fontSize: 28, fontWeight: 700, color: "var(--c-text)" }}>
            Relatórios
          </Typography>

          <Typography sx={{ color: "var(--c-muted)" }}>
            {nomeCondominio ? `${nomeCondominio} · ` : ""}
            {periodoTexto || "Escolha o período"}
          </Typography>
        </Box>

        <Box className="no-print" sx={{ display: "flex", gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<FileDownloadRoundedIcon />}
            disabled={!dados || loading || itens.length === 0}
            onClick={() => baixarExcel({ itens, periodoTexto, mostrarCondominio })}
            sx={{ textTransform: "none" }}
          >
            Exportar para Excel
          </Button>

          <Button
            variant="contained"
            startIcon={<PrintRoundedIcon />}
            disabled={!dados || loading || itens.length === 0}
            onClick={() =>
              imprimirLivro({
                itens,
                periodoTexto,
                nomeCondominio,
                mostrarCondominio,
                blocoAtivo,
                statusAtivo: statusFiltro,
              })
            }
            sx={{ textTransform: "none" }}
          >
            Imprimir livro de registro
          </Button>
        </Box>
      </Box>

      <Paper
        className="no-print"
        elevation={0}
        sx={{
          display: "flex",
          gap: 2,
          flexWrap: "wrap",
          alignItems: "center",
          p: 2,
          mb: 3,
          border: "1px solid var(--c-border)",
          borderRadius: 3,
        }}
      >
        <ToggleButtonGroup
          exclusive
          size="small"
          value={periodo}
          onChange={(_, novo) => novo && setPeriodo(novo)}
        >
          {PERIODOS.map((p) => (
            <ToggleButton
              key={p.valor}
              value={p.valor}
              sx={{ textTransform: "none", px: 2 }}
            >
              {p.rotulo}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>

        {periodo === "custom" && (
          <>
            <TextField
              type="date"
              size="small"
              label="De"
              value={inicioCustom}
              onChange={(e) => setInicioCustom(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              type="date"
              size="small"
              label="Até"
              value={fimCustom}
              onChange={(e) => setFimCustom(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </>
        )}

        {isSuperAdmin && (
          <TextField
            select
            size="small"
            label="Condomínio"
            value={condominioId}
            onChange={(e) => setCondominioId(e.target.value)}
            sx={{ minWidth: 220 }}
          >
            <MenuItem value="todos">Todos</MenuItem>
            {condominios.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.nome}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Paper>

      {erroIntervalo && periodo === "custom" && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {erroIntervalo}
        </Alert>
      )}

      {erro && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {erro}
        </Alert>
      )}

      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && dados && (
        <>
          <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
            <Indicador
              titulo="Encomendas recebidas"
              valor={dados.total}
              detalhe={taxaRetirada}
            />
            <Indicador
              titulo="Retiradas"
              valor={dados.retiradas}
              cor="#16A34A"
            />
            <Indicador
              titulo="Aguardando retirada"
              valor={dados.aguardando}
              cor="#B45309"
            />
            <Indicador
              titulo="Tempo médio de retirada"
              valor={formatarDuracao(dados.tempoMedioRetiradaHoras)}
              detalhe={
                dados.maiorTempoRetiradaHoras != null
                  ? `Maior: ${formatarDuracao(dados.maiorTempoRetiradaHoras)}`
                  : "Nenhuma retirada no período"
              }
            />
          </Box>

          <Paper
            elevation={0}
            sx={{
              mb: 3,
              border: "1px solid var(--c-border)",
              borderRadius: 3,
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 2,
                flexWrap: "wrap",
                p: 2,
              }}
            >
              <Typography sx={{ fontWeight: 700, color: "var(--c-text)" }}>
                Livro de registro da portaria ({itens.length}
                {itens.length !== (dados.itens?.length ?? 0)
                  ? ` de ${dados.itens.length}`
                  : ""}
                )
              </Typography>

              <Box className="no-print" sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
                <Button
                  variant="outlined"
                  startIcon={<PrintRoundedIcon />}
                  disabled={itens.length === 0}
                  onClick={() =>
                    imprimirLivro({
                itens,
                periodoTexto,
                nomeCondominio,
                mostrarCondominio,
                blocoAtivo,
                statusAtivo: statusFiltro,
              })
                  }
                  sx={{ textTransform: "none" }}
                >
                  Imprimir
                </Button>

                <TextField
                  size="small"
                  placeholder="Buscar morador, apto, rastreio..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  sx={{ minWidth: 260 }}
                />

                <TextField
                  select
                  size="small"
                  label="Bloco"
                  value={blocoAtivo}
                  onChange={(e) => setBlocoFiltro(e.target.value)}
                  sx={{ minWidth: 140 }}
                >
                  <MenuItem value="todos">Todos</MenuItem>
                  {blocos.map((b) => (
                    <MenuItem key={b} value={b}>
                      {b}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  size="small"
                  label="Status"
                  value={statusFiltro}
                  onChange={(e) => setStatusFiltro(e.target.value)}
                  sx={{ minWidth: 160 }}
                >
                  <MenuItem value="todos">Todos</MenuItem>
                  {Object.entries(STATUS).map(([valor, info]) => (
                    <MenuItem key={valor} value={valor}>
                      {info.rotulo}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
            </Box>

            <TableContainer
              className="tabela-relatorio"
              sx={{ maxHeight: 600, borderTop: "1px solid var(--c-border)" }}
            >
              <Table
                size="small"
                stickyHeader
                sx={{
                  minWidth: 1200,
                  "& th, & td": {
                    border: "1px solid var(--c-border)",
                    whiteSpace: "nowrap",
                  },
                  "& th": {
                    backgroundColor: "var(--c-subtle)",
                    fontWeight: 700,
                    color: "var(--c-text)",
                  },
                  "& tbody tr:nth-of-type(even)": {
                    backgroundColor: "var(--c-subtle)",
                  },
                }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell>Nº</TableCell>
                    {mostrarCondominio && <TableCell>Condomínio</TableCell>}
                    <TableCell>Recebida em</TableCell>
                    <TableCell>Bloco</TableCell>
                    <TableCell>Apto</TableCell>
                    <TableCell>Morador</TableCell>
                    <TableCell>WhatsApp</TableCell>
                    <TableCell>Transportadora</TableCell>
                    <TableCell>Rastreio</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Recebida por</TableCell>
                    <TableCell>Retirada em</TableCell>
                    <TableCell>Retirada por</TableCell>
                    <TableCell align="right">Tempo até retirar</TableCell>
                    <TableCell sx={{ whiteSpace: "normal !important", minWidth: 160 }}>
                      Observação
                    </TableCell>
                    <TableCell sx={{ minWidth: 170 }}>
                      Assinatura de quem retirou
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {itens.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={mostrarCondominio ? 16 : 15}
                        align="center"
                        sx={{ py: 4, color: "var(--c-muted)" }}
                      >
                        Nenhuma encomenda encontrada.
                      </TableCell>
                    </TableRow>
                  ) : (
                    itens.map((i) => {
                      const st = infoStatus(i.status);

                      return (
                        <TableRow key={i.id}>
                          <TableCell>{i.numero || i.id}</TableCell>
                          {mostrarCondominio && (
                            <TableCell>{i.condominio || "—"}</TableCell>
                          )}
                          <TableCell>{formatarDataHora(i.dataRecebimento)}</TableCell>
                          <TableCell>{i.bloco || "—"}</TableCell>
                          <TableCell>{i.apartamento}</TableCell>
                          <TableCell>{i.morador}</TableCell>
                          <TableCell>{formatarWhatsApp(i.whatsApp)}</TableCell>
                          <TableCell>{i.transportadora || "—"}</TableCell>
                          <TableCell>{i.codigoRastreio || "—"}</TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={st.rotulo}
                              sx={{
                                color: st.cor,
                                backgroundColor: st.fundo,
                                fontWeight: 600,
                              }}
                            />
                          </TableCell>
                          <TableCell>{i.recebidaPor}</TableCell>
                          <TableCell>
                            {i.dataRetirada ? formatarDataHora(i.dataRetirada) : "—"}
                          </TableCell>
                          <TableCell>{i.retiradaPor || "—"}</TableCell>
                          <TableCell align="right">
                            {formatarDuracao(i.tempoRetiradaHoras)}
                          </TableCell>
                          <TableCell sx={{ whiteSpace: "normal !important" }}>
                            {i.observacao || "—"}
                          </TableCell>
                          <TableCell sx={{ height: 34 }} />
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          <Paper
            className="no-print"
            elevation={0}
            sx={{
              p: 3,
              mb: 3,
              border: "1px solid var(--c-border)",
              borderRadius: 3,
              breakInside: "avoid",
            }}
          >
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 2,
                flexWrap: "wrap",
                gap: 1,
              }}
            >
              <Typography sx={{ fontWeight: 700, color: "var(--c-text)" }}>
                Encomendas por dia
              </Typography>

              <Box sx={{ display: "flex", gap: 2, fontSize: 13, color: "var(--c-text2)" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                  <Box sx={{ width: 10, height: 10, backgroundColor: "#2563EB", borderRadius: 0.5 }} />
                  Recebidas
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                  <Box sx={{ width: 10, height: 10, backgroundColor: "#16A34A", borderRadius: 0.5 }} />
                  Retiradas
                </Box>
              </Box>
            </Box>

            {dados.total === 0 && dados.retiradas === 0 ? (
              <Typography sx={{ color: "var(--c-muted)" }}>
                Nenhuma encomenda neste período.
              </Typography>
            ) : (
              <GraficoPorDia dias={dados.porDia} />
            )}
          </Paper>

          <Paper
            className="no-print"
            elevation={0}
            sx={{
              mb: 3,
              border: "1px solid var(--c-border)",
              borderRadius: 3,
              overflow: "hidden",
              breakInside: "avoid",
            }}
          >
            <Typography sx={{ fontWeight: 700, color: "var(--c-text)", p: 3, pb: 2 }}>
              Por transportadora
            </Typography>

            <DataTable
              columns={colunasTransportadora}
              rows={dados.porTransportadora.map((t) => ({ ...t, id: t.nome }))}
              emptyMessage="Nenhuma encomenda neste período."
            />
          </Paper>
        </>
      )}
    </Box>
  );
}
