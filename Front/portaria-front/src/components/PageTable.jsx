import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TablePagination,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import FilterAltOffRoundedIcon from "@mui/icons-material/FilterAltOffRounded";

import PageHeader from "./PageHeader";
import DataTable from "./DataTable";

const OPCOES_POR_PAGINA = [10, 25, 50];

function obterValor(objeto, caminho) {
  return caminho
    .split(".")
    .reduce((valor, chave) => valor?.[chave], objeto);
}

// "Água  Azul" -> "agua azul": a busca ignora acento, maiúscula e espaço sobrando.
function normalizar(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export default function PageTable({
  titulo,
  descricao,
  textoBotao,
  onClick,
  columns,
  rows,
  loading = false,
  emptyMessage = "Nenhum registro encontrado.",
  search,
  filters = [],
  sortOptions = [],
  rowsPerPage: linhasPorPaginaInicial = OPCOES_POR_PAGINA[0],
}) {
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useState({});
  const [ordenacao, setOrdenacao] = useState("");
  const [direcao, setDirecao] = useState("asc");
  const [pagina, setPagina] = useState(0);
  const [linhasPorPagina, setLinhasPorPagina] = useState(
    linhasPorPaginaInicial
  );

  function alterarBusca(valor) {
    setBusca(valor);
    setPagina(0);
  }

  function alterarFiltro(field, value) {
    setFiltros((filtrosAtuais) => ({
      ...filtrosAtuais,
      [field]: value,
    }));
    setPagina(0);
  }

  function alterarOrdenacao(event) {
    setOrdenacao(event.target.value);
    setDirecao("asc");
    setPagina(0);
  }

  function alternarDirecao() {
    setDirecao((atual) => (atual === "asc" ? "desc" : "asc"));
    setPagina(0);
  }

  const filtrosAtivos = filters.filter((filtro) => {
    const valor = filtros[filtro.field];

    return valor !== undefined && valor !== "" && valor !== "todos";
  }).length;

  const temBusca = busca.trim() !== "";
  const temCriterio = temBusca || filtrosAtivos > 0;

  function limparTudo() {
    setBusca("");
    setFiltros({});
    setPagina(0);
  }

  const rowsProcessadas = useMemo(() => {
    let resultado = [...rows];

    // BUSCA: todas as palavras digitadas precisam aparecer (em qualquer campo).
    if (search?.enabled && busca.trim()) {
      const palavras = normalizar(busca).split(/\s+/).filter(Boolean);

      resultado = resultado.filter((item) => {
        const texto = normalizar(
          (search.fields ?? [])
            .map((field) => obterValor(item, field))
            .join(" ")
        );

        return palavras.every((palavra) => texto.includes(palavra));
      });
    }

    // FILTROS
    filters.forEach((filtro) => {
      const valorFiltro = filtros[filtro.field];

      if (
        valorFiltro === undefined ||
        valorFiltro === "" ||
        valorFiltro === "todos"
      ) {
        return;
      }

      // Opção com "test" (ex.: períodos de data) decide por conta própria.
      const opcao = filtro.options.find(
        (o) => String(o.value) === String(valorFiltro)
      );

      resultado = resultado.filter((item) => {
        const valorItem = obterValor(item, filtro.field);

        return opcao?.test
          ? opcao.test(valorItem)
          : String(valorItem) === String(valorFiltro);
      });
    });

    // ORDENAÇÃO (sem escolha, mantém a ordem que a tela já mandou)
    if (ordenacao) {
      const sinal = direcao === "asc" ? 1 : -1;

      resultado.sort((a, b) => {
        const valorA = obterValor(a, ordenacao);
        const valorB = obterValor(b, ordenacao);

        // Vazios sempre no final, nas duas direções.
        if (valorA == null && valorB == null) return 0;
        if (valorA == null) return 1;
        if (valorB == null) return -1;

        if (
          typeof valorA === "number" &&
          typeof valorB === "number"
        ) {
          return (valorA - valorB) * sinal;
        }

        return (
          String(valorA).localeCompare(String(valorB), "pt-BR", {
            sensitivity: "base",
            numeric: true,
          }) * sinal
        );
      });
    }

    return resultado;
  }, [rows, busca, filtros, ordenacao, direcao, search, filters]);

  const total = rowsProcessadas.length;
  const ultimaPagina = Math.max(0, Math.ceil(total / linhasPorPagina) - 1);

  // Se a lista encolher (ex.: depois de uma exclusão), volta para a última página.
  useEffect(() => {
    if (pagina > ultimaPagina) setPagina(ultimaPagina);
  }, [pagina, ultimaPagina]);

  const paginaAtual = Math.min(pagina, ultimaPagina);

  const rowsDaPagina = useMemo(
    () =>
      rowsProcessadas.slice(
        paginaAtual * linhasPorPagina,
        paginaAtual * linhasPorPagina + linhasPorPagina
      ),
    [rowsProcessadas, paginaAtual, linhasPorPagina]
  );

  const mensagemVazia =
    temCriterio && rows.length > 0
      ? "Nenhum resultado para a busca ou os filtros escolhidos."
      : emptyMessage;

  const mostrarBarra =
    search?.enabled || filters.length > 0 || sortOptions.length > 0;

  return (
    <Paper
      elevation={0}
      sx={{
        border: "1px solid #E2E8F0",
        borderRadius: 3,
        overflow: "hidden",
      }}
    >
      <PageHeader
        titulo={titulo}
        descricao={descricao}
        textoBotao={textoBotao}
        onClick={onClick}
        mb={0}
      />

      {mostrarBarra && (
        <Box
          sx={{
            display: "flex",
            gap: 1,
            flexWrap: "wrap",
            alignItems: "center",
            p: 1.5,
            borderBottom: "1px solid #E2E8F0",
          }}
        >
          {search?.enabled && (
            <TextField
              value={busca}
              onChange={(event) => alterarBusca(event.target.value)}
              placeholder={search.placeholder || "Buscar..."}
              size="small"
              sx={{ minWidth: 220, flex: 1 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon sx={{ color: "#64748B" }} />
                    </InputAdornment>
                  ),
                  endAdornment: temBusca ? (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        aria-label="Limpar busca"
                        onClick={() => alterarBusca("")}
                      >
                        <CloseRoundedIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                },
              }}
            />
          )}

          {filters.map((filtro) => {
            const ativo =
              filtros[filtro.field] !== undefined &&
              filtros[filtro.field] !== "" &&
              filtros[filtro.field] !== "todos";

            return (
              <FormControl
                key={filtro.field}
                size="small"
                sx={{ minWidth: 150 }}
              >
                <InputLabel>{filtro.label}</InputLabel>

                <Select
                  value={filtros[filtro.field] ?? "todos"}
                  label={filtro.label}
                  onChange={(event) =>
                    alterarFiltro(filtro.field, event.target.value)
                  }
                  sx={
                    ativo
                      ? {
                          backgroundColor: "#EFF6FF",
                          "& .MuiOutlinedInput-notchedOutline": {
                            borderColor: "#2563EB",
                          },
                        }
                      : undefined
                  }
                >
                  {filtro.options.map((option) => (
                    <MenuItem
                      key={String(option.value)}
                      value={option.value}
                    >
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            );
          })}

          {sortOptions.length > 0 && (
            <Box sx={{ display: "flex", alignItems: "center" }}>
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Ordenar por</InputLabel>

                <Select
                  value={ordenacao}
                  label="Ordenar por"
                  onChange={alterarOrdenacao}
                >
                  <MenuItem value="">Padrão</MenuItem>

                  {sortOptions.map((option) => (
                    <MenuItem key={option.field} value={option.field}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {ordenacao && (
                <Tooltip
                  title={
                    direcao === "asc"
                      ? "Crescente (clique para inverter)"
                      : "Decrescente (clique para inverter)"
                  }
                >
                  <IconButton
                    size="small"
                    onClick={alternarDirecao}
                    aria-label="Inverter ordem"
                    sx={{ ml: 0.5 }}
                  >
                    {direcao === "asc" ? (
                      <ArrowUpwardRoundedIcon fontSize="small" />
                    ) : (
                      <ArrowDownwardRoundedIcon fontSize="small" />
                    )}
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          )}

          {temCriterio && (
            <Button
              size="small"
              onClick={limparTudo}
              startIcon={<FilterAltOffRoundedIcon />}
              sx={{ textTransform: "none", whiteSpace: "nowrap" }}
            >
              Limpar
            </Button>
          )}
        </Box>
      )}

      <DataTable
        columns={columns}
        rows={rowsDaPagina}
        loading={loading}
        emptyMessage={mensagemVazia}
      />

      {!loading && total > 0 && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            borderTop: "1px solid #E2E8F0",
            pl: 2,
          }}
        >
          <Typography sx={{ color: "#64748B", fontSize: 13 }}>
            {temCriterio
              ? `${total} de ${rows.length} registros`
              : `${total} ${total === 1 ? "registro" : "registros"}`}
          </Typography>

          <TablePagination
            component="div"
            count={total}
            page={paginaAtual}
            onPageChange={(_, novaPagina) => setPagina(novaPagina)}
            rowsPerPage={linhasPorPagina}
            onRowsPerPageChange={(event) => {
              setLinhasPorPagina(Number(event.target.value));
              setPagina(0);
            }}
            rowsPerPageOptions={OPCOES_POR_PAGINA}
            labelRowsPerPage="Por página:"
            labelDisplayedRows={({ from, to, count }) =>
              `${from}–${to} de ${count}`
            }
            showFirstButton
            showLastButton
          />
        </Box>
      )}
    </Paper>
  );
}
