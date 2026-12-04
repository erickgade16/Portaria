import { useEffect, useMemo, useState } from "react";

import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  InputAdornment,
  IconButton,
  Paper,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import PhotoCameraRoundedIcon from "@mui/icons-material/PhotoCameraRounded";

const MAXIMO_FOTOS = 5;

import PageTable from "../../components/PageTable";
import { filtrosLocalizacao } from "../../utils/filtrosLocalizacao";
import FormDialog from "../../components/FormDialog";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  buscarAnuncios,
  buscarUsuarios,
  criarAnuncioPelaEquipe,
  buscarFotoAnuncio,
  removerAnuncio,
} from "../../services/api";
import {
  formatarApartamento,
  formatarDataHora,
  formatarTelefone,
} from "../../utils/perfis";

const SITUACOES = {
  Aprovado: { fundo: "#DCFCE7", cor: "#166534", texto: "Publicado" },
  Vendido: { fundo: "#DBEAFE", cor: "#1E40AF", texto: "Vendido" },
  Removido: { fundo: "#E2E8F0", cor: "var(--c-text2)", texto: "Cancelado" },
};

function preco(valor) {
  return valor == null
    ? "A combinar"
    : Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });
}

// Lê a foto escolhida e reduz (máx. 1280 px, JPEG) para o envio ficar leve.
function lerFoto(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();

    leitor.onerror = () => reject(new Error("Não foi possível ler a foto."));
    leitor.onload = () => {
      const img = new Image();

      img.onerror = () => reject(new Error("Envie uma imagem JPG ou PNG."));
      img.onload = () => {
        const escala = Math.min(1, 1280 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");

        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

        const url = canvas.toDataURL("image/jpeg", 0.75);

        resolve({ previa: url, base64: url.split(",")[1] });
      };
      img.src = leitor.result;
    };

    leitor.readAsDataURL(arquivo);
  });
}

// Máscara de dinheiro: digita 9000 e vira "90,00".
function mascararPreco(valor) {
  const digitos = String(valor ?? "").replace(/\D/g, "").replace(/^0+/, "");

  if (!digitos) return "";

  const cent = digitos.padStart(3, "0");
  const inteiro = cent.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return `${inteiro},${cent.slice(-2)}`;
}

// "1.234,50" -> "1234.50"
function precoParaNumero(valor) {
  return String(valor ?? "").replace(/\./g, "").replace(",", ".");
}

const formularioInicial = () => ({
  morador: null,
  titulo: "",
  descricao: "",
  preco: "",
  contato: "",
  fotos: [],
});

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

export default function Classificados() {
  const { isSuperAdmin } = useAuth();

  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [moradores, setMoradores] = useState([]);
  const [formulario, setFormulario] = useState(null);

  const [aberto, setAberto] = useState(null);
  // Foto aberta em tela cheia: { titulo, src, carregando }.
  const [visualizador, setVisualizador] = useState(null);

  // Anúncio que a equipe está cancelando (pede um motivo opcional).
  const [cancelando, setCancelando] = useState(null);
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

      const [lista, usuarios] = await Promise.all([
        buscarAnuncios(),
        buscarUsuarios({ perfil: 4, ativo: true }),
      ]);

      setItens(Array.isArray(lista) ? lista : []);
      setMoradores(Array.isArray(usuarios) ? usuarios : []);
    } catch (error) {
      console.error(error);
      mostrarMensagem(error.message || "Erro ao carregar os anúncios.", "error");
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
        precoTexto: preco(x.preco),
        situacaoTexto: SITUACOES[x.situacao]?.texto ?? x.situacao,
      })),
    [itens]
  );

  const resumo = useMemo(
    () => ({
      publicados: itens.filter((x) => x.status === 2 || x.status === 1).length,
      vendidos: itens.filter((x) => x.status === 4).length,
      cancelados: itens.filter((x) => x.status === 5).length,
    }),
    [itens]
  );

  function atualizarItem(item) {
    setItens((atual) => atual.map((x) => (x.id === item.id ? item : x)));
  }

  function abrir(item) {
    setAberto(item);
  }

  // A foto só é buscada quando alguém clica nela.
  async function verFotoDoAnuncio(fotoId, numero) {
    setVisualizador({ titulo: `Foto ${numero}`, src: null, carregando: true });

    try {
      const f = await buscarFotoAnuncio(fotoId);

      setVisualizador({
        titulo: `Foto ${numero}`,
        src: `data:${f.tipo};base64,${f.base64}`,
        carregando: false,
      });
    } catch (error) {
      setVisualizador(null);
      mostrarMensagem(error.message || "Erro ao carregar a foto.", "error");
    }
  }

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

  async function escolherFotos(evento) {
    const arquivos = Array.from(evento.target.files ?? []);

    evento.target.value = "";

    if (arquivos.length === 0) return;

    const vagas = MAXIMO_FOTOS - formulario.fotos.length;

    if (arquivos.length > vagas) {
      mostrarMensagem(
        `Cada anúncio pode ter no máximo ${MAXIMO_FOTOS} fotos.`,
        "warning"
      );
    }

    try {
      const novas = await Promise.all(arquivos.slice(0, vagas).map(lerFoto));

      setFormulario((f) => ({
        ...f,
        fotos: [...f.fotos, ...novas].slice(0, MAXIMO_FOTOS),
      }));
    } catch (error) {
      mostrarMensagem(error.message, "error");
    }
  }

  async function salvarNovo() {
    if (!formulario.morador) {
      mostrarMensagem("Escolha o morador vendedor.", "error");
      return;
    }

    try {
      setSalvando(true);

      const criado = await criarAnuncioPelaEquipe({
        ...formulario,
        moradorId: formulario.morador.id,
        preco: precoParaNumero(formulario.preco),
        fotosBase64: formulario.fotos.map((x) => x.base64),
      });

      setItens((atual) => [criado, ...atual]);
      setFormulario(null);
      mostrarMensagem(`Anúncio "${criado.titulo}" publicado.`);
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao cadastrar o anúncio.", "error");
    } finally {
      setSalvando(false);
    }
  }

  function pedirCancelamento(anuncio) {
    setMotivo("");
    setCancelando(anuncio);
  }

  async function confirmarCancelamento() {
    try {
      setSalvando(true);

      atualizarItem(await removerAnuncio(cancelando.id, motivo));
      setCancelando(null);
      setAberto(null);
      mostrarMensagem("Anúncio cancelado. O vendedor foi avisado.");
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao cancelar.", "error");
    } finally {
      setSalvando(false);
    }
  }

  const columns = [
    { field: "titulo", label: "Anúncio" },
    { field: "precoTexto", label: "Preço" },
    { field: "apartamento", label: "Unidade" },
    { field: "nomeMorador", label: "Vendedor" },
    ...(isSuperAdmin ? [{ field: "condominioNome", label: "Condomínio" }] : []),
    {
      field: "situacaoTexto",
      label: "Situação",
      render: (row) => {
        const s = SITUACOES[row.situacao] ?? SITUACOES.Pendente;

        return (
          <Chip
            size="small"
            label={s.texto}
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
          <Tooltip title="Ver anúncio">
            <IconButton size="small" onClick={() => abrir(row)}>
              <VisibilityRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title={row.status === 5 ? "" : "Cancelar anúncio"}>
            <span>
              <IconButton
                size="small"
                disabled={row.status === 5}
                onClick={() => pedirCancelamento(row)}
              >
                <BlockRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Indicador titulo="Publicados" valor={resumo.publicados} cor="#166534" />
        <Indicador titulo="Vendidos" valor={resumo.vendidos} cor="#1D4ED8" />
        <Indicador titulo="Cancelados" valor={resumo.cancelados} />
      </Box>

      <PageTable
        titulo="Classificados"
        descricao="Anúncios dos moradores. A equipe também pode cadastrar uma venda e cancelar anúncios inadequados."
        textoBotao="Novo anúncio"
        onClick={() => setFormulario(formularioInicial())}
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage="Nenhum anúncio."
        search={{
          enabled: true,
          placeholder: "Buscar anúncio, vendedor ou unidade...",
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
              ...Object.entries(SITUACOES).map(([valor, s]) => ({
                value: valor,
                label: s.texto,
              })),
            ],
          },
        ]}
        sortOptions={[
          { field: "dataCriacao", label: "Data" },
          { field: "titulo", label: "Título" },
        ]}
        rowsPerPage={10}
      />

      <FormDialog
        open={Boolean(formulario)}
        title="Novo anúncio"
        onClose={() => setFormulario(null)}
        onSubmit={salvarNovo}
        loading={salvando}
        submitText="Publicar"
      >
        {formulario && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Autocomplete
              options={opcoesMoradores}
              value={formulario.morador}
              onChange={(_, valor) =>
                setFormulario((f) => ({
                  ...f,
                  morador: valor,
                  contato: valor?.whatsApp ? formatarTelefone(valor.whatsApp) : f.contato,
                }))
              }
              getOptionLabel={(o) => o.rotulo}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              noOptionsText="Nenhum morador encontrado"
              renderInput={(params) => (
                <TextField {...params} label="Morador vendedor" />
              )}
            />

            <TextField
              label="O que está sendo vendido?"
              value={formulario.titulo}
              onChange={(e) =>
                setFormulario((f) => ({ ...f, titulo: e.target.value }))
              }
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />

            <TextField
              multiline
              minRows={2}
              label="Descrição (opcional)"
              value={formulario.descricao}
              onChange={(e) =>
                setFormulario((f) => ({ ...f, descricao: e.target.value }))
              }
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />

            <Box sx={{ display: "flex", gap: 2 }}>
              <TextField
                fullWidth
                label="Preço"
                placeholder="0,00"
                helperText="Deixe vazio para “A combinar”"
                value={formulario.preco}
                onChange={(e) =>
                  setFormulario((f) => ({
                    ...f,
                    preco: mascararPreco(e.target.value),
                  }))
                }
                slotProps={{
                  htmlInput: { inputMode: "numeric", maxLength: 13 },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">R$</InputAdornment>
                    ),
                  },
                }}
              />

              <TextField
                fullWidth
                label="WhatsApp do vendedor"
                placeholder="(11) 91234-5678"
                helperText="Com DDD"
                value={formulario.contato}
                onChange={(e) =>
                  setFormulario((f) => ({
                    ...f,
                    contato: formatarTelefone(e.target.value),
                  }))
                }
                slotProps={{ htmlInput: { inputMode: "tel", maxLength: 15 } }}
              />
            </Box>

            <Box>
              <Button
                component="label"
                variant="outlined"
                startIcon={<PhotoCameraRoundedIcon />}
                disabled={formulario.fotos.length >= MAXIMO_FOTOS}
                sx={{ textTransform: "none" }}
              >
                Adicionar fotos ({formulario.fotos.length}/{MAXIMO_FOTOS})
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={escolherFotos}
                />
              </Button>

              {formulario.fotos.length > 0 && (
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 1.5 }}>
                  {formulario.fotos.map((foto, i) => (
                    <Chip
                      key={i}
                      label={`Foto ${i + 1}`}
                      onClick={() =>
                        setVisualizador({
                          titulo: `Foto ${i + 1}`,
                          src: foto.previa,
                          carregando: false,
                        })
                      }
                      onDelete={() =>
                        setFormulario((f) => ({
                          ...f,
                          fotos: f.fotos.filter((_, j) => j !== i),
                        }))
                      }
                    />
                  ))}
                </Box>
              )}

              <Typography sx={{ color: "var(--c-muted)", fontSize: 12, mt: 0.5 }}>
                Até {MAXIMO_FOTOS} fotos. Clique em uma para ver.
              </Typography>
            </Box>
          </Box>
        )}
      </FormDialog>

      <FormDialog
        open={Boolean(aberto)}
        title={aberto?.titulo ?? "Anúncio"}
        onClose={() => setAberto(null)}
        onSubmit={() => setAberto(null)}
        submitText="Fechar"
      >
        {aberto && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <Typography sx={{ fontSize: 22, fontWeight: 700, color: "var(--c-text)" }}>
              {preco(aberto.preco)}
            </Typography>

            <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
              {formatarApartamento(
                aberto.bloco,
                aberto.numeroApartamento,
                aberto.tipoUnidade
              )}{" "}
              · {aberto.nomeMorador} · {formatarDataHora(aberto.dataCriacao)}
            </Typography>

            {aberto.descricao && (
              <Typography sx={{ whiteSpace: "pre-wrap", color: "var(--c-text)" }}>
                {aberto.descricao}
              </Typography>
            )}

            {aberto.fotoIds?.length > 0 && (
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                {aberto.fotoIds.map((id, i) => (
                  <Chip
                    key={id}
                    icon={<PhotoCameraRoundedIcon />}
                    label={`Foto ${i + 1}`}
                    onClick={() => verFotoDoAnuncio(id, i + 1)}
                  />
                ))}
              </Box>
            )}

            <Typography sx={{ color: "var(--c-text2)", fontSize: 14 }}>
              WhatsApp do vendedor: {formatarTelefone(aberto.contato)}
            </Typography>

            {aberto.motivo && (
              <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
                Motivo: {aberto.motivo}
              </Typography>
            )}

          </Box>
        )}
      </FormDialog>

      <Dialog
        open={Boolean(visualizador)}
        onClose={() => setVisualizador(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>{visualizador?.titulo}</DialogTitle>

        <DialogContent>
          {visualizador?.src ? (
            <Box
              component="img"
              src={visualizador.src}
              alt={visualizador.titulo}
              sx={{ width: "100%", maxHeight: "75vh", objectFit: "contain" }}
            />
          ) : (
            <Typography sx={{ color: "var(--c-muted)", py: 4, textAlign: "center" }}>
              Carregando foto...
            </Typography>
          )}
        </DialogContent>
      </Dialog>

      <FormDialog
        open={Boolean(cancelando)}
        title="Cancelar anúncio"
        onClose={() => setCancelando(null)}
        onSubmit={confirmarCancelamento}
        loading={salvando}
        submitText="Cancelar anúncio"
      >
        <TextField
          fullWidth
          multiline
          minRows={2}
          label="Motivo (opcional, o vendedor vai ver)"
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
