import { useEffect, useMemo, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Collapse,
  FormControl,
  FormHelperText,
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
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import FilterListRoundedIcon from "@mui/icons-material/FilterListRounded";
import FilterAltOffRoundedIcon from "@mui/icons-material/FilterAltOffRounded";

import PageHeader from "./PageHeader";
import DataTable from "./DataTable";

const OPCOES_POR_PAGINA = [10, 25, 50];

// Filtro com mais opções que isso vira uma lista com busca (digitar para achar).
const OPCOES_ATE_LISTA_SIMPLES = 6;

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

// Decide se uma linha atende a um filtro. Filtros de texto ("modo") comparam
// o texto digitado: "exato" para números (101 não pega 1010) e "contem" para
// nomes (sem diferenciar acento/maiúscula).
function casaFiltro(item, filtro, valorFiltro) {
  const valorItem = obterValor(item, filtro.field);

  if (filtro.modo === "exato") {
    return normalizar(valorItem ?? "") === normalizar(valorFiltro);
  }

  if (filtro.modo === "contem") {
    return normalizar(valorItem ?? "").includes(normalizar(valorFiltro));
  }

  const opcao = (filtro.options ?? []).find(
    (o) => String(o.value) === String(valorFiltro)
  );

  return opcao?.test
    ? opcao.test(valorItem)
    : String(valorItem) === String(valorFiltro);
}

export default function PageTable({
  titulo,
  descricao,
  textoBotao,
  onClick,
  acaoExtra,
  columns,
  rows,
  loading = false,
  emptyMessage = "Nenhum registro encontrado.",
  search,
  filters: todosFiltros = [],
  sortOptions = [],
  rowsPerPage: linhasPorPaginaInicial = OPCOES_POR_PAGINA[0],
}) {
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useState({});

  // Filtros "dependentes" (ex.: Andar só aparece quando o tipo é Apartamento)
  // declaram visivelQuando(filtros); os demais ficam sempre visíveis.
  const filters = useMemo(
    () =>
      todosFiltros.filter(
        (f) => !f.visivelQuando || f.visivelQuando(filtros)
      ),
    [todosFiltros, filtros]
  );
  const [ordenacao, setOrdenacao] = useState("");
  const [direcao, setDirecao] = useState("asc");
  const [pagina, setPagina] = useState(0);
  const [linhasPorPagina, setLinhasPorPagina] = useState(
    linhasPorPaginaInicial
  );

  const [filtrosAbertos, setFiltrosAbertos] = useState(false);

  function filtroEstaAtivo(valor) {
    return valor !== undefined && valor !== "" && valor !== "todos";
  }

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

  // Quantos registros cada opção traria, respeitando a busca e os OUTROS
  // filtros (assim o número já mostra o efeito de combinar filtros).
  const contagens = useMemo(() => {
    if (!filtrosAbertos) return {};

    let base = [...rows];

    if (search?.enabled && busca.trim()) {
      const palavras = normalizar(busca).split(/\s+/).filter(Boolean);

      base = base.filter((item) => {
        const texto = normalizar(
          (search.fields ?? [])
            .map((field) => obterValor(item, field))
            .join(" ")
        );

        return palavras.every((palavra) => texto.includes(palavra));
      });
    }

    const casa = casaFiltro;

    const resultado = {};

    filters.forEach((filtro) => {
      const demais = base.filter((item) =>
        filters.every((outro) => {
          const valor = filtros[outro.field];

          return (
            outro.field === filtro.field ||
            !filtroEstaAtivo(valor) ||
            casa(item, outro, valor)
          );
        })
      );

      resultado[filtro.field] = {};

      (filtro.options ?? [])
        .filter((o) => o.value !== "todos")
        .forEach((o) => {
          resultado[filtro.field][String(o.value)] = demais.filter((item) =>
            casa(item, filtro, o.value)
          ).length;
        });

      resultado[filtro.field].__todos = demais.length;
    });

    return resultado;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtrosAbertos, rows, busca, filtros, filters, search]);

  // Um campo de filtro (usado no painel que abre abaixo da barra).
  function renderFiltro(filtro, valor, aoAlterar) {
    // Filtro de texto digitado (Número, Empresa, Nome da loja...).
    if (filtro.modo) {
      const preenchido = String(valor ?? "").trim() !== "";

      return (
        <TextField
          key={filtro.field}
          size="small"
          fullWidth
          label={filtro.label}
          placeholder={filtro.placeholder}
          value={valor ?? ""}
          onChange={(event) => aoAlterar(event.target.value)}
          helperText={
            preenchido
              ? `Filtrando por: ${valor}`
              : filtro.modo === "exato"
                ? "Digite o número exato"
                : "Digite parte do nome"
          }
          sx={
            preenchido
              ? {
                  "& .MuiOutlinedInput-root": {
                    backgroundColor: "var(--c-soft)",
                  },
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#2563EB",
                  },
                }
              : undefined
          }
        />
      );
    }

    const ativo =
      valor !== undefined && valor !== "" && valor !== "todos";

    const opcoesFiltro = filtro.options.filter(
      (o) => o.value !== "todos"
    );

    const contagem = contagens[filtro.field] ?? {};
    const opcaoAtual = opcoesFiltro.find(
      (o) => String(o.value) === String(valor)
    );
    const textoAjuda = ativo
      ? `Filtrando por: ${opcaoAtual?.label ?? valor}`
      : `${opcoesFiltro.length} ${
          opcoesFiltro.length === 1 ? "opção" : "opções"
        } disponíve${opcoesFiltro.length === 1 ? "l" : "is"}`;

    // Muitos blocos, condomínios, apartamentos...: lista com busca.
    if (
      filtro.searchable ||
      opcoesFiltro.length > OPCOES_ATE_LISTA_SIMPLES
    ) {
      return (
        <Autocomplete
          key={filtro.field}
          size="small"
          fullWidth
          options={opcoesFiltro}
          value={
            ativo
              ? (opcoesFiltro.find(
                  (o) =>
                    String(o.value) === String(valor)
                ) ?? null)
              : null
          }
          onChange={(_, opcao) =>
            aoAlterar(opcao ? opcao.value : "todos")
          }
          getOptionLabel={(o) => String(o.label ?? "")}
          isOptionEqualToValue={(o, v) =>
            String(o.value) === String(v.value)
          }
          getOptionKey={(o) => String(o.value)}
          filterOptions={(opcoes, { inputValue }) => {
            const palavras = normalizar(inputValue)
              .split(/\s+/)
              .filter(Boolean);

            return opcoes.filter((o) => {
              const texto = normalizar(o.label);

              return palavras.every((p) => texto.includes(p));
            });
          }}
          renderOption={(props, o) => {
            const { key, ...demais } = props;
            const qtd = contagem[String(o.value)];

            return (
              <li key={key} {...demais}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    width: "100%",
                    gap: 2,
                    opacity: qtd === 0 ? 0.5 : 1,
                  }}
                >
                  <span>{o.label}</span>
                  <span style={{ color: "var(--c-muted)" }}>{qtd ?? ""}</span>
                </Box>
              </li>
            );
          }}
          noOptionsText="Nada encontrado"
          clearText="Limpar"
          openText="Abrir"
          closeText="Fechar"
          renderInput={(params) => (
            <TextField
              {...params}
              label={filtro.label}
              placeholder="Todos"
              helperText={textoAjuda}
              sx={
                ativo
                  ? {
                      "& .MuiOutlinedInput-root": {
                        backgroundColor: "var(--c-soft)",
                      },
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#2563EB",
                      },
                    }
                  : undefined
              }
            />
          )}
        />
      );
    }

    return (
      <FormControl
        key={filtro.field}
        size="small"
        fullWidth
      >
        <InputLabel>{filtro.label}</InputLabel>

        <Select
          value={valor ?? "todos"}
          label={filtro.label}
          onChange={(event) =>
            aoAlterar(event.target.value)
          }
          sx={
            ativo
              ? {
                  backgroundColor: "var(--c-soft)",
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#2563EB",
                  },
                }
              : undefined
          }
        >
          {filtro.options.map((option) => {
            const qtd =
              option.value === "todos"
                ? contagem.__todos
                : contagem[String(option.value)];

            return (
              <MenuItem
                key={String(option.value)}
                value={option.value}
                sx={{ opacity: qtd === 0 ? 0.5 : 1 }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    width: "100%",
                    gap: 2,
                  }}
                >
                  <span>{option.label}</span>
                  <span style={{ color: "var(--c-muted)" }}>{qtd ?? ""}</span>
                </Box>
              </MenuItem>
            );
          })}
        </Select>
        <FormHelperText>{textoAjuda}</FormHelperText>
      </FormControl>
    );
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

      resultado = resultado.filter((item) =>
        casaFiltro(item, filtro, valorFiltro)
      );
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
        border: "1px solid var(--c-border)",
        borderRadius: 3,
        overflow: "hidden",
      }}
    >
      <PageHeader
        titulo={titulo}
        descricao={descricao}
        textoBotao={textoBotao}
        onClick={onClick}
        acaoExtra={acaoExtra}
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
            borderBottom: "1px solid var(--c-border)",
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
                      <SearchRoundedIcon sx={{ color: "var(--c-muted)" }} />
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

          {filters.length > 0 && (
            <Button
              variant={filtrosAtivos > 0 ? "contained" : "outlined"}
              onClick={() => setFiltrosAbertos((aberto) => !aberto)}
              startIcon={<FilterListRoundedIcon />}
              endIcon={
                filtrosAbertos ? (
                  <ExpandLessRoundedIcon />
                ) : (
                  <ExpandMoreRoundedIcon />
                )
              }
              sx={{ textTransform: "none", whiteSpace: "nowrap" }}
            >
              Filtros{filtrosAtivos > 0 ? ` (${filtrosAtivos})` : ""}
            </Button>
          )}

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

      <Collapse in={filtrosAbertos} unmountOnExit>
        <Box
          sx={{
            p: 2,
            backgroundColor: "var(--c-subtle)",
            borderBottom: "1px solid var(--c-border)",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 1,
              mb: 2,
            }}
          >
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: 14 }}>
                Filtrar por
              </Typography>

              <Typography sx={{ color: "var(--c-muted)", fontSize: 12 }}>
                Os números mostram quantos registros cada opção traz,
                combinando com a busca e com os outros filtros.
              </Typography>
            </Box>

            <Typography sx={{ color: "var(--c-text)", fontSize: 13 }}>
              Mostrando <strong>{total}</strong> de {rows.length} registros
            </Typography>
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "1fr 1fr",
                lg: "1fr 1fr 1fr",
              },
              gap: 2,
            }}
          >
            {filters.map((filtro) => (
              <Box key={filtro.field}>
                {renderFiltro(filtro, filtros[filtro.field], (valor) =>
                  alterarFiltro(filtro.field, valor)
                )}
              </Box>
            ))}
          </Box>

          <Box
            sx={{ display: "flex", justifyContent: "flex-end", gap: 1, mt: 2 }}
          >
            <Button
              size="small"
              disabled={filtrosAtivos === 0}
              onClick={() => {
                setFiltros({});
                setPagina(0);
              }}
              startIcon={<FilterAltOffRoundedIcon />}
              sx={{ textTransform: "none" }}
            >
              Limpar filtros
            </Button>

            <Button
              size="small"
              onClick={() => setFiltrosAbertos(false)}
              sx={{ textTransform: "none" }}
            >
              Fechar
            </Button>
          </Box>
        </Box>
      </Collapse>

      {filtrosAtivos > 0 && !filtrosAbertos && (
        <Box
          sx={{
            display: "flex",
            gap: 1,
            flexWrap: "wrap",
            px: 1.5,
            py: 1,
            borderBottom: "1px solid var(--c-border)",
          }}
        >
          {filters
            .filter((f) => filtroEstaAtivo(filtros[f.field]))
            .map((f) => {
              const opcao = (f.options ?? []).find(
                (o) => String(o.value) === String(filtros[f.field])
              );

              return (
                <Chip
                  key={f.field}
                  size="small"
                  label={`${f.label}: ${opcao?.label ?? filtros[f.field]}`}
                  onDelete={() => alterarFiltro(f.field, "todos")}
                />
              );
            })}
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
            borderTop: "1px solid var(--c-border)",
            pl: 2,
          }}
        >
          <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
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
