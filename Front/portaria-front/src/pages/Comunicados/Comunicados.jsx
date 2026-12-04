import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Paper,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";

import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import AttachFileRoundedIcon from "@mui/icons-material/AttachFileRounded";
import PhotoCameraRoundedIcon from "@mui/icons-material/PhotoCameraRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";

import PageTable from "../../components/PageTable";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  buscarAnexoComunicado,
  buscarComunicados,
  buscarUsuarios,
  enviarComunicado,
} from "../../services/api";
import { formatarApartamento, formatarDataHora } from "../../utils/perfis";
import { adicionarRodape, useConfiguracao } from "../../utils/configuracao";

const LIMITE_MENSAGEM = 1000;
const MAXIMO_ANEXOS = 5;
const MAXIMO_PDF = 5 * 1024 * 1024;

function lerComoDataUrl(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();

    leitor.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    leitor.onload = () => resolve(leitor.result);
    leitor.readAsDataURL(arquivo);
  });
}

// Foto: reduz (máx. 1600 px, JPEG) para o envio ficar leve.
// PDF: vai como está (até 5 MB).
async function lerAnexo(arquivo) {
  if (arquivo.type === "application/pdf" || /\.pdf$/i.test(arquivo.name)) {
    if (arquivo.size > MAXIMO_PDF) {
      throw new Error(`"${arquivo.name}" passa de 5 MB.`);
    }

    const url = await lerComoDataUrl(arquivo);

    return { nome: arquivo.name, tipo: "pdf", base64: url.split(",")[1], url };
  }

  if (!arquivo.type.startsWith("image/")) {
    throw new Error(`"${arquivo.name}": envie apenas fotos ou PDF.`);
  }

  const origem = await lerComoDataUrl(arquivo);

  const img = await new Promise((resolve, reject) => {
    const i = new Image();

    i.onerror = () => reject(new Error(`"${arquivo.name}" não é uma imagem válida.`));
    i.onload = () => resolve(i);
    i.src = origem;
  });

  const escala = Math.min(1, 1600 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");

  canvas.width = Math.round(img.width * escala);
  canvas.height = Math.round(img.height * escala);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

  const url = canvas.toDataURL("image/jpeg", 0.8);
  const nome = arquivo.name.replace(/\.[^.]+$/, "") + ".jpg";

  return { nome, tipo: "imagem", base64: url.split(",")[1], url };
}

// Abre o anexo: foto numa janela, PDF em outra aba.
function abrirPdf(anexo) {
  const bytes = Uint8Array.from(atob(anexo.base64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));

  window.open(url, "_blank");
}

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
  const [anexos, setAnexos] = useState([]);
  const [fotoAberta, setFotoAberta] = useState(null);

  // Histórico: um item por envio.
  const [aba, setAba] = useState("novo");
  const [historico, setHistorico] = useState([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [detalhe, setDetalhe] = useState(null);
  const [abrindoAnexo, setAbrindoAnexo] = useState(null);
  const [blocoFiltro, setBlocoFiltro] = useState("todos");
  const [busca, setBusca] = useState("");

  // "todos" = todos os moradores; "escolher" = seleção manual.
  const [destino, setDestino] = useState("todos");
  const [selecionados, setSelecionados] = useState(() => new Set());
  // id do morador -> { ok: boolean, erro?: string }
  const [resultados, setResultados] = useState({});

  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);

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

  async function carregarHistorico() {
    try {
      setCarregandoHistorico(true);

      const lista = await buscarComunicados();

      setHistorico(Array.isArray(lista) ? lista : []);
    } catch (error) {
      mostrarMensagem(
        error?.message || "Erro ao carregar o histórico.",
        "error"
      );
    } finally {
      setCarregandoHistorico(false);
    }
  }

  useEffect(() => {
    carregarHistorico();
  }, []);

  // Anexo de um envio antigo: baixa só quando clicado.
  async function abrirAnexoDoHistorico(info) {
    try {
      setAbrindoAnexo(info.id);

      const dados = await buscarAnexoComunicado(info.id);

      if (dados.tipo === "application/pdf") {
        abrirPdf(dados);
      } else {
        setFotoAberta({
          nome: dados.nome,
          url: `data:${dados.tipo};base64,${dados.base64}`,
        });
      }
    } catch (error) {
      mostrarMensagem(error?.message || "Erro ao abrir o anexo.", "error");
    } finally {
      setAbrindoAnexo(null);
    }
  }

  const textoPronto = mensagem.trim().length >= 5;

  const todos = useMemo(
    () =>
      moradores
        .filter((m) => m.apartamentoId)
        .map((m) => ({
          ...m,
          apartamento: formatarApartamento(m.bloco, m.numeroApartamento, m.tipoUnidade),
          blocoNome: m.bloco || "Sem bloco",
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

  // Todos os moradores da lista recebem a notificação no aplicativo.
  const visiveisEnviaveis = visiveis;

  const idsTodos = todos.map((r) => r.id);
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
        anexos,
      });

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

      carregarHistorico();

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

  async function escolherAnexos(evento) {
    const arquivos = Array.from(evento.target.files ?? []);

    evento.target.value = "";

    if (arquivos.length === 0) return;

    const vagas = MAXIMO_ANEXOS - anexos.length;

    if (arquivos.length > vagas) {
      mostrarMensagem(`Anexe no máximo ${MAXIMO_ANEXOS} arquivos.`, "warning");
    }

    try {
      const novos = await Promise.all(arquivos.slice(0, vagas).map(lerAnexo));

      setAnexos((atual) => [...atual, ...novos].slice(0, MAXIMO_ANEXOS));
    } catch (error) {
      mostrarMensagem(error.message, "error");
    }
  }

  function abrirAnexo(anexo) {
    if (anexo.tipo === "pdf") abrirPdf(anexo);
    else setFotoAberta(anexo);
  }

  function novoComunicado() {
    setMensagem("");
    setAnexos([]);
    setSelecionados(new Set());
    setResultados({});
  }

  const colunasHistorico = [
    {
      field: "dataEnvio",
      label: "Data",
      render: (row) => formatarDataHora(row.dataEnvio),
    },
    { field: "enviadoPor", label: "Enviado por" },
    {
      field: "mensagem",
      label: "Mensagem",
      render: (row) => {
        const texto = row.mensagem.replace(/\{nome\}/gi, "(nome)");

        return texto.length > 90 ? `${texto.slice(0, 90)}…` : texto;
      },
    },
    {
      field: "anexos",
      label: "Anexos",
      render: (row) => (row.anexos.length ? `${row.anexos.length}` : "—"),
    },
    {
      field: "enviados",
      label: "Receberam",
      render: (row) => (
        <Chip
          size="small"
          label={
            row.falhas > 0
              ? `${row.enviados} (${row.falhas} falha(s))`
              : row.enviados
          }
          sx={{
            fontWeight: 600,
            backgroundColor: row.falhas > 0 ? "#FEF3C7" : "#DCFCE7",
            color: row.falhas > 0 ? "#92400E" : "#166534",
          }}
        />
      ),
    },
    {
      field: "acoes",
      label: "",
      render: (row) => (
        <Tooltip title="Ver comunicado">
          <IconButton size="small" onClick={() => setDetalhe(row)}>
            <VisibilityRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  const columns = [
    {
      field: "selecionar",
      label: "",
      render: (row) => (
        <Checkbox
          size="small"
          checked={destino === "todos" ? true : selecionados.has(row.id)}
          disabled={!escolhendo || enviando}
          onChange={() => alternar(row.id)}
        />
      ),
    },
    { field: "nome", label: "Morador" },
    { field: "apartamento", label: "Unidade" },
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
          Escreva um aviso geral e envie como notificação no aplicativo para
          todos os moradores ou só para os apartamentos que você escolher.
        </Typography>
      </Box>

      <Tabs
        value={aba}
        onChange={(_, v) => setAba(v)}
        sx={{ mb: 3, borderBottom: "1px solid var(--c-border)" }}
      >
        <Tab value="novo" label="Novo comunicado" sx={{ textTransform: "none" }} />
        <Tab
          value="historico"
          label={`Histórico${historico.length ? ` (${historico.length})` : ""}`}
          sx={{ textTransform: "none" }}
        />
      </Tabs>

      {aba === "historico" && (
        <PageTable
          titulo="Comunicados enviados"
          descricao="Cada linha é um envio. Clique no olho para ver o texto completo e os anexos."
          columns={colunasHistorico}
          rows={historico}
          loading={carregandoHistorico}
          emptyMessage="Nenhum comunicado enviado ainda."
          rowsPerPage={10}
        />
      )}

      {aba === "novo" && (
        <>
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

        <Box sx={{ mt: 2 }}>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Button
              component="label"
              variant="outlined"
              startIcon={<AttachFileRoundedIcon />}
              disabled={anexos.length >= MAXIMO_ANEXOS}
              sx={{ textTransform: "none", borderRadius: 2 }}
            >
              Anexar foto ou PDF
              <input
                type="file"
                accept="image/*,application/pdf"
                multiple
                hidden
                onChange={escolherAnexos}
              />
            </Button>

            <Button
              component="label"
              variant="outlined"
              startIcon={<PhotoCameraRoundedIcon />}
              disabled={anexos.length >= MAXIMO_ANEXOS}
              sx={{ textTransform: "none", borderRadius: 2 }}
            >
              Tirar foto
              <input
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={escolherAnexos}
              />
            </Button>
          </Box>

          {anexos.length > 0 && (
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 1.5 }}>
              {anexos.map((a, i) => (
                <Chip
                  key={`${a.nome}-${i}`}
                  label={a.nome}
                  onClick={() => abrirAnexo(a)}
                  onDelete={() =>
                    setAnexos((atual) => atual.filter((_, j) => j !== i))
                  }
                />
              ))}
            </Box>
          )}

          <Typography sx={{ color: "var(--c-muted)", fontSize: 12, mt: 0.5 }}>
            Até {MAXIMO_ANEXOS} arquivos: fotos (JPG/PNG) e PDF de até 5 MB.
            Clique em um anexo para ver.
          </Typography>
        </Box>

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
            O comunicado vai para todos os {idsTodos.length} moradores.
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
            : "Lista de moradores que vão receber."
        }
        columns={columns}
        rows={visiveis}
        loading={loading}
        emptyMessage="Nenhum morador encontrado."
        rowsPerPage={25}
      />

        </>
      )}

      <Dialog
        open={Boolean(detalhe)}
        onClose={() => setDetalhe(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Comunicado enviado</DialogTitle>

        <DialogContent>
          {detalhe && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
                {formatarDataHora(detalhe.dataEnvio)} · enviado por{" "}
                {detalhe.enviadoPor} · {detalhe.enviados} morador(es)
                {detalhe.falhas > 0 ? ` (${detalhe.falhas} falha(s))` : ""}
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
                  {detalhe.mensagem.replace(/\{nome\}/gi, "(nome do morador)")}
                </Typography>
              </Paper>

              {detalhe.anexos.length > 0 && (
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                  {detalhe.anexos.map((a) => (
                    <Chip
                      key={a.id}
                      icon={<AttachFileRoundedIcon />}
                      label={abrindoAnexo === a.id ? "Abrindo..." : a.nome}
                      onClick={() => abrirAnexoDoHistorico(a)}
                    />
                  ))}
                </Box>
              )}
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDetalhe(null)} sx={{ textTransform: "none" }}>
            Fechar
          </Button>
        </DialogActions>
      </Dialog>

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
            {anexos.length > 0 &&
              ` Com ${anexos.length} anexo(s): ${anexos.map((a) => a.nome).join(", ")}.`}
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

      <Dialog
        open={Boolean(fotoAberta)}
        onClose={() => setFotoAberta(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>{fotoAberta?.nome}</DialogTitle>

        <DialogContent>
          {fotoAberta && (
            <Box
              component="img"
              src={fotoAberta.url}
              alt={fotoAberta.nome}
              sx={{ width: "100%", maxHeight: "75vh", objectFit: "contain" }}
            />
          )}
        </DialogContent>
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
