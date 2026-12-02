import { Fragment, useEffect, useState } from "react";

import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import FilterAltOffRoundedIcon from "@mui/icons-material/FilterAltOffRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import KeyboardArrowUpRoundedIcon from "@mui/icons-material/KeyboardArrowUpRounded";

import PageHeader from "../../components/PageHeader";
import AppSnackbar from "../../components/AppSnackbar";

import {
  buscarAuditoria,
  buscarCondominios,
  buscarOpcoesAuditoria,
} from "../../services/api";
import { obterNomePerfil } from "../../utils/perfis";

const ACOES = {
  Criou: { texto: "Criou", fundo: "#DCFCE7", cor: "#166534" },
  Alterou: { texto: "Alterou", fundo: "#DBEAFE", cor: "#1E40AF" },
  Excluiu: { texto: "Excluiu", fundo: "#FEE2E2", cor: "#991B1B" },
  Login: { texto: "Entrou", fundo: "#E2E8F0", cor: "var(--c-text2)" },
  LoginFalhou: { texto: "Login falhou", fundo: "#FFEDD5", cor: "#9A3412" },
};

const ENTIDADES = {
  Encomenda: "Encomenda",
  Usuario: "Usuário",
  Apartamento: "Apartamento",
  Condominio: "Condomínio",
  Notificacao: "Notificação",
  AvisoMorador: "Aviso ao morador",
  ConfiguracaoCondominio: "Configuração do condomínio",
  AutorizacaoEntrada: "Autorização de entrada",
  SolicitacaoCadastro: "Solicitação de cadastro",
  AssinaturaCondominio: "Assinatura do condomínio",
  PagamentoAssinatura: "Pagamento de assinatura",
  Sessao: "Sessão (login)",
};

const FILTROS_VAZIOS = {
  busca: "",
  usuario: "",
  acao: "",
  entidade: "",
  condominioId: "",
  de: "",
  ate: "",
};

function nomeEntidade(entidade) {
  return ENTIDADES[entidade] ?? entidade;
}

// "DataRecebimento" -> "Data recebimento"
function nomeCampo(campo) {
  const texto = String(campo).replace(/([a-z0-9])([A-Z])/g, "$1 $2");

  return texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase();
}

// A API devolve datas em UTC sem o "Z" no final.
function formatarDataHoraCompleta(valor) {
  if (!valor) return "—";

  const texto = String(valor);
  const temFuso = /Z$|[+-]\d{2}:?\d{2}$/.test(texto);
  const data = new Date(temFuso ? texto : `${texto}Z`);

  if (Number.isNaN(data.getTime())) return "—";

  return data.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function lerDetalhes(texto) {
  if (!texto) return null;

  try {
    const dados = JSON.parse(texto);

    return dados && typeof dados === "object" ? dados : null;
  } catch {
    // Texto cortado por ser grande demais: mostra como veio.
    return { Detalhes: texto };
  }
}

function resumo(item, dados) {
  if (!dados) return "—";

  const campos = Object.keys(dados);

  if (item.acao === "LoginFalhou") {
    return dados.motivo || "Tentativa recusada";
  }

  if (item.acao === "Login") {
    return `Entrada pelo ${String(dados.origem ?? "").toLowerCase() || "sistema"}`;
  }

  if (item.acao === "Alterou") {
    return campos.map(nomeCampo).join(", ");
  }

  return `${campos.length} campo${campos.length === 1 ? "" : "s"}`;
}

function valorTexto(valor) {
  if (valor === null || valor === undefined || valor === "") return "(vazio)";

  return String(valor);
}

function DetalhesDoRegistro({ dados }) {
  if (!dados) {
    return (
      <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
        Sem detalhes para este registro.
      </Typography>
    );
  }

  return (
    <Box sx={{ display: "grid", gap: 0.75 }}>
      {Object.entries(dados).map(([campo, valor]) => (
        <Box
          key={campo}
          sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", fontSize: 13 }}
        >
          <Typography
            component="span"
            sx={{ minWidth: 170, color: "var(--c-muted)", fontSize: 13 }}
          >
            {nomeCampo(campo)}
          </Typography>

          {valor && typeof valor === "object" && "de" in valor ? (
            <Typography component="span" sx={{ fontSize: 13 }}>
              <Box component="span" sx={{ color: "#991B1B" }}>
                {valorTexto(valor.de)}
              </Box>
              {"  →  "}
              <Box component="span" sx={{ color: "#166534", fontWeight: 600 }}>
                {valorTexto(valor.para)}
              </Box>
            </Typography>
          ) : (
            <Typography
              component="span"
              sx={{ fontSize: 13, color: "var(--c-text)" }}
            >
              {valorTexto(valor)}
            </Typography>
          )}
        </Box>
      ))}
    </Box>
  );
}

function LinhaAuditoria({ item, mostrarCondominio }) {
  const [aberta, setAberta] = useState(false);

  const dados = lerDetalhes(item.detalhes);
  const acao = ACOES[item.acao] ?? {
    texto: item.acao,
    fundo: "#E2E8F0",
    cor: "var(--c-text2)",
  };

  return (
    <Fragment>
      <TableRow
        hover
        onClick={() => setAberta((atual) => !atual)}
        sx={{ cursor: "pointer", "& > td": { borderBottom: aberta ? 0 : undefined } }}
      >
        <TableCell sx={{ width: 48, pr: 0 }}>
          <IconButton size="small" aria-label="Ver detalhes">
            {aberta ? (
              <KeyboardArrowUpRoundedIcon />
            ) : (
              <KeyboardArrowDownRoundedIcon />
            )}
          </IconButton>
        </TableCell>

        <TableCell sx={{ whiteSpace: "nowrap" }}>
          {formatarDataHoraCompleta(item.dataHora)}
        </TableCell>

        <TableCell>
          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
            {item.usuarioNome}
          </Typography>

          {item.perfil && (
            <Typography sx={{ fontSize: 12, color: "var(--c-muted)" }}>
              {obterNomePerfil(item.perfil)}
            </Typography>
          )}
        </TableCell>

        {mostrarCondominio && (
          <TableCell>{item.nomeCondominio || "—"}</TableCell>
        )}

        <TableCell>
          <Chip
            size="small"
            label={acao.texto}
            sx={{
              backgroundColor: acao.fundo,
              color: acao.cor,
              fontWeight: 600,
            }}
          />
        </TableCell>

        <TableCell>
          {nomeEntidade(item.entidade)}
          {item.entidadeId && item.entidade !== "Sessao" && (
            <Typography
              component="span"
              sx={{ color: "#94A3B8", fontSize: 13 }}
            >
              {" "}
              #{item.entidadeId}
            </Typography>
          )}
        </TableCell>

        <TableCell sx={{ color: "var(--c-text2)", maxWidth: 280 }}>
          {resumo(item, dados)}
        </TableCell>

        <TableCell sx={{ color: "var(--c-muted)", whiteSpace: "nowrap" }}>
          {item.ip || "—"}
        </TableCell>
      </TableRow>

      <TableRow>
        <TableCell
          colSpan={mostrarCondominio ? 8 : 7}
          sx={{ py: 0, borderBottom: aberta ? undefined : 0 }}
        >
          <Collapse in={aberta} timeout="auto" unmountOnExit>
            <Box
              sx={{
                m: 1.5,
                ml: 6,
                p: 2,
                backgroundColor: "var(--c-subtle)",
                border: "1px solid var(--c-border)",
                borderRadius: 2,
              }}
            >
              <DetalhesDoRegistro dados={dados} />
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </Fragment>
  );
}

export default function Auditoria() {
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS);
  const [pagina, setPagina] = useState(0);
  const [linhasPorPagina, setLinhasPorPagina] = useState(25);

  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const [condominios, setCondominios] = useState([]);
  const [entidades, setEntidades] = useState([]);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Opções dos filtros (carrega uma vez).
  useEffect(() => {
    async function carregarOpcoes() {
      try {
        const [listaCondominios, opcoes] = await Promise.all([
          buscarCondominios(),
          buscarOpcoesAuditoria(),
        ]);

        setCondominios(Array.isArray(listaCondominios) ? listaCondominios : []);
        setEntidades(Array.isArray(opcoes?.entidades) ? opcoes.entidades : []);
      } catch (error) {
        console.error(error);
      }
    }

    carregarOpcoes();
  }, []);

  // Busca no servidor; espera um instante para não consultar a cada letra.
  useEffect(() => {
    let ativo = true;

    const espera = setTimeout(async () => {
      try {
        setLoading(true);

        // "de" e "até" são dias inteiros no horário de quem está olhando.
        const inicio = filtros.de
          ? new Date(`${filtros.de}T00:00:00`).toISOString()
          : "";

        let fim = "";

        if (filtros.ate) {
          const dia = new Date(`${filtros.ate}T00:00:00`);
          dia.setDate(dia.getDate() + 1);
          fim = dia.toISOString();
        }

        const dados = await buscarAuditoria({
          inicio,
          fim,
          busca: filtros.busca,
          usuario: filtros.usuario,
          acao: filtros.acao,
          entidade: filtros.entidade,
          condominioId: filtros.condominioId,
          pagina: pagina + 1,
          tamanhoPagina: linhasPorPagina,
        });

        if (!ativo) return;

        setItens(Array.isArray(dados?.itens) ? dados.itens : []);
        setTotal(dados?.total ?? 0);
      } catch (error) {
        if (!ativo) return;

        console.error(error);
        setSnackbar({
          open: true,
          message: error?.message || "Erro ao carregar a auditoria.",
          severity: "error",
        });
      } finally {
        if (ativo) setLoading(false);
      }
    }, 300);

    return () => {
      ativo = false;
      clearTimeout(espera);
    };
  }, [filtros, pagina, linhasPorPagina]);

  function alterarFiltro(campo, valor) {
    setFiltros((atuais) => ({ ...atuais, [campo]: valor }));
    setPagina(0);
  }

  function limparFiltros() {
    setFiltros(FILTROS_VAZIOS);
    setPagina(0);
  }

  const filtrosAtivos = Object.values(filtros).filter(Boolean).length;

  const destaque = (ativo) =>
    ativo
      ? {
          backgroundColor: "var(--c-soft)",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: "#2563EB" },
        }
      : undefined;

  return (
    <Box>
      <Paper
        elevation={0}
        sx={{
          border: "1px solid var(--c-border)",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <PageHeader
          titulo="Auditoria"
          descricao="Histórico de tudo que foi feito no sistema: quem fez, quando e o que mudou."
          mb={0}
        />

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
          <TextField
            value={filtros.busca}
            onChange={(event) => alterarFiltro("busca", event.target.value)}
            placeholder="Buscar em usuário, registro ou detalhes..."
            size="small"
            sx={{ minWidth: 240, flex: 1 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon sx={{ color: "var(--c-muted)" }} />
                  </InputAdornment>
                ),
                endAdornment: filtros.busca ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label="Limpar busca"
                      onClick={() => alterarFiltro("busca", "")}
                    >
                      <CloseRoundedIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              },
            }}
          />

          <TextField
            value={filtros.usuario}
            onChange={(event) => alterarFiltro("usuario", event.target.value)}
            label="Usuário"
            size="small"
            sx={{ width: 170, ...destaque(!!filtros.usuario) }}
          />

          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Ação</InputLabel>

            <Select
              value={filtros.acao || "todos"}
              label="Ação"
              onChange={(event) =>
                alterarFiltro(
                  "acao",
                  event.target.value === "todos" ? "" : event.target.value
                )
              }
              sx={destaque(!!filtros.acao)}
            >
              <MenuItem value="todos">Todas</MenuItem>
              {Object.entries(ACOES).map(([valor, { texto }]) => (
                <MenuItem key={valor} value={valor}>
                  {texto}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Onde</InputLabel>

            <Select
              value={filtros.entidade || "todos"}
              label="Onde"
              onChange={(event) =>
                alterarFiltro(
                  "entidade",
                  event.target.value === "todos" ? "" : event.target.value
                )
              }
              sx={destaque(!!filtros.entidade)}
            >
              <MenuItem value="todos">Todos</MenuItem>
              {entidades.map((entidade) => (
                <MenuItem key={entidade} value={entidade}>
                  {nomeEntidade(entidade)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 170 }}>
            <InputLabel>Condomínio</InputLabel>

            <Select
              value={filtros.condominioId || "todos"}
              label="Condomínio"
              onChange={(event) =>
                alterarFiltro(
                  "condominioId",
                  event.target.value === "todos" ? "" : event.target.value
                )
              }
              sx={destaque(!!filtros.condominioId)}
            >
              <MenuItem value="todos">Todos</MenuItem>
              {condominios.map((condominio) => (
                <MenuItem key={condominio.id} value={condominio.id}>
                  {condominio.nome}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            type="date"
            label="De"
            size="small"
            value={filtros.de}
            onChange={(event) => alterarFiltro("de", event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ width: 160, ...destaque(!!filtros.de) }}
          />

          <TextField
            type="date"
            label="Até"
            size="small"
            value={filtros.ate}
            onChange={(event) => alterarFiltro("ate", event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ width: 160, ...destaque(!!filtros.ate) }}
          />

          {filtrosAtivos > 0 && (
            <Tooltip title="Limpar filtros">
              <Button
                size="small"
                startIcon={<FilterAltOffRoundedIcon />}
                onClick={limparFiltros}
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                Limpar
              </Button>
            </Tooltip>
          )}
        </Box>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: "var(--c-soft)" }}>
                {[
                  "",
                  "Data e hora",
                  "Usuário",
                  "Condomínio",
                  "Ação",
                  "Onde",
                  "Resumo",
                  "IP",
                ].map((titulo, indice) => (
                  <TableCell
                    key={indice}
                    sx={{ fontWeight: 700, color: "var(--c-text)" }}
                  >
                    {titulo}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 5 }}>
                    <CircularProgress
                      size={28}
                      thickness={4}
                      sx={{ color: "#2563EB" }}
                    />
                  </TableCell>
                </TableRow>
              ) : itens.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">
                      {filtrosAtivos > 0
                        ? "Nenhum registro para os filtros escolhidos."
                        : "Ainda não há registros de auditoria."}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                itens.map((item) => (
                  <LinhaAuditoria
                    key={item.id}
                    item={item}
                    mostrarCondominio
                  />
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={total}
          page={pagina}
          onPageChange={(_, novaPagina) => setPagina(novaPagina)}
          rowsPerPage={linhasPorPagina}
          rowsPerPageOptions={[25, 50, 100]}
          onRowsPerPageChange={(event) => {
            setLinhasPorPagina(Number(event.target.value));
            setPagina(0);
          }}
          labelRowsPerPage="Linhas por página"
          labelDisplayedRows={({ from, to, count }) =>
            `${from}–${to} de ${count}`
          }
        />
      </Paper>

      <AppSnackbar
        open={snackbar.open}
        message={snackbar.message}
        severity={snackbar.severity}
        onClose={() =>
          setSnackbar((anterior) => ({ ...anterior, open: false }))
        }
      />
    </Box>
  );
}
