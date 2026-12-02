import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";

import SendRoundedIcon from "@mui/icons-material/SendRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";

import PageTable from "../../components/PageTable";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import { buscarUsuarios, enviarComunicado } from "../../services/api";
import {
  formatarApartamento,
  formatarTelefone,
  somenteDigitos,
} from "../../utils/perfis";
import { adicionarRodape, useConfiguracao } from "../../utils/configuracao";

const LIMITE_MENSAGEM = 1000;

const MODELOS = [
  {
    nome: "Portaria fecha mais cedo",
    texto:
      "Olá, {nome}! Aviso da portaria: hoje a portaria vai fechar mais cedo. Se você espera encomendas, retire antes do fechamento.",
  },
  {
    nome: "Manutenção programada",
    texto:
      "Olá, {nome}! Aviso do condomínio: haverá manutenção programada. Pedimos desculpas pelo transtorno e agradecemos a compreensão.",
  },
  {
    nome: "Falta de água",
    texto:
      "Olá, {nome}! Aviso do condomínio: haverá interrupção temporária no fornecimento de água. Avisaremos quando for normalizado.",
  },
  {
    nome: "Reunião de moradores",
    texto:
      "Olá, {nome}! Aviso do condomínio: haverá uma reunião de moradores. A data e o horário serão informados pela administração.",
  },
  {
    nome: "Em branco",
    texto: "Olá, {nome}! Aviso do condomínio: ",
  },
];

function Indicador({ titulo, valor, cor, detalhe }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 180,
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
        <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>{detalhe}</Typography>
      )}
    </Paper>
  );
}

export default function Comunicados() {
  const { isSuperAdmin } = useAuth();
  const config = useConfiguracao();

  const [moradores, setMoradores] = useState([]);
  const [loading, setLoading] = useState(false);

  const [mensagem, setMensagem] = useState("");
  const [blocoFiltro, setBlocoFiltro] = useState("todos");
  const [busca, setBusca] = useState("");

  // "todos" = todos os moradores com WhatsApp; "escolher" = seleção manual.
  const [destino, setDestino] = useState("todos");
  const [selecionados, setSelecionados] = useState(() => new Set());
  // id do morador -> { ok: boolean, erro?: string }
  const [resultados, setResultados] = useState({});

  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [simulado, setSimulado] = useState(false);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  function mostrarMensagem(message, severity = "success") {
    setSnackbar({ open: true, message, severity });
  }

  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);

        const data = await buscarUsuarios({ perfil: 4, ativo: true });

        setMoradores(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        mostrarMensagem(
          error?.message || "Erro ao carregar os moradores.",
          "error"
        );
      } finally {
        setLoading(false);
      }
    }

    carregar();
  }, []);

  const textoPronto = mensagem.trim().length >= 5;

  const todos = useMemo(
    () =>
      moradores
        .filter((m) => m.apartamentoId)
        .map((m) => ({
          ...m,
          apartamento: formatarApartamento(m.bloco, m.numeroApartamento, m.tipoUnidade),
          blocoNome: m.bloco || "Sem bloco",
          temWhatsApp: Boolean(somenteDigitos(m.whatsApp)),
        })),
    [moradores]
  );

  const blocos = useMemo(
    () =>
      [...new Set(todos.map((r) => r.blocoNome))].sort((a, b) =>
        a.localeCompare(b, "pt-BR", { numeric: true })
      ),
    [todos]
  );

  // Lista exibida: aplica bloco e busca.
  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return todos
      .filter((r) => blocoFiltro === "todos" || r.blocoNome === blocoFiltro)
      .filter(
        (r) =>
          !termo ||
          r.nome?.toLowerCase().includes(termo) ||
          r.apartamento.toLowerCase().includes(termo)
      )
      .sort((a, b) =>
        a.apartamento.localeCompare(b.apartamento, "pt-BR", { numeric: true })
      );
  }, [todos, blocoFiltro, busca]);

  const visiveisEnviaveis = visiveis.filter((r) => r.temWhatsApp);
  const semWhatsApp = todos.filter((r) => !r.temWhatsApp).length;

  const idsTodos = todos.filter((r) => r.temWhatsApp).map((r) => r.id);
  const idsSelecionados =
    destino === "todos" ? idsTodos : [...selecionados];
  const escolhendo = destino === "escolher";
  const totalEnviados = Object.values(resultados).filter((r) => r.ok).length;
  const totalFalhas = Object.values(resultados).filter((r) => !r.ok).length;

  function alternar(id) {
    setSelecionados((atual) => {
      const novo = new Set(atual);

      if (novo.has(id)) novo.delete(id);
      else novo.add(id);

      return novo;
    });
  }

  function selecionarVisiveis() {
    setSelecionados((atual) => {
      const novo = new Set(atual);

      visiveisEnviaveis.forEach((r) => novo.add(r.id));

      return novo;
    });
  }

  function limparSelecao() {
    setSelecionados(new Set());
  }

  async function enviar(ids) {
    try {
      setEnviando(true);

      const resposta = await enviarComunicado({
        moradorIds: ids,
        // O rodapé do condomínio vai junto; {nome} é trocado no servidor.
        mensagem: adicionarRodape(mensagem.trim(), config.mensagemRodape),
      });

      setSimulado(Boolean(resposta.simulado));

      setResultados((atual) => {
        const novo = { ...atual };

        for (const r of resposta.resultados ?? []) {
          novo[r.moradorId] = { ok: r.sucesso, erro: r.erro };
        }

        return novo;
      });

      // Quem foi enviado sai da seleção; falhas continuam marcadas.
      setSelecionados((atual) => {
        const novo = new Set(atual);

        (resposta.resultados ?? [])
          .filter((r) => r.sucesso)
          .forEach((r) => novo.delete(r.moradorId));

        return novo;
      });

      mostrarMensagem(
        resposta.falhas > 0
          ? `${resposta.enviados} enviado(s) e ${resposta.falhas} com falha.`
          : `Comunicado enviado para ${resposta.enviados} morador(es).`,
        resposta.falhas > 0 ? "warning" : "success"
      );
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Não foi possível enviar o comunicado.",
        "error"
      );
    } finally {
      setEnviando(false);
      setConfirmando(false);
    }
  }

  function novoComunicado() {
    setMensagem("");
    setSelecionados(new Set());
    setResultados({});
  }

  const columns = [
    {
      field: "selecionar",
      label: "",
      render: (row) => (
        <Checkbox
          size="small"
          checked={destino === "todos" ? row.temWhatsApp : selecionados.has(row.id)}
          disabled={!escolhendo || !row.temWhatsApp || enviando}
          onChange={() => alternar(row.id)}
        />
      ),
    },
    { field: "nome", label: "Morador" },
    { field: "apartamento", label: "Unidade" },
    {
      field: "whatsApp",
      label: "WhatsApp",
      render: (row) =>
        row.temWhatsApp ? formatarTelefone(row.whatsApp) : "Sem WhatsApp",
    },
    ...(isSuperAdmin
      ? [
          {
            field: "nomeCondominio",
            label: "Condomínio",
            render: (row) => row.nomeCondominio || "—",
          },
        ]
      : []),
    {
      field: "situacao",
      label: "Situação",
      render: (row) => {
        const r = resultados[row.id];

        if (!r) {
          return (
            <Chip
              size="small"
              label="Pendente"
              sx={{
                fontWeight: 600,
                backgroundColor: "#FEF3C7",
                color: "#92400E",
              }}
            />
          );
        }

        if (r.ok) {
          return (
            <Chip
              size="small"
              label="Enviado"
              sx={{
                fontWeight: 600,
                backgroundColor: "#DCFCE7",
                color: "#166534",
              }}
            />
          );
        }

        return (
          <Tooltip title={r.erro || "Falha no envio"}>
            <Chip
              size="small"
              label="Falhou"
              sx={{
                fontWeight: 600,
                backgroundColor: "#FEE2E2",
                color: "#991B1B",
              }}
            />
          </Tooltip>
        );
      },
    },
  ];

  return (
    <Box>
      <Box sx={{ pb: 2 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: "var(--c-text)" }}>
          Comunicados
        </Typography>

        <Typography sx={{ color: "var(--c-muted)", mt: 0.5 }}>
          Escreva um aviso geral e envie pelo WhatsApp para todos os moradores
          ou só para os apartamentos que você escolher.
        </Typography>
      </Box>

      {simulado && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Modo de teste: o envio automático do WhatsApp ainda não está
          conectado. Os envios são simulados e nenhuma mensagem real foi
          enviada, mas o aviso fica registrado no histórico.
        </Alert>
      )}

      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 3,
          border: "1px solid var(--c-border)",
          borderRadius: 3,
        }}
      >
        <Typography sx={{ fontWeight: 700, color: "var(--c-text)", mb: 1.5 }}>
          1. Escreva a mensagem
        </Typography>

        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
          {MODELOS.map((m) => (
            <Chip
              key={m.nome}
              label={m.nome}
              variant="outlined"
              onClick={() => setMensagem(m.texto)}
            />
          ))}
        </Box>

        <TextField
          fullWidth
          multiline
          minRows={4}
          label="Mensagem"
          placeholder="Escolha um modelo acima ou escreva o seu aviso..."
          value={mensagem}
          onChange={(e) => setMensagem(e.target.value)}
          slotProps={{ htmlInput: { maxLength: LIMITE_MENSAGEM } }}
          helperText={`Use {nome} para colocar o primeiro nome de cada morador. O rodapé das configurações do condomínio é adicionado no final. ${mensagem.length}/${LIMITE_MENSAGEM}`}
        />

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mt: 2,
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
            Pré-visualização:{" "}
            {textoPronto ? mensagem.replace(/\{nome\}/gi, "Maria") : "—"}
          </Typography>

          <Button
            startIcon={<RestartAltRoundedIcon />}
            onClick={novoComunicado}
            sx={{ textTransform: "none" }}
          >
            Novo comunicado
          </Button>
        </Box>
      </Paper>

      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Indicador
          titulo={escolhendo ? "Selecionados" : "Vão receber"}
          valor={idsSelecionados.length}
          cor="var(--c-text)"
          detalhe={
            semWhatsApp > 0
              ? `${semWhatsApp} morador(es) sem WhatsApp não podem receber`
              : undefined
          }
        />
        <Indicador titulo="Enviados" valor={totalEnviados} cor="#16A34A" />
        <Indicador
          titulo="Falhas"
          valor={totalFalhas}
          cor={totalFalhas > 0 ? "#DC2626" : "var(--c-text)"}
        />
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 2,
          border: "1px solid var(--c-border)",
          borderRadius: 3,
        }}
      >
        <Typography sx={{ fontWeight: 700, color: "var(--c-text)", mb: 1.5 }}>
          2. Escolha quem recebe
        </Typography>

        <ToggleButtonGroup
          exclusive
          size="small"
          value={destino}
          onChange={(_, valor) => valor && setDestino(valor)}
          sx={{ mb: 2 }}
        >
          <ToggleButton value="todos" sx={{ textTransform: "none", px: 3 }}>
            Todos os moradores
          </ToggleButton>
          <ToggleButton value="escolher" sx={{ textTransform: "none", px: 3 }}>
            Escolher moradores
          </ToggleButton>
        </ToggleButtonGroup>

        {!escolhendo && (
          <Typography sx={{ color: "var(--c-muted)", fontSize: 14, mb: 2 }}>
            O comunicado vai para todos os {idsTodos.length} moradores com
            WhatsApp cadastrado
            {semWhatsApp > 0 ? ` (${semWhatsApp} sem WhatsApp ficam de fora)` : ""}.
          </Typography>
        )}

        <Box
          sx={{
            display: "flex",
            gap: 2,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          {escolhendo && (
          <>
          <TextField
            select
            size="small"
            label="Bloco"
            value={blocoFiltro}
            onChange={(e) => setBlocoFiltro(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="todos">Todos os blocos</MenuItem>
            {blocos.map((b) => (
              <MenuItem key={b} value={b}>
                {b}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            size="small"
            label="Buscar morador ou apartamento"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            sx={{ minWidth: 260 }}
          />

          <Button
            variant="outlined"
            onClick={selecionarVisiveis}
            disabled={visiveisEnviaveis.length === 0}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Selecionar todos da lista ({visiveisEnviaveis.length})
          </Button>

          <Button
            onClick={limparSelecao}
            disabled={idsSelecionados.length === 0}
            sx={{ textTransform: "none" }}
          >
            Limpar seleção
          </Button>
          </>
          )}

          <Box sx={{ flex: 1 }} />

          <Tooltip
            title={
              !textoPronto
                ? "Escreva a mensagem primeiro"
                : idsSelecionados.length === 0
                  ? "Selecione ao menos um morador"
                  : ""
            }
          >
            <span>
              <Button
                variant="contained"
                startIcon={<SendRoundedIcon />}
                disabled={
                  !textoPronto || idsSelecionados.length === 0 || enviando
                }
                onClick={() => setConfirmando(true)}
                sx={{
                  textTransform: "none",
                  borderRadius: 2,
                  boxShadow: "none",
                  backgroundColor: "#25D366",
                  "&:hover": { backgroundColor: "#128C7E" },
                }}
              >
                {escolhendo
                  ? `Enviar para ${idsSelecionados.length} selecionado(s)`
                  : `Enviar para todos (${idsSelecionados.length})`}
              </Button>
            </span>
          </Tooltip>
        </Box>

        {escolhendo && (
        <Typography sx={{ color: "var(--c-muted)", fontSize: 13, mt: 1.5 }}>
          &quot;Selecionar todos da lista&quot; marca todos os moradores
          visíveis com o filtro atual, inclusive os de outras páginas. Troque
          o bloco ou busque um apartamento para montar a seleção.
        </Typography>
        )}
      </Paper>

      <PageTable
        titulo="Moradores"
        descricao={
          escolhendo
            ? "Marque os moradores que vão receber o comunicado."
            : "Lista de moradores que vão receber (todos com WhatsApp)."
        }
        columns={columns}
        rows={visiveis}
        loading={loading}
        emptyMessage="Nenhum morador encontrado."
        rowsPerPage={25}
      />

      <Dialog
        open={confirmando}
        onClose={() => !enviando && setConfirmando(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Enviar comunicado</DialogTitle>

        <DialogContent>
          <Typography sx={{ mb: 1.5 }}>
            Enviar para {idsSelecionados.length} morador(es)?
          </Typography>

          <Paper
            elevation={0}
            sx={{
              p: 2,
              backgroundColor: "var(--c-subtle)",
              border: "1px solid var(--c-border)",
              borderRadius: 2,
              whiteSpace: "pre-wrap",
            }}
          >
            <Typography sx={{ fontSize: 14 }}>
              {adicionarRodape(
                mensagem.trim().replace(/\{nome\}/gi, "Maria"),
                config.mensagemRodape
              )}
            </Typography>
          </Paper>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setConfirmando(false)}
            disabled={enviando}
            sx={{ textTransform: "none" }}
          >
            Cancelar
          </Button>

          <Button
            variant="contained"
            onClick={() => enviar(idsSelecionados)}
            disabled={enviando}
            sx={{
              textTransform: "none",
              boxShadow: "none",
              backgroundColor: "#25D366",
              "&:hover": { backgroundColor: "#128C7E" },
            }}
          >
            {enviando ? "Enviando..." : "Enviar agora"}
          </Button>
        </DialogActions>
      </Dialog>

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
