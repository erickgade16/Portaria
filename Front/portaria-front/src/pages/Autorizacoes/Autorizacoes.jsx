import { useEffect, useMemo, useState } from "react";

import {
  Autocomplete,
  Box,
  Chip,
  IconButton,
  MenuItem,
  Paper,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";

import PageTable from "../../components/PageTable";
import { filtrosLocalizacao } from "../../utils/filtrosLocalizacao";
import FormDialog from "../../components/FormDialog";
import ConfirmDialog from "../../components/ConfirmDialog";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  buscarAutorizacoes,
  buscarUsuarios,
  criarAutorizacao,
  registrarEntradaAutorizacao,
  cancelarAutorizacao,
} from "../../services/api";
import { formatarApartamento, formatarDataHora } from "../../utils/perfis";

const TIPOS = [
  { value: 1, label: "Visita" },
  { value: 2, label: "Prestador de serviço" },
  { value: 3, label: "Entregador" },
  { value: 4, label: "Outro" },
];

const SITUACOES = {
  Aguardando: { fundo: "#DBEAFE", cor: "#1E40AF", texto: "Aguardando" },
  Entrou: { fundo: "#DCFCE7", cor: "#166534", texto: "Entrou" },
  Cancelada: { fundo: "#E2E8F0", cor: "var(--c-text2)", texto: "Cancelada" },
  Vencida: { fundo: "#FEF3C7", cor: "#92400E", texto: "Vencida" },
};

function hojeIso() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");

  return `${agora.getFullYear()}-${mes}-${dia}`;
}

// A API manda datas como "2026-11-23T00:00:00": usa só a parte da data.
function soData(valor) {
  return valor ? String(valor).slice(0, 10) : "";
}

function formatarData(valor) {
  const d = soData(valor);

  if (!d) return "—";

  const [ano, mes, dia] = d.split("-");

  return `${dia}/${mes}/${ano}`;
}

function formatarValidade(item) {
  const de = soData(item.validaDe);
  const ate = soData(item.validaAte);

  return de === ate
    ? formatarData(de)
    : `${formatarData(de)} a ${formatarData(ate)}`;
}

function nomeDoTipo(tipo) {
  return TIPOS.find((t) => t.value === Number(tipo))?.label ?? "—";
}

function Indicador({ titulo, valor, cor = "var(--c-text)" }) {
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
    </Paper>
  );
}

const formularioInicial = () => ({
  morador: null,
  nomeVisitante: "",
  documento: "",
  tipo: 1,
  validaDe: hojeIso(),
  validaAte: hojeIso(),
  observacao: "",
});

// Soma dias a uma data "aaaa-mm-dd" sem mexer no fuso.
function somarDias(iso, dias) {
  const [ano, mes, dia] = String(iso).split("-").map(Number);
  const data = new Date(ano, mes - 1, dia + dias);
  const dd = String(data.getDate()).padStart(2, "0");
  const mm = String(data.getMonth() + 1).padStart(2, "0");

  return `${data.getFullYear()}-${mm}-${dd}`;
}

export default function Autorizacoes() {
  const { isSuperAdmin } = useAuth();

  const [itens, setItens] = useState([]);
  const [moradores, setMoradores] = useState([]);

  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [modalAberto, setModalAberto] = useState(false);
  const [formulario, setFormulario] = useState(formularioInicial());

  const [cancelando, setCancelando] = useState(null);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  function mostrarMensagem(message, severity = "success") {
    setSnackbar({ open: true, message, severity });
  }

  async function carregar() {
    try {
      setLoading(true);

      const [autorizacoes, usuarios] = await Promise.all([
        buscarAutorizacoes(),
        buscarUsuarios({ perfil: 4, ativo: true }),
      ]);

      setItens(Array.isArray(autorizacoes) ? autorizacoes : []);
      setMoradores(Array.isArray(usuarios) ? usuarios : []);
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error.message || "Erro ao carregar as autorizações.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const opcoesMoradores = useMemo(
    () =>
      moradores
        .filter((m) => m.apartamentoId)
        .map((m) => ({
          ...m,
          rotulo: `${formatarApartamento(m.bloco, m.numeroApartamento, m.tipoUnidade)} — ${m.nome}`,
        }))
        .sort((a, b) =>
          a.rotulo.localeCompare(b.rotulo, "pt-BR", { numeric: true })
        ),
    [moradores]
  );

  const rows = useMemo(
    () =>
      itens.map((x) => ({
        ...x,
        apartamento: formatarApartamento(x.bloco, x.numeroApartamento, x.tipoUnidade),
        tipoTexto: nomeDoTipo(x.tipo),
        validade: formatarValidade(x),
      })),
    [itens]
  );

  const hoje = hojeIso();

  const resumo = useMemo(() => {
    const aguardando = itens.filter((x) => x.situacao === "Aguardando");

    return {
      esperadosHoje: aguardando.filter(
        (x) => soData(x.validaDe) <= hoje && soData(x.validaAte) >= hoje
      ).length,
      futuras: aguardando.filter((x) => soData(x.validaDe) > hoje).length,
      entraramHoje: itens.filter(
        (x) =>
          x.situacao === "Entrou" &&
          x.dataEntrada &&
          new Date(`${String(x.dataEntrada).replace(/Z?$/, "Z")}`)
            .toLocaleDateString("sv-SE") === hoje
      ).length,
      vencidas: itens.filter((x) => x.situacao === "Vencida").length,
    };
  }, [itens, hoje]);

  function atualizarItem(item) {
    setItens((atual) => atual.map((x) => (x.id === item.id ? item : x)));
  }

  function abrirNova() {
    setFormulario(formularioInicial());
    setModalAberto(true);
  }

  async function salvar() {
    if (!formulario.morador) {
      mostrarMensagem("Escolha o morador que autorizou.", "error");
      return;
    }

    try {
      setSalvando(true);

      const nova = await criarAutorizacao({
        ...formulario,
        moradorId: formulario.morador.id,
      });

      setItens((atual) => [nova, ...atual]);
      setModalAberto(false);
      mostrarMensagem(
        `Autorização de ${nova.nomeVisitante || "visitante"} registrada.`
      );
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao registrar a autorização.", "error");
    } finally {
      setSalvando(false);
    }
  }

  async function registrarEntrada(item) {
    try {
      atualizarItem(await registrarEntradaAutorizacao(item.id));
      mostrarMensagem(
        `Entrada de ${item.nomeVisitante} registrada às ${new Date().toLocaleTimeString(
          "pt-BR",
          { hour: "2-digit", minute: "2-digit" }
        )}.`
      );
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao registrar a entrada.", "error");
    }
  }

  async function confirmarCancelamento() {
    const item = cancelando;

    try {
      atualizarItem(await cancelarAutorizacao(item.id));
      mostrarMensagem(
        `Autorização de ${item.nomeVisitante || "visitante"} cancelada.`
      );
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao cancelar.", "error");
    } finally {
      setCancelando(null);
    }
  }

  const columns = [
    { field: "nomeVisitante", label: "Visitante" },
    { field: "tipoTexto", label: "Tipo" },
    { field: "apartamento", label: "Unidade" },
    { field: "nomeMorador", label: "Autorizado por" },
    { field: "validade", label: "Válida em" },
    ...(isSuperAdmin
      ? [{ field: "condominioNome", label: "Condomínio" }]
      : []),
    {
      field: "situacao",
      label: "Situação",
      render: (row) => {
        const s = SITUACOES[row.situacao] ?? SITUACOES.Aguardando;

        return (
          <Tooltip
            title={
              row.dataEntrada
                ? `Entrada em ${formatarDataHora(row.dataEntrada)}`
                : ""
            }
          >
            <Chip
              size="small"
              label={s.texto}
              sx={{ fontWeight: 600, backgroundColor: s.fundo, color: s.cor }}
            />
          </Tooltip>
        );
      },
    },
    {
      field: "acoes",
      label: "Ações",
      render: (row) => {
        const aguardando = row.situacao === "Aguardando";
        const comecou = soData(row.validaDe) <= hoje;

        return (
          <Box sx={{ display: "flex", gap: 0.5 }}>
            <Tooltip
              title={
                !aguardando
                  ? ""
                  : comecou
                    ? "Registrar entrada"
                    : "Ainda não começou a valer"
              }
            >
              <span>
                <IconButton
                  size="small"
                  disabled={!aguardando || !comecou}
                  onClick={() => registrarEntrada(row)}
                >
                  <LoginRoundedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title={aguardando ? "Cancelar autorização" : ""}>
              <span>
                <IconButton
                  size="small"
                  disabled={!aguardando}
                  onClick={() => setCancelando(row)}
                >
                  <BlockRoundedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        );
      },
    },
  ];

  return (
    <Box>
      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Indicador
          titulo="Esperados hoje"
          valor={resumo.esperadosHoje}
          cor="#1D4ED8"
        />
        <Indicador titulo="Entraram hoje" valor={resumo.entraramHoje} cor="#16A34A" />
        <Indicador titulo="Agendadas" valor={resumo.futuras} />
        <Indicador
          titulo="Vencidas sem uso"
          valor={resumo.vencidas}
          cor={resumo.vencidas > 0 ? "#B45309" : "var(--c-text)"}
        />
      </Box>

      <PageTable
        titulo="Autorização de entrada"
        descricao="O morador avisa a portaria que alguém vai chegar. Registre o pedido e marque a entrada quando a pessoa chegar."
        textoBotao="Nova autorização"
        onClick={abrirNova}
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage="Nenhuma autorização registrada nos últimos 30 dias."
        search={{
          enabled: true,
          placeholder: "Buscar visitante, morador ou apartamento...",
          fields: ["nomeVisitante", "nomeMorador", "apartamento"],
        }}
        filters={[
          ...filtrosLocalizacao(rows, { superAdmin: isSuperAdmin, condominio: "condominioNome" }),
          {
            field: "situacao",
            label: "Situação",
            options: [
              { value: "todos", label: "Todas" },
              { value: "Aguardando", label: "Aguardando" },
              { value: "Entrou", label: "Entrou" },
              { value: "Vencida", label: "Vencida" },
              { value: "Cancelada", label: "Cancelada" },
            ],
          },
          {
            field: "tipoTexto",
            label: "Tipo",
            options: [
              { value: "todos", label: "Todos" },
              ...TIPOS.map((t) => ({ value: t.label, label: t.label })),
            ],
          },
        ]}
        sortOptions={[
          { field: "validade", label: "Validade" },
          { field: "nomeVisitante", label: "Visitante" },
        ]}
        rowsPerPage={10}
      />

      <FormDialog
        open={modalAberto}
        title="Nova autorização de entrada"
        onClose={() => setModalAberto(false)}
        onSubmit={salvar}
        loading={salvando}
        submitText="Registrar"
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <Autocomplete
            options={opcoesMoradores}
            value={formulario.morador}
            onChange={(_, valor) =>
              setFormulario((f) => ({ ...f, morador: valor }))
            }
            getOptionLabel={(o) => o.rotulo}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            noOptionsText="Nenhum morador encontrado"
            renderInput={(params) => (
              <TextField {...params} label="Morador que autorizou" />
            )}
          />

          <Box sx={{ display: "flex", gap: 2 }}>
            <TextField
              fullWidth
              label="Nome do visitante"
              value={formulario.nomeVisitante}
              onChange={(e) =>
                setFormulario((f) => ({ ...f, nomeVisitante: e.target.value }))
              }
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />

            <TextField
              select
              fullWidth
              label="Tipo"
              value={formulario.tipo}
              onChange={(e) =>
                setFormulario((f) => ({ ...f, tipo: e.target.value }))
              }
            >
              {TIPOS.map((t) => (
                <MenuItem key={t.value} value={t.value}>
                  {t.label}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          <TextField
            fullWidth
            label="Documento (opcional)"
            value={formulario.documento}
            onChange={(e) =>
              setFormulario((f) => ({ ...f, documento: e.target.value }))
            }
            slotProps={{ htmlInput: { maxLength: 30 } }}
          />

          <Box sx={{ display: "flex", gap: 2 }}>
            <TextField
              fullWidth
              type="date"
              label="Vale a partir de"
              value={formulario.validaDe}
              onChange={(e) =>
                setFormulario((f) => ({
                  ...f,
                  validaDe: e.target.value,
                  // Mantém a data final igual enquanto o usuário não mexer nela.
                  validaAte:
                    f.validaAte < e.target.value ? e.target.value : f.validaAte,
                }))
              }
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              fullWidth
              type="date"
              label="Até"
              value={formulario.validaAte}
              onChange={(e) =>
                setFormulario((f) => ({ ...f, validaAte: e.target.value }))
              }
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { min: formulario.validaDe },
              }}
            />
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mt: -1 }}>
            <Typography sx={{ fontSize: 13, color: "var(--c-muted)" }}>
              Válida por:
            </Typography>

            {[
              ["Só hoje", 0],
              ["7 dias", 6],
              ["30 dias", 29],
            ].map(([rotulo, dias]) => (
              <Chip
                key={rotulo}
                size="small"
                variant="outlined"
                label={rotulo}
                onClick={() =>
                  setFormulario((f) => ({
                    ...f,
                    validaAte: somarDias(f.validaDe, dias),
                  }))
                }
              />
            ))}
          </Box>

          <TextField
            fullWidth
            multiline
            minRows={2}
            label="Observação (opcional)"
            placeholder="Ex.: vem de carro, placa ABC-1234"
            value={formulario.observacao}
            onChange={(e) =>
              setFormulario((f) => ({ ...f, observacao: e.target.value }))
            }
            slotProps={{ htmlInput: { maxLength: 200 } }}
          />
        </Box>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(cancelando)}
        title="Cancelar autorização"
        message={`Cancelar a autorização de ${cancelando?.nomeVisitante ?? ""}?`}
        confirmText="Cancelar autorização"
        onConfirm={confirmarCancelamento}
        onClose={() => setCancelando(null)}
      />

      <AppSnackbar
        open={snackbar.open}
        message={snackbar.message}
        severity={snackbar.severity}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      />
    </Box>
  );
}
