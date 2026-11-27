import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import TaskAltRoundedIcon from "@mui/icons-material/TaskAltRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";

import PageTable from "../../components/PageTable";
import { filtrosLocalizacao } from "../../utils/filtrosLocalizacao";
import FormDialog from "../../components/FormDialog";
import AppSnackbar from "../../components/AppSnackbar";
import StatusEncomendaChip from "../../components/StatusEncomendaChip";
import HistoricoEncomenda from "../../components/HistoricoEncomenda";

import { useAuth } from "../../context/AuthContext";
import {
  buscarApartamentos,
  buscarEncomendas,
  buscarMoradoresDoApartamento,
  criarEncomenda,
  editarEncomenda,
  registrarAvisoChegadaEncomenda,
  registrarRetiradaEncomenda,
} from "../../services/api";
import {
  STATUS_ENCOMENDA,
  formatarApartamento,
  formatarDataHora,
  formatarTelefone,
  somenteDigitos,
} from "../../utils/perfis";
import { OPCOES_PERIODO } from "../../utils/periodo";
import { montarLinkWhatsApp } from "../../utils/whatsapp";
import {
  montarMensagemChegada,
  useConfiguracao,
} from "../../utils/configuracao";

const formularioInicial = {
  apartamentoId: "",
  moradorId: "",
  transportadora: "",
  codigoRastreio: "",
  observacao: "",
};

function Detalhe({ titulo, children }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {titulo}
      </Typography>

      <Typography>{children || "—"}</Typography>
    </Box>
  );
}

function Indicador({ titulo, valor, cor }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 180,
        p: 2.5,
        border: "1px solid #E2E8F0",
        borderRadius: 3,
      }}
    >
      <Typography sx={{ color: "#64748B", fontSize: 13 }}>
        {titulo}
      </Typography>

      <Typography sx={{ fontSize: 28, fontWeight: 700, color: cor }}>
        {valor}
      </Typography>
    </Paper>
  );
}

export default function Encomendas() {
  const { isSuperAdmin, isPorteiro } = useAuth();
  const config = useConfiguracao();

  const [encomendas, setEncomendas] = useState([]);
  const [apartamentos, setApartamentos] = useState([]);
  const [moradores, setMoradores] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [retiradaLoading, setRetiradaLoading] = useState(false);
  const [carregandoMoradores, setCarregandoMoradores] =
    useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [visualizarOpen, setVisualizarOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [modoEdicao, setModoEdicao] = useState(false);
  const [selecionada, setSelecionada] = useState(null);

  const [form, setForm] = useState(formularioInicial);
  const [erro, setErro] = useState("");

  // Retirada: o morador informa o código de 4 dígitos que vê no aplicativo.
  const [codigoRetirada, setCodigoRetirada] = useState("");
  const [erroRetirada, setErroRetirada] = useState("");

  // Aviso ao morador no WhatsApp: { encomenda, nova, mensagem } ou null.
  const [aviso, setAviso] = useState(null);
  const [avisando, setAvisando] = useState(false);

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

      const data = await buscarEncomendas();

      setEncomendas(
        (Array.isArray(data) ? data : []).map((e) => ({
          ...e,
          apartamento: formatarApartamento(e.bloco, e.numeroApartamento, e.tipoUnidade),
        }))
      );
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Erro ao carregar encomendas.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  async function carregarApartamentos() {
    try {
      const data = await buscarApartamentos();
      setApartamentos(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
    }
  }

  async function carregarMoradores(apartamentoId) {
    setMoradores([]);

    if (!apartamentoId) return;

    try {
      setCarregandoMoradores(true);

      const data = await buscarMoradoresDoApartamento(apartamentoId);

      setMoradores(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Erro ao carregar moradores.");
    } finally {
      setCarregandoMoradores(false);
    }
  }

  useEffect(() => {
    carregar();
    carregarApartamentos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const apartamentosAtivos = useMemo(
    () => apartamentos.filter((a) => a.ativo),
    [apartamentos]
  );

  const aguardando = encomendas.filter(
    (e) => e.status === STATUS_ENCOMENDA.AGUARDANDO_RETIRADA
  ).length;

  const retiradasHoje = encomendas.filter((e) => {
    if (e.status !== STATUS_ENCOMENDA.RETIRADA || !e.dataRetirada) {
      return false;
    }

    const texto = String(e.dataRetirada);
    const data = new Date(/Z$/.test(texto) ? texto : `${texto}Z`);

    return data.toDateString() === new Date().toDateString();
  }).length;

  function abrirNovo() {
    setModoEdicao(false);
    setSelecionada(null);
    setErro("");
    setForm(formularioInicial);
    setMoradores([]);
    setDialogOpen(true);
  }

  function abrirEdicao(encomenda) {
    setModoEdicao(true);
    setSelecionada(encomenda);
    setErro("");
    setForm({
      apartamentoId: encomenda.apartamentoId,
      moradorId: encomenda.moradorId,
      transportadora: encomenda.transportadora || "",
      codigoRastreio: encomenda.codigoRastreio || "",
      observacao: encomenda.observacao || "",
    });
    carregarMoradores(encomenda.apartamentoId);
    setDialogOpen(true);
  }

  function abrirVisualizacao(encomenda) {
    setSelecionada(encomenda);
    setVisualizarOpen(true);
  }

  function alterarCampo(campo, valor) {
    setForm((anterior) => ({ ...anterior, [campo]: valor }));
  }

  function alterarApartamento(apartamentoId) {
    setForm((anterior) => ({
      ...anterior,
      apartamentoId,
      moradorId: "",
    }));

    carregarMoradores(apartamentoId);
  }

  async function salvar() {
    setErro("");

    if (!form.apartamentoId) {
      setErro("Selecione o apartamento.");
      return;
    }

    if (!form.moradorId) {
      setErro("Selecione o morador.");
      return;
    }

    try {
      setSaving(true);

      let criadaAgora = null;

      if (modoEdicao) {
        await editarEncomenda(selecionada.id, form);
        mostrarMensagem(
          `Encomenda${form.transportadora ? ` (${form.transportadora})` : ""} atualizada.`
        );
      } else {
        criadaAgora = await criarEncomenda(form);
        mostrarMensagem(
          `Encomenda${form.transportadora ? ` (${form.transportadora})` : ""} registrada.`
        );
      }

      setDialogOpen(false);
      await carregar();

      // Encomenda nova: já oferece o aviso ao morador.
      if (criadaAgora) abrirAviso(criadaAgora, true);
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  function abrirAviso(encomenda, nova = false) {
    setAviso({
      encomenda: {
        ...encomenda,
        apartamento: formatarApartamento(encomenda.bloco, encomenda.numeroApartamento, encomenda.tipoUnidade),
      },
      nova,
      mensagem: montarMensagemChegada(encomenda, config),
    });
  }

  // Abre o WhatsApp com a mensagem pronta (o porteiro só toca em enviar) e
  // registra o aviso no histórico da encomenda.
  async function enviarAviso() {
    const telefone = somenteDigitos(aviso?.encomenda?.whatsAppMorador);

    if (!telefone) return;

    // Antes de qualquer await, para o navegador não bloquear a janela.
    window.open(
      montarLinkWhatsApp(telefone, aviso.mensagem),
      "_blank",
      "noopener,noreferrer"
    );

    try {
      setAvisando(true);

      await registrarAvisoChegadaEncomenda(aviso.encomenda.id);

      setAviso(null);
      mostrarMensagem(
        `Aviso enviado a ${aviso.encomenda?.nomeMorador || "o morador"} e registrado no histórico.`
      );
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message ||
          "O WhatsApp abriu, mas não foi possível registrar o aviso.",
        "error"
      );
    } finally {
      setAvisando(false);
    }
  }

  function solicitarRetirada(encomenda) {
    setSelecionada(encomenda);
    setCodigoRetirada("");
    setErroRetirada("");
    setConfirmOpen(true);
  }

  async function confirmarRetirada() {
    if (!selecionada) return;

    if (selecionada.exigeCodigo && isPorteiro && codigoRetirada.length !== 4) {
      setErroRetirada("Peça ao morador o código de 4 dígitos que aparece no aplicativo.");
      return;
    }

    try {
      setRetiradaLoading(true);
      setErroRetirada("");

      await registrarRetiradaEncomenda(selecionada.id, codigoRetirada);

      setConfirmOpen(false);
      mostrarMensagem(
        `Retirada registrada${
          selecionada.nomeMorador ? ` para ${selecionada.nomeMorador}` : ""
        }.`
      );

      await carregar();
    } catch (error) {
      console.error(error);
      setErroRetirada(error?.message || "Erro ao registrar retirada.");
    } finally {
      setRetiradaLoading(false);
    }
  }

  const columns = [
    {
      field: "dataRecebimento",
      label: "Recebida em",
      render: (row) => formatarDataHora(row.dataRecebimento),
    },
    { field: "apartamento", label: "Unidade" },
    { field: "nomeMorador", label: "Morador" },
    {
      field: "transportadora",
      label: "Transportadora",
      render: (row) => row.transportadora || "—",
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
      field: "status",
      label: "Status",
      render: (row) => <StatusEncomendaChip status={row.status} />,
    },
    {
      field: "acoes",
      label: "Ações",
      render: (row) => {
        const aguardandoRetirada =
          row.status === STATUS_ENCOMENDA.AGUARDANDO_RETIRADA;

        return (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <Tooltip title="Visualizar">
              <IconButton
                size="small"
                onClick={() => abrirVisualizacao(row)}
                sx={{
                  color: "#64748B",
                  "&:hover": {
                    backgroundColor: "#EFF6FF",
                    color: "#2563EB",
                  },
                }}
              >
                <VisibilityIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            {aguardandoRetirada && (
              <>
                <Tooltip title="Editar">
                  <IconButton
                    size="small"
                    onClick={() => abrirEdicao(row)}
                    sx={{
                      color: "#2563EB",
                      "&:hover": {
                        backgroundColor: "#EFF6FF",
                        color: "#1D4ED8",
                      },
                    }}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>

                <Tooltip
                  title={
                    somenteDigitos(row.whatsAppMorador)
                      ? "Avisar no WhatsApp"
                      : "Morador sem WhatsApp cadastrado"
                  }
                >
                  <span>
                    <IconButton
                      size="small"
                      disabled={!somenteDigitos(row.whatsAppMorador)}
                      onClick={() => abrirAviso(row)}
                      sx={{
                        color: "#25D366",
                        "&:hover": {
                          backgroundColor: "#DCFCE7",
                          color: "#128C7E",
                        },
                      }}
                    >
                      <WhatsAppIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>

                <Tooltip title="Registrar retirada">
                  <IconButton
                    size="small"
                    onClick={() => solicitarRetirada(row)}
                    sx={{
                      color: "#16A34A",
                      "&:hover": {
                        backgroundColor: "#DCFCE7",
                        color: "#15803D",
                      },
                    }}
                  >
                    <TaskAltRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </>
            )}
          </Box>
        );
      },
    },
  ];

  return (
    <Box>
      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Indicador
          titulo="Aguardando retirada"
          valor={aguardando}
          cor="#B45309"
        />
        <Indicador
          titulo="Retiradas hoje"
          valor={retiradasHoje}
          cor="#16A34A"
        />
        <Indicador
          titulo="Total registradas"
          valor={encomendas.length}
          cor="#0F172A"
        />
      </Box>

      <PageTable
        titulo="Encomendas"
        descricao="Registre as encomendas que chegam na portaria e a retirada pelos moradores."
        textoBotao="Registrar encomenda"
        onClick={abrirNovo}
        columns={columns}
        rows={encomendas}
        loading={loading}
        emptyMessage="Nenhuma encomenda registrada."
        search={{
          enabled: true,
          placeholder: "Buscar por morador, apartamento ou rastreio...",
          fields: [
            "nomeMorador",
            "apartamento",
            "codigoRastreio",
            "transportadora",
          ],
        }}
        filters={[
          ...filtrosLocalizacao(encomendas, { superAdmin: isSuperAdmin }),
          {
            field: "status",
            label: "Status",
            options: [
              { value: "todos", label: "Todos" },
              {
                value: STATUS_ENCOMENDA.AGUARDANDO_RETIRADA,
                label: "Aguardando retirada",
              },
              { value: STATUS_ENCOMENDA.RETIRADA, label: "Retirada" },
            ],
          },
          {
            field: "dataRecebimento",
            label: "Recebida",
            options: OPCOES_PERIODO,
          },
        ]}
        sortOptions={[
          { field: "dataRecebimento", label: "Data de recebimento" },
          { field: "nomeMorador", label: "Morador" },
          { field: "apartamento", label: "Unidade" },
        ]}
      />

      <FormDialog
        open={dialogOpen}
        title={modoEdicao ? "Editar encomenda" : "Registrar encomenda"}
        onClose={() => !saving && setDialogOpen(false)}
        onSubmit={salvar}
        loading={saving}
        submitText={modoEdicao ? "Salvar alterações" : "Registrar"}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}>
          <FormControl fullWidth required>
            <InputLabel>Apartamento</InputLabel>

            <Select
              value={form.apartamentoId}
              label="Apartamento"
              onChange={(e) => alterarApartamento(e.target.value)}
            >
              {apartamentosAtivos.length === 0 && (
                <MenuItem value="" disabled>
                  Nenhum apartamento cadastrado
                </MenuItem>
              )}

              {apartamentosAtivos.map((a) => (
                <MenuItem key={a.id} value={a.id}>
                  {formatarApartamento(a.bloco, a.numero, a.tipo)}
                  {isSuperAdmin && a.nomeCondominio
                    ? ` — ${a.nomeCondominio}`
                    : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl
            fullWidth
            required
            disabled={!form.apartamentoId || carregandoMoradores}
          >
            <InputLabel>Morador</InputLabel>

            <Select
              value={
                moradores.some((m) => m.id === form.moradorId)
                  ? form.moradorId
                  : ""
              }
              label="Morador"
              onChange={(e) => alterarCampo("moradorId", e.target.value)}
            >
              {moradores.length === 0 && (
                <MenuItem value="" disabled>
                  {carregandoMoradores
                    ? "Carregando..."
                    : "Nenhum morador ativo neste apartamento"}
                </MenuItem>
              )}

              {moradores.map((m) => (
                <MenuItem key={m.id} value={m.id}>
                  {m.nome}
                  {m.whatsApp ? ` — ${formatarTelefone(m.whatsApp)}` : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Transportadora"
            fullWidth
            placeholder="Correios, Mercado Livre, Amazon..."
            value={form.transportadora}
            onChange={(e) => alterarCampo("transportadora", e.target.value)}
          />

          <TextField
            label="Código de rastreio"
            fullWidth
            value={form.codigoRastreio}
            onChange={(e) => alterarCampo("codigoRastreio", e.target.value)}
          />

          <TextField
            label="Observação"
            fullWidth
            multiline
            minRows={2}
            placeholder="Ex.: caixa grande, frágil, deixada no depósito..."
            value={form.observacao}
            onChange={(e) => alterarCampo("observacao", e.target.value)}
          />

          {erro && (
            <Typography sx={{ color: "#DC2626", fontSize: 14 }}>
              {erro}
            </Typography>
          )}
        </Box>
      </FormDialog>

      <Dialog
        open={confirmOpen}
        onClose={() => !retiradaLoading && setConfirmOpen(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: "#0F172A" }}>
          Registrar retirada
        </DialogTitle>

        <DialogContent>
          {selecionada && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Typography sx={{ color: "#475569" }}>
                Confirme que {selecionada.nomeMorador} (
                {formatarApartamento(selecionada.bloco, selecionada.numeroApartamento, selecionada.tipoUnidade)}
                ) retirou a encomenda.
              </Typography>

              {selecionada.exigeCodigo && (
                <TextField
                  label="Código de retirada"
                  value={codigoRetirada}
                  onChange={(e) =>
                    setCodigoRetirada(
                      e.target.value.replace(/\D/g, "").slice(0, 4)
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") confirmarRetirada();
                  }}
                  autoFocus
                  fullWidth
                  placeholder="0000"
                  inputProps={{
                    inputMode: "numeric",
                    maxLength: 4,
                    style: { letterSpacing: 8, fontSize: 22, textAlign: "center" },
                  }}
                  helperText={
                    isPorteiro
                      ? "O morador vê este código no aplicativo, na encomenda."
                      : "O morador vê este código no aplicativo. Deixe em branco para confirmar sem ele."
                  }
                />
              )}

              {erroRetirada && (
                <Typography sx={{ color: "#DC2626", fontSize: 14 }}>
                  {erroRetirada}
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setConfirmOpen(false)}
            disabled={retiradaLoading}
            sx={{ textTransform: "none" }}
          >
            Cancelar
          </Button>

          <Button
            variant="contained"
            onClick={confirmarRetirada}
            disabled={retiradaLoading}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            {retiradaLoading ? "Registrando..." : "Confirmar retirada"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={visualizarOpen}
        onClose={() => setVisualizarOpen(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: "#0F172A" }}>
          Detalhes da encomenda
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ py: 3 }}>
          {selecionada && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Box>
                <StatusEncomendaChip status={selecionada.status} />
              </Box>

              <Detalhe titulo="Morador">{selecionada.nomeMorador}</Detalhe>
              <Detalhe titulo="Unidade">
                {selecionada.apartamento}
              </Detalhe>
              {isSuperAdmin && (
                <Detalhe titulo="Condomínio">
                  {selecionada.nomeCondominio}
                </Detalhe>
              )}
              <Detalhe titulo="Transportadora">
                {selecionada.transportadora}
              </Detalhe>
              <Detalhe titulo="Código de rastreio">
                {selecionada.codigoRastreio}
              </Detalhe>
              <Detalhe titulo="Observação">{selecionada.observacao}</Detalhe>

              <Divider />

              <HistoricoEncomenda encomenda={selecionada} />
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: "1px solid #E2E8F0" }}>
          <Button
            onClick={() => setVisualizarOpen(false)}
            variant="outlined"
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Fechar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(aviso)}
        onClose={() => !avisando && setAviso(null)}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: "#0F172A" }}>
          {aviso?.nova ? "Encomenda registrada" : "Avisar morador"}
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ py: 3 }}>
          {aviso && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Typography>
                {aviso.nova
                  ? "Avise agora "
                  : "Avisar "}
                <b>{aviso.encomenda.nomeMorador}</b> ({aviso.encomenda.apartamento})
                {" "}pelo WhatsApp
                {somenteDigitos(aviso.encomenda.whatsAppMorador)
                  ? ` — ${formatarTelefone(aviso.encomenda.whatsAppMorador)}`
                  : ""}
                .
              </Typography>

              {!somenteDigitos(aviso.encomenda.whatsAppMorador) && (
                <Typography sx={{ color: "#DC2626", fontSize: 14 }}>
                  Este morador não tem WhatsApp cadastrado. Atualize o
                  cadastro para poder avisar.
                </Typography>
              )}

              <TextField
                label="Mensagem"
                fullWidth
                multiline
                minRows={4}
                value={aviso.mensagem}
                onChange={(e) =>
                  setAviso((atual) => ({ ...atual, mensagem: e.target.value }))
                }
              />

              <Typography variant="caption" color="text.secondary">
                O WhatsApp abre com a mensagem pronta, no WhatsApp que estiver
                conectado neste computador. É só tocar em enviar.
              </Typography>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: "1px solid #E2E8F0" }}>
          <Button
            onClick={() => setAviso(null)}
            disabled={avisando}
            variant="outlined"
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            {aviso?.nova ? "Agora não" : "Cancelar"}
          </Button>

          <Button
            onClick={enviarAviso}
            disabled={
              avisando || !somenteDigitos(aviso?.encomenda?.whatsAppMorador)
            }
            variant="contained"
            startIcon={<WhatsAppIcon />}
            sx={{
              textTransform: "none",
              borderRadius: 2,
              backgroundColor: "#25D366",
              "&:hover": { backgroundColor: "#128C7E" },
            }}
          >
            Avisar no WhatsApp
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
