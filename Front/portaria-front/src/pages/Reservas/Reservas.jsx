import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Chip,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";

import PageTable from "../../components/PageTable";
import { filtrosLocalizacao } from "../../utils/filtrosLocalizacao";
import FormDialog from "../../components/FormDialog";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  buscarReservas,
  buscarEspacos,
  buscarCondominios,
  criarEspaco,
  atualizarEspaco,
  aprovarReserva,
  recusarReserva,
  cancelarReservaPelaEquipe,
} from "../../services/api";
import { formatarApartamento } from "../../utils/perfis";

const SITUACOES = {
  Pendente: { fundo: "#FEF3C7", cor: "#92400E" },
  Aprovada: { fundo: "#DCFCE7", cor: "#166534" },
  Concluída: { fundo: "#DBEAFE", cor: "#1E40AF" },
  Recusada: { fundo: "#FEE2E2", cor: "#991B1B" },
  Cancelada: { fundo: "#E2E8F0", cor: "var(--c-text2)" },
};

function hojeIso() {
  const a = new Date();
  const m = String(a.getMonth() + 1).padStart(2, "0");
  const d = String(a.getDate()).padStart(2, "0");

  return `${a.getFullYear()}-${m}-${d}`;
}

function soData(valor) {
  return valor ? String(valor).slice(0, 10) : "";
}

function formatarData(valor) {
  const d = soData(valor);

  if (!d) return "—";

  const [ano, mes, dia] = d.split("-");

  return `${dia}/${mes}/${ano}`;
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

const espacoInicial = () => ({
  id: null,
  condominioId: "",
  nome: "",
  capacidade: "",
  regras: "",
  horaAbertura: "08:00",
  horaFechamento: "22:00",
  antecedenciaMinimaHoras: 0,
  ativo: true,
});

export default function Reservas() {
  const { isSuperAdmin, isPorteiro } = useAuth();

  const [aba, setAba] = useState(0);

  const [reservas, setReservas] = useState([]);
  const [espacos, setEspacos] = useState([]);
  const [condominios, setCondominios] = useState([]);

  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [espacoForm, setEspacoForm] = useState(null);

  // { reserva, acao: "recusar" | "cancelar" } — pede o motivo.
  const [motivoDialog, setMotivoDialog] = useState(null);
  const [motivo, setMotivo] = useState("");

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

      const [listaReservas, listaEspacos, listaCondominios] = await Promise.all([
        buscarReservas(),
        buscarEspacos(),
        isSuperAdmin ? buscarCondominios() : Promise.resolve([]),
      ]);

      setReservas(Array.isArray(listaReservas) ? listaReservas : []);
      setEspacos(Array.isArray(listaEspacos) ? listaEspacos : []);
      setCondominios(Array.isArray(listaCondominios) ? listaCondominios : []);
    } catch (error) {
      console.error(error);
      mostrarMensagem(error.message || "Erro ao carregar as reservas.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hoje = hojeIso();

  const rows = useMemo(
    () =>
      reservas.map((x) => ({
        ...x,
        apartamento: formatarApartamento(x.bloco, x.numeroApartamento, x.tipoUnidade),
        dataTexto: formatarData(x.data),
        horario: `${x.horaInicio} – ${x.horaFim}`,
        ordem: `${soData(x.data)} ${x.horaInicio}`,
      })),
    [reservas]
  );

  const resumo = useMemo(
    () => ({
      pendentes: reservas.filter((x) => x.situacao === "Pendente").length,
      hoje: reservas.filter(
        (x) => x.situacao === "Aprovada" && soData(x.data) === hoje
      ).length,
      proximas: reservas.filter(
        (x) => x.situacao === "Aprovada" && soData(x.data) > hoje
      ).length,
    }),
    [reservas, hoje]
  );

  function atualizarReserva(item) {
    setReservas((atual) => atual.map((x) => (x.id === item.id ? item : x)));
  }

  async function aprovar(reserva) {
    try {
      atualizarReserva(await aprovarReserva(reserva.id));
      mostrarMensagem(`Reserva de ${reserva.espacoNome} aprovada.`);
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao aprovar.", "error");
    }
  }

  function pedirMotivo(reserva, acao) {
    setMotivo("");
    setMotivoDialog({ reserva, acao });
  }

  async function confirmarMotivo() {
    const { reserva, acao } = motivoDialog;

    try {
      setSalvando(true);

      const atualizada =
        acao === "recusar"
          ? await recusarReserva(reserva.id, motivo)
          : await cancelarReservaPelaEquipe(reserva.id, motivo);

      atualizarReserva(atualizada);
      setMotivoDialog(null);
      mostrarMensagem(
        acao === "recusar" ? "Reserva recusada." : "Reserva cancelada."
      );
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao salvar.", "error");
    } finally {
      setSalvando(false);
    }
  }

  function abrirEspaco(espaco) {
    setEspacoForm(
      espaco
        ? {
            id: espaco.id,
            condominioId: espaco.condominioId,
            nome: espaco.nome,
            capacidade: espaco.capacidade ?? "",
            regras: espaco.regras ?? "",
            horaAbertura: espaco.horaAbertura,
            horaFechamento: espaco.horaFechamento,
            antecedenciaMinimaHoras: espaco.antecedenciaMinimaHoras,
            ativo: espaco.ativo,
          }
        : espacoInicial()
    );
  }

  async function salvarEspaco() {
    if (isSuperAdmin && !espacoForm.id && !espacoForm.condominioId) {
      mostrarMensagem("Escolha o condomínio.", "error");
      return;
    }

    try {
      setSalvando(true);

      const salvo = espacoForm.id
        ? await atualizarEspaco(espacoForm.id, espacoForm)
        : await criarEspaco(espacoForm);

      setEspacos((atual) =>
        espacoForm.id
          ? atual.map((x) => (x.id === salvo.id ? salvo : x))
          : [...atual, salvo]
      );

      setEspacoForm(null);
      mostrarMensagem(`Espaço ${salvo.nome} salvo.`);
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao salvar o espaço.", "error");
    } finally {
      setSalvando(false);
    }
  }

  const colunasReservas = [
    { field: "espacoNome", label: "Espaço" },
    { field: "dataTexto", label: "Data" },
    { field: "horario", label: "Horário" },
    { field: "apartamento", label: "Unidade" },
    { field: "nomeMorador", label: "Morador" },
    ...(isSuperAdmin ? [{ field: "condominioNome", label: "Condomínio" }] : []),
    {
      field: "situacao",
      label: "Situação",
      render: (row) => {
        const s = SITUACOES[row.situacao] ?? SITUACOES.Pendente;

        return (
          <Tooltip title={row.motivo || row.observacao || ""}>
            <Chip
              size="small"
              label={row.situacao}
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
        const pendente = row.situacao === "Pendente";
        const ativa = pendente || row.situacao === "Aprovada";

        return (
          <Box sx={{ display: "flex", gap: 0.5 }}>
            <Tooltip title={pendente ? "Aprovar" : ""}>
              <span>
                <IconButton
                  size="small"
                  disabled={!pendente}
                  onClick={() => aprovar(row)}
                >
                  <CheckRoundedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title={pendente ? "Recusar" : ""}>
              <span>
                <IconButton
                  size="small"
                  disabled={!pendente}
                  onClick={() => pedirMotivo(row, "recusar")}
                >
                  <CloseRoundedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title={ativa ? "Cancelar reserva" : ""}>
              <span>
                <IconButton
                  size="small"
                  disabled={!ativa}
                  onClick={() => pedirMotivo(row, "cancelar")}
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

  const colunasEspacos = [
    { field: "nome", label: "Espaço" },
    {
      field: "capacidade",
      label: "Capacidade",
      render: (row) => (row.capacidade ? `${row.capacidade} pessoas` : "—"),
    },
    {
      field: "horarioTexto",
      label: "Horário",
      render: (row) => `${row.horaAbertura} – ${row.horaFechamento}`,
    },
    {
      field: "antecedenciaTexto",
      label: "Antecedência mínima",
      render: (row) =>
        row.antecedenciaMinimaHoras ? `${row.antecedenciaMinimaHoras} h` : "—",
    },
    ...(isSuperAdmin ? [{ field: "condominioNome", label: "Condomínio" }] : []),
    {
      field: "situacao",
      label: "Situação",
      render: (row) => (
        <Chip
          size="small"
          label={row.ativo ? "Ativo" : "Inativo"}
          sx={{
            fontWeight: 600,
            backgroundColor: row.ativo ? "#DCFCE7" : "#E2E8F0",
            color: row.ativo ? "#166534" : "var(--c-text2)",
          }}
        />
      ),
    },
    ...(isPorteiro
      ? []
      : [
          {
            field: "acoes",
            label: "Ações",
            render: (row) => (
              <Tooltip title="Editar">
                <IconButton size="small" onClick={() => abrirEspaco(row)}>
                  <EditRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            ),
          },
        ]),
  ];

  const espacosRows = useMemo(
    () =>
      espacos.map((x) => ({
        ...x,
        situacao: x.ativo ? "Ativo" : "Inativo",
      })),
    [espacos]
  );

  const setCampo = (campo) => (e) =>
    setEspacoForm((f) => ({ ...f, [campo]: e.target.value }));

  return (
    <Box>
      <Tabs
        value={aba}
        onChange={(_, v) => setAba(v)}
        sx={{ mb: 2, borderBottom: "1px solid var(--c-border)" }}
      >
        <Tab label="Reservas" sx={{ textTransform: "none", fontWeight: 600 }} />
        <Tab label="Espaços" sx={{ textTransform: "none", fontWeight: 600 }} />
      </Tabs>

      {aba === 0 && (
        <>
          <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
            <Indicador titulo="Aguardando decisão" valor={resumo.pendentes} cor="#92400E" />
            <Indicador titulo="Aprovadas para hoje" valor={resumo.hoje} cor="#166534" />
            <Indicador titulo="Próximas reservas" valor={resumo.proximas} cor="#1D4ED8" />
          </Box>

          <PageTable
            titulo="Reservas de áreas comuns"
            descricao="Pedidos feitos pelos moradores no aplicativo. Aprove, recuse ou cancele; o morador é avisado."
            columns={colunasReservas}
            rows={rows}
            loading={loading}
            emptyMessage="Nenhuma reserva nos últimos 30 dias."
            search={{
              enabled: true,
              placeholder: "Buscar espaço, morador ou unidade...",
              fields: ["espacoNome", "nomeMorador", "apartamento"],
            }}
            filters={[
              ...filtrosLocalizacao(rows, {
                superAdmin: isSuperAdmin,
                condominio: "condominioNome",
              }),
              {
                field: "situacao",
                label: "Situação",
                options: [
                  { value: "todos", label: "Todas" },
                  ...Object.keys(SITUACOES).map((s) => ({ value: s, label: s })),
                ],
              },
            ]}
            sortOptions={[
              { field: "ordem", label: "Data" },
              { field: "espacoNome", label: "Espaço" },
            ]}
            rowsPerPage={10}
          />
        </>
      )}

      {aba === 1 && (
        <PageTable
          titulo="Espaços"
          descricao="Áreas comuns que os moradores podem reservar pelo aplicativo."
          textoBotao={isPorteiro ? undefined : "Novo espaço"}
          onClick={() => abrirEspaco(null)}
          columns={colunasEspacos}
          rows={espacosRows}
          loading={loading}
          emptyMessage="Nenhum espaço cadastrado."
          search={{
            enabled: true,
            placeholder: "Buscar espaço...",
            fields: ["nome"],
          }}
          sortOptions={[{ field: "nome", label: "Nome" }]}
          rowsPerPage={10}
        />
      )}

      <FormDialog
        open={Boolean(espacoForm)}
        title={espacoForm?.id ? "Editar espaço" : "Novo espaço"}
        onClose={() => setEspacoForm(null)}
        onSubmit={salvarEspaco}
        loading={salvando}
      >
        {espacoForm && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            {isSuperAdmin && !espacoForm.id && (
              <TextField
                select
                label="Condomínio"
                value={espacoForm.condominioId}
                onChange={setCampo("condominioId")}
              >
                {condominios.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.nome}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <Box sx={{ display: "flex", gap: 2 }}>
              <TextField
                fullWidth
                label="Nome (ex.: Churrasqueira)"
                value={espacoForm.nome}
                onChange={setCampo("nome")}
                slotProps={{ htmlInput: { maxLength: 100 } }}
              />

              <TextField
                type="number"
                label="Capacidade"
                value={espacoForm.capacidade}
                onChange={setCampo("capacidade")}
                sx={{ width: 150 }}
                slotProps={{ htmlInput: { min: 1 } }}
              />
            </Box>

            <Box sx={{ display: "flex", gap: 2 }}>
              <TextField
                fullWidth
                type="time"
                label="Abre às"
                value={espacoForm.horaAbertura}
                onChange={setCampo("horaAbertura")}
                slotProps={{ inputLabel: { shrink: true } }}
              />

              <TextField
                fullWidth
                type="time"
                label="Fecha às"
                value={espacoForm.horaFechamento}
                onChange={setCampo("horaFechamento")}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Box>

            <TextField
              type="number"
              label="Antecedência mínima (horas)"
              helperText="Quanto tempo antes o morador precisa pedir. 0 = sem mínimo."
              value={espacoForm.antecedenciaMinimaHoras}
              onChange={setCampo("antecedenciaMinimaHoras")}
              slotProps={{ htmlInput: { min: 0 } }}
            />

            <TextField
              multiline
              minRows={3}
              label="Regras de uso"
              value={espacoForm.regras}
              onChange={setCampo("regras")}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />

            <FormControlLabel
              control={
                <Switch
                  checked={espacoForm.ativo}
                  onChange={(e) =>
                    setEspacoForm((f) => ({ ...f, ativo: e.target.checked }))
                  }
                />
              }
              label="Disponível para reserva"
            />
          </Box>
        )}
      </FormDialog>

      <FormDialog
        open={Boolean(motivoDialog)}
        title={
          motivoDialog?.acao === "recusar" ? "Recusar reserva" : "Cancelar reserva"
        }
        onClose={() => setMotivoDialog(null)}
        onSubmit={confirmarMotivo}
        loading={salvando}
        submitText="Confirmar"
      >
        <TextField
          fullWidth
          multiline
          minRows={2}
          label="Motivo (o morador vai ver)"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 200 } }}
        />
      </FormDialog>

      <AppSnackbar
        open={snackbar.open}
        message={snackbar.message}
        severity={snackbar.severity}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      />
    </Box>
  );
}
