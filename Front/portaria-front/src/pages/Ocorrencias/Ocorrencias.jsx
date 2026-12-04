import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Chip,
  IconButton,
  MenuItem,
  Paper,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";

import PageTable from "../../components/PageTable";
import { filtrosLocalizacao } from "../../utils/filtrosLocalizacao";
import FormDialog from "../../components/FormDialog";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  buscarOcorrencias,
  buscarFotoOcorrencia,
  atualizarOcorrencia,
} from "../../services/api";
import { formatarApartamento, formatarDataHora } from "../../utils/perfis";

const STATUS = [
  { value: 1, label: "Aberta" },
  { value: 2, label: "Em andamento" },
  { value: 3, label: "Resolvida" },
];

const SITUACOES = {
  Aberta: { fundo: "#FEE2E2", cor: "#991B1B" },
  "Em andamento": { fundo: "#FEF3C7", cor: "#92400E" },
  Resolvida: { fundo: "#DCFCE7", cor: "#166534" },
};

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

export default function Ocorrencias() {
  const { isSuperAdmin } = useAuth();

  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [aberta, setAberta] = useState(null);
  const [status, setStatus] = useState(1);
  const [resposta, setResposta] = useState("");
  const [foto, setFoto] = useState(null);
  const [carregandoFoto, setCarregandoFoto] = useState(false);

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

      const lista = await buscarOcorrencias();

      setItens(Array.isArray(lista) ? lista : []);
    } catch (error) {
      console.error(error);
      mostrarMensagem(error.message || "Erro ao carregar as ocorrências.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const rows = useMemo(
    () =>
      itens.map((x) => ({
        ...x,
        apartamento: formatarApartamento(x.bloco, x.numeroApartamento, x.tipoUnidade),
      })),
    [itens]
  );

  const resumo = useMemo(
    () => ({
      abertas: itens.filter((x) => x.status === 1).length,
      andamento: itens.filter((x) => x.status === 2).length,
      resolvidas: itens.filter((x) => x.status === 3).length,
    }),
    [itens]
  );

  async function abrir(item) {
    setAberta(item);
    setStatus(item.status);
    setResposta(item.resposta ?? "");
    setFoto(null);

    if (!item.temFoto) return;

    try {
      setCarregandoFoto(true);

      const f = await buscarFotoOcorrencia(item.id);

      setFoto(`data:${f.tipo};base64,${f.base64}`);
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao carregar a foto.", "error");
    } finally {
      setCarregandoFoto(false);
    }
  }

  async function salvar() {
    try {
      setSalvando(true);

      const atualizada = await atualizarOcorrencia(aberta.id, {
        status,
        resposta,
      });

      setItens((atual) =>
        atual.map((x) => (x.id === atualizada.id ? atualizada : x))
      );
      setAberta(null);
      mostrarMensagem("Ocorrência atualizada. O morador foi avisado.");
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao atualizar.", "error");
    } finally {
      setSalvando(false);
    }
  }

  const columns = [
    { field: "titulo", label: "Ocorrência" },
    { field: "apartamento", label: "Unidade" },
    { field: "nomeMorador", label: "Morador" },
    ...(isSuperAdmin ? [{ field: "condominioNome", label: "Condomínio" }] : []),
    {
      field: "dataRegistro",
      label: "Registrada em",
      render: (row) => formatarDataHora(row.dataRegistro),
    },
    {
      field: "situacao",
      label: "Situação",
      render: (row) => {
        const s = SITUACOES[row.situacao] ?? SITUACOES.Aberta;

        return (
          <Chip
            size="small"
            label={row.situacao}
            sx={{ fontWeight: 600, backgroundColor: s.fundo, color: s.cor }}
          />
        );
      },
    },
    {
      field: "acoes",
      label: "Ações",
      render: (row) => (
        <Tooltip title="Ver e atualizar">
          <IconButton size="small" onClick={() => abrir(row)}>
            <VisibilityRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <Box>
      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Indicador titulo="Abertas" valor={resumo.abertas} cor="#991B1B" />
        <Indicador titulo="Em andamento" valor={resumo.andamento} cor="#92400E" />
        <Indicador titulo="Resolvidas" valor={resumo.resolvidas} cor="#166534" />
      </Box>

      <PageTable
        titulo="Ocorrências"
        descricao="Problemas registrados pelos moradores no aplicativo. Atualize o andamento; o morador é avisado a cada mudança."
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage="Nenhuma ocorrência registrada."
        search={{
          enabled: true,
          placeholder: "Buscar ocorrência, morador ou unidade...",
          fields: ["titulo", "nomeMorador", "apartamento"],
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
              ...STATUS.map((s) => ({ value: s.label, label: s.label })),
            ],
          },
        ]}
        sortOptions={[
          { field: "dataRegistro", label: "Data" },
          { field: "titulo", label: "Título" },
        ]}
        rowsPerPage={10}
      />

      <FormDialog
        open={Boolean(aberta)}
        title={aberta?.titulo ?? "Ocorrência"}
        onClose={() => setAberta(null)}
        onSubmit={salvar}
        loading={salvando}
        submitText="Salvar e avisar"
      >
        {aberta && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
              {formatarApartamento(
                aberta.bloco,
                aberta.numeroApartamento,
                aberta.tipoUnidade
              )}{" "}
              · {aberta.nomeMorador} · {formatarDataHora(aberta.dataRegistro)}
            </Typography>

            <Typography sx={{ whiteSpace: "pre-wrap", color: "var(--c-text)" }}>
              {aberta.descricao}
            </Typography>

            {aberta.temFoto && (
              <Box
                sx={{
                  border: "1px solid var(--c-border)",
                  borderRadius: 2,
                  overflow: "hidden",
                  minHeight: 80,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {foto ? (
                  <Box
                    component="img"
                    src={foto}
                    alt="Foto da ocorrência"
                    sx={{ width: "100%", maxHeight: 360, objectFit: "contain" }}
                  />
                ) : (
                  <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
                    {carregandoFoto ? "Carregando foto..." : "Foto indisponível."}
                  </Typography>
                )}
              </Box>
            )}

            <TextField
              select
              label="Situação"
              value={status}
              onChange={(e) => setStatus(Number(e.target.value))}
            >
              {STATUS.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  {s.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              multiline
              minRows={2}
              label="Resposta para o morador (opcional)"
              value={resposta}
              onChange={(e) => setResposta(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
          </Box>
        )}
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
