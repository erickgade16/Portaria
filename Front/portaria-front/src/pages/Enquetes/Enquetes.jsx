import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Chip,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import StopCircleRoundedIcon from "@mui/icons-material/StopCircleRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import PageTable from "../../components/PageTable";
import { filtrosLocalizacao } from "../../utils/filtrosLocalizacao";
import FormDialog from "../../components/FormDialog";
import ConfirmDialog from "../../components/ConfirmDialog";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  buscarEnquetes,
  buscarCondominios,
  criarEnquete,
  encerrarEnquete,
} from "../../services/api";

const SITUACOES = {
  Aberta: { fundo: "#DCFCE7", cor: "#166534" },
  Encerrada: { fundo: "#E2E8F0", cor: "var(--c-text2)" },
};

function hojeIso() {
  const a = new Date();
  const m = String(a.getMonth() + 1).padStart(2, "0");
  const d = String(a.getDate()).padStart(2, "0");

  return `${a.getFullYear()}-${m}-${d}`;
}

function formatarData(valor) {
  const d = valor ? String(valor).slice(0, 10) : "";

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

const formularioInicial = () => ({
  condominioId: "",
  titulo: "",
  descricao: "",
  prazo: hojeIso(),
  resultadoVisivelMoradores: false,
  opcoes: ["", ""],
});

export default function Enquetes() {
  const { isSuperAdmin, isPorteiro } = useAuth();

  const [itens, setItens] = useState([]);
  const [condominios, setCondominios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [formulario, setFormulario] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [encerrando, setEncerrando] = useState(null);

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

      const [lista, conds] = await Promise.all([
        buscarEnquetes(),
        isSuperAdmin ? buscarCondominios() : Promise.resolve([]),
      ]);

      setItens(Array.isArray(lista) ? lista : []);
      setCondominios(Array.isArray(conds) ? conds : []);
    } catch (error) {
      console.error(error);
      mostrarMensagem(error.message || "Erro ao carregar as enquetes.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = useMemo(
    () =>
      itens.map((x) => ({
        ...x,
        prazoTexto: formatarData(x.prazo),
        participacao: `${x.totalVotos ?? 0} de ${x.totalUnidades}`,
      })),
    [itens]
  );

  const resumo = useMemo(
    () => ({
      abertas: itens.filter((x) => x.situacao === "Aberta").length,
      encerradas: itens.filter((x) => x.situacao === "Encerrada").length,
      votos: itens.reduce((soma, x) => soma + (x.totalVotos ?? 0), 0),
    }),
    [itens]
  );

  function atualizarItem(item) {
    setItens((atual) => atual.map((x) => (x.id === item.id ? item : x)));
  }

  function setOpcao(indice, valor) {
    setFormulario((f) => ({
      ...f,
      opcoes: f.opcoes.map((o, i) => (i === indice ? valor : o)),
    }));
  }

  async function salvar() {
    if (isSuperAdmin && !formulario.condominioId) {
      mostrarMensagem("Escolha o condomínio.", "error");
      return;
    }

    try {
      setSalvando(true);

      const criada = await criarEnquete(formulario);

      setItens((atual) => [criada, ...atual]);
      setFormulario(null);
      mostrarMensagem("Enquete criada. Os moradores foram avisados.");
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao criar a enquete.", "error");
    } finally {
      setSalvando(false);
    }
  }

  async function confirmarEncerramento() {
    try {
      setSalvando(true);

      atualizarItem(await encerrarEnquete(encerrando.id));
      mostrarMensagem("Enquete encerrada.");
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao encerrar.", "error");
    } finally {
      setSalvando(false);
      setEncerrando(null);
    }
  }

  const columns = [
    { field: "titulo", label: "Enquete" },
    { field: "prazoTexto", label: "Prazo" },
    { field: "participacao", label: "Votos (unidades)" },
    ...(isSuperAdmin ? [{ field: "condominioNome", label: "Condomínio" }] : []),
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
        <Box sx={{ display: "flex", gap: 0.5 }}>
          <Tooltip title="Ver resultado">
            <IconButton size="small" onClick={() => setResultado(row)}>
              <BarChartRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {!isPorteiro && (
            <Tooltip title={row.situacao === "Aberta" ? "Encerrar agora" : ""}>
              <span>
                <IconButton
                  size="small"
                  disabled={row.situacao !== "Aberta"}
                  onClick={() => setEncerrando(row)}
                >
                  <StopCircleRoundedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          )}
        </Box>
      ),
    },
  ];

  const setCampo = (campo) => (e) =>
    setFormulario((f) => ({ ...f, [campo]: e.target.value }));

  return (
    <Box>
      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Indicador titulo="Em votação" valor={resumo.abertas} cor="#166534" />
        <Indicador titulo="Encerradas" valor={resumo.encerradas} />
        <Indicador titulo="Votos recebidos" valor={resumo.votos} cor="#1D4ED8" />
      </Box>

      <PageTable
        titulo="Enquetes e votações"
        descricao="Crie uma enquete e os moradores votam pelo aplicativo. Cada unidade tem um voto."
        textoBotao={isPorteiro ? undefined : "Nova enquete"}
        onClick={() => setFormulario(formularioInicial())}
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage="Nenhuma enquete criada."
        search={{
          enabled: true,
          placeholder: "Buscar enquete...",
          fields: ["titulo"],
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
              { value: "Aberta", label: "Em votação" },
              { value: "Encerrada", label: "Encerrada" },
            ],
          },
        ]}
        sortOptions={[
          { field: "prazo", label: "Prazo" },
          { field: "titulo", label: "Título" },
        ]}
        rowsPerPage={10}
      />

      <FormDialog
        open={Boolean(formulario)}
        title="Nova enquete"
        onClose={() => setFormulario(null)}
        onSubmit={salvar}
        loading={salvando}
        submitText="Criar enquete"
      >
        {formulario && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            {isSuperAdmin && (
              <TextField
                select
                label="Condomínio"
                value={formulario.condominioId}
                onChange={setCampo("condominioId")}
              >
                {condominios.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.nome}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              label="Pergunta"
              value={formulario.titulo}
              onChange={setCampo("titulo")}
              slotProps={{ htmlInput: { maxLength: 120 } }}
            />

            <TextField
              multiline
              minRows={2}
              label="Detalhes (opcional)"
              value={formulario.descricao}
              onChange={setCampo("descricao")}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />

            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              <Typography sx={{ fontWeight: 600, color: "var(--c-text)" }}>
                Opções de voto
              </Typography>

              {formulario.opcoes.map((opcao, i) => (
                <Box key={i} sx={{ display: "flex", gap: 1 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label={`Opção ${i + 1}`}
                    value={opcao}
                    onChange={(e) => setOpcao(i, e.target.value)}
                    slotProps={{ htmlInput: { maxLength: 100 } }}
                  />

                  <IconButton
                    disabled={formulario.opcoes.length <= 2}
                    onClick={() =>
                      setFormulario((f) => ({
                        ...f,
                        opcoes: f.opcoes.filter((_, j) => j !== i),
                      }))
                    }
                  >
                    <CloseRoundedIcon fontSize="small" />
                  </IconButton>
                </Box>
              ))}

              {formulario.opcoes.length < 10 && (
                <Box>
                  <Chip
                    icon={<AddRoundedIcon />}
                    label="Adicionar opção"
                    onClick={() =>
                      setFormulario((f) => ({ ...f, opcoes: [...f.opcoes, ""] }))
                    }
                    variant="outlined"
                  />
                </Box>
              )}
            </Box>

            <TextField
              type="date"
              label="Votação até"
              value={formulario.prazo}
              onChange={setCampo("prazo")}
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { min: hojeIso() },
              }}
            />

            <FormControlLabel
              control={
                <Switch
                  checked={formulario.resultadoVisivelMoradores}
                  onChange={(e) =>
                    setFormulario((f) => ({
                      ...f,
                      resultadoVisivelMoradores: e.target.checked,
                    }))
                  }
                />
              }
              label="Moradores podem ver o resultado"
            />
          </Box>
        )}
      </FormDialog>

      <FormDialog
        open={Boolean(resultado)}
        title={resultado?.titulo ?? "Resultado"}
        onClose={() => setResultado(null)}
        onSubmit={() => setResultado(null)}
        submitText="Fechar"
      >
        {resultado && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {resultado.descricao && (
              <Typography sx={{ color: "var(--c-muted)" }}>
                {resultado.descricao}
              </Typography>
            )}

            <Typography sx={{ fontSize: 13, color: "var(--c-muted)" }}>
              {resultado.totalVotos} de {resultado.totalUnidades} unidades
              votaram · prazo {formatarData(resultado.prazo)} ·{" "}
              {resultado.situacao === "Aberta" ? "em votação" : "encerrada"}
            </Typography>

            {resultado.opcoes.map((o) => (
              <Box key={o.id}>
                <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                  <Typography sx={{ fontWeight: 600, color: "var(--c-text)" }}>
                    {o.texto}
                  </Typography>
                  <Typography sx={{ color: "var(--c-muted)", fontSize: 14 }}>
                    {o.votos} ({o.percentual}%)
                  </Typography>
                </Box>

                <Box
                  sx={{
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: "var(--c-subtle)",
                    overflow: "hidden",
                  }}
                >
                  <Box
                    sx={{
                      height: "100%",
                      width: `${o.percentual}%`,
                      backgroundColor: "#2563EB",
                      borderRadius: 5,
                    }}
                  />
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </FormDialog>

      <ConfirmDialog
        open={Boolean(encerrando)}
        title="Encerrar enquete"
        message={`Encerrar "${encerrando?.titulo ?? ""}" agora? Os moradores não poderão mais votar.`}
        onClose={() => setEncerrando(null)}
        onConfirm={confirmarEncerramento}
        loading={salvando}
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
