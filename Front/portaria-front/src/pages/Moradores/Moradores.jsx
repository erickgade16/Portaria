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
  Select,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";

import PageTable from "../../components/PageTable";
import FormDialog from "../../components/FormDialog";
import StatusSwitch from "../../components/StatusSwitch";
import StatusChip from "../../components/StatusChip";
import ConfirmDialog from "../../components/ConfirmDialog";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  alterarStatusUsuario,
  buscarApartamentos,
  buscarCondominios,
  buscarUsuarios,
  criarUsuario,
  editarUsuario,
} from "../../services/api";
import {
  PERFIL,
  formatarApartamento,
  formatarDataHora,
  formatarTelefone,
  somenteDigitos,
  telefoneValido,
} from "../../utils/perfis";
import {
  TIPOS_UNIDADE,
  nomeTipoUnidade,
  obterTipoUnidade,
  tipoUnidadeMaisComum,
  tipoUnidadePadraoDoCondominio,
} from "../../utils/unidades";

const formularioInicial = {
  nome: "",
  whatsApp: "",
  email: "",
  senha: "",
  condominioId: "",
  bloco: "",
  numeroApartamento: "",
  tipoUnidade: 1,
};

function Detalhe({ titulo, children }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {titulo}
      </Typography>

      <Typography>{children || "Não informado"}</Typography>
    </Box>
  );
}

/**
 * Cadastro de moradores. O morador não acessa o sistema: ele só é
 * cadastrado para receber o aviso de encomenda no WhatsApp.
 * O apartamento é informado por bloco/número: se ainda não existir
 * no condomínio, a API cria na hora.
 * Porteiro também cadastra e edita moradores do próprio condomínio.
 */
export default function Moradores() {
  const { isSuperAdmin, usuario: usuarioLogado } = useAuth();

  // SuperAdmin, Administrador e Porteiro cadastram moradores.
  const podeEditar = true;

  const [moradores, setMoradores] = useState([]);
  const [condominios, setCondominios] = useState([]);
  const [apartamentos, setApartamentos] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [visualizarOpen, setVisualizarOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [modoEdicao, setModoEdicao] = useState(false);
  const [selecionado, setSelecionado] = useState(null);

  const [erro, setErro] = useState("");
  const [form, setForm] = useState(formularioInicial);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  function mostrarMensagem(message, severity = "success") {
    setSnackbar({ open: true, message, severity });
  }

  async function carregarMoradores() {
    try {
      setLoading(true);

      const data = await buscarUsuarios({ perfil: PERFIL.MORADOR });

      setMoradores(
        (Array.isArray(data) ? data : []).map((m) => ({
          ...m,
          apartamento: formatarApartamento(m.bloco, m.numeroApartamento, m.tipoUnidade),
          whatsAppFormatado: formatarTelefone(m.whatsApp),
        }))
      );
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Erro ao carregar moradores.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  async function carregarApoio() {
    if (!podeEditar) return;

    try {
      const [listaApartamentos, listaCondominios] = await Promise.all([
        buscarApartamentos(),
        isSuperAdmin ? buscarCondominios() : Promise.resolve([]),
      ]);

      setApartamentos(
        Array.isArray(listaApartamentos) ? listaApartamentos : []
      );
      setCondominios(
        Array.isArray(listaCondominios) ? listaCondominios : []
      );
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    carregarMoradores();
    carregarApoio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apartamento digitado já existe? (null = novo, undefined = nada digitado)
  const apartamentoDigitado = useMemo(() => {
    const numero = form.numeroApartamento.trim();

    if (!numero) return undefined;

    const condominioId = isSuperAdmin
      ? Number(form.condominioId)
      : usuarioLogado?.condominioId;

    const bloco = form.bloco.trim() || null;

    return (
      apartamentos.find(
        (a) =>
          a.condominioId === condominioId &&
          (a.bloco || null) === bloco &&
          a.numero === numero
      ) ?? null
    );
  }, [
    apartamentos,
    form.bloco,
    form.numeroApartamento,
    form.condominioId,
    isSuperAdmin,
    usuarioLogado?.condominioId,
  ]);

  function textoAjudaApartamento() {
    if (isSuperAdmin && !form.condominioId) {
      return "Selecione o condomínio primeiro.";
    }

    if (apartamentoDigitado === undefined) {
      return "Se a unidade ainda não existir, ele será cadastrado automaticamente.";
    }

    if (apartamentoDigitado === null) {
      return "Unidade nova: será cadastrado junto com o morador.";
    }

    if (!apartamentoDigitado.ativo) {
      return "Esta unidade está inativa. Ative-a na tela de Unidades.";
    }

    const qtd = apartamentoDigitado.quantidadeMoradores ?? 0;

    return qtd === 0
      ? "Unidade já cadastrada, ainda sem moradores."
      : `Unidade já cadastrada (${qtd} morador${qtd > 1 ? "es" : ""}).`;
  }

  function abrirNovo() {
    setModoEdicao(false);
    setSelecionado(null);
    setErro("");
    setForm({
      ...formularioInicial,
      // Sugere o tipo mais comum das unidades já cadastradas.
      tipoUnidade: tipoUnidadeMaisComum(apartamentos),
    });
    setDialogOpen(true);
  }

  function abrirEdicao(morador) {
    setModoEdicao(true);
    setSelecionado(morador);
    setErro("");
    setForm({
      nome: morador.nome || "",
      whatsApp: formatarTelefone(morador.whatsApp),
      email: morador.email || "",
      senha: "",
      condominioId: morador.condominioId ?? "",
      bloco: morador.bloco || "",
      numeroApartamento: morador.numeroApartamento || "",
      tipoUnidade: morador.tipoUnidade ?? 1,
    });
    setDialogOpen(true);
  }

  function abrirVisualizacao(morador) {
    setSelecionado(morador);
    setVisualizarOpen(true);
  }

  function alterarCampo(campo, valor) {
    setForm((anterior) => ({ ...anterior, [campo]: valor }));
  }

  function validarFormulario() {
    if (!form.nome.trim()) return "Informe o nome.";

    if (!somenteDigitos(form.whatsApp)) {
      return "Informe o WhatsApp do morador.";
    }

    if (!telefoneValido(form.whatsApp)) {
      return "WhatsApp inválido. Use DDD + número, ex.: (11) 98873-3392.";
    }

    if (form.senha) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        return "Informe um e-mail válido para o morador acessar o aplicativo.";
      }

      if (form.senha.length < 6) {
        return "A senha deve ter pelo menos 6 caracteres.";
      }
    }

    if (isSuperAdmin && !form.condominioId) {
      return "Selecione o condomínio.";
    }

    if (!form.numeroApartamento.trim()) {
      return "Informe a unidade do morador.";
    }

    return null;
  }

  async function salvar() {
    setErro("");

    const erroValidacao = validarFormulario();

    if (erroValidacao) {
      setErro(erroValidacao);
      return;
    }

    const dados = {
      ...form,
      perfil: PERFIL.MORADOR,
      // A API guarda só os dígitos do WhatsApp.
      whatsApp: somenteDigitos(form.whatsApp),
      email: form.email.trim() || null,
      senha: form.senha || null,
      condominioId: isSuperAdmin ? form.condominioId : null,
      apartamentoId: null,
      tipoUnidade: Number(form.tipoUnidade) || 1,
    };

    try {
      setSaving(true);

      if (modoEdicao) {
        await editarUsuario(selecionado.id, dados);
        mostrarMensagem(`Morador ${form.nome.trim()} atualizado.`);
      } else {
        await criarUsuario(dados);
        mostrarMensagem(`Morador ${form.nome.trim()} cadastrado.`);
      }

      setDialogOpen(false);
      setSelecionado(null);
      setForm(formularioInicial);

      await Promise.all([carregarMoradores(), carregarApoio()]);
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Não foi possível salvar o morador.");
    } finally {
      setSaving(false);
    }
  }

  function solicitarAlteracaoStatus(morador) {
    setSelecionado(morador);
    setConfirmOpen(true);
  }

  async function alterarStatus() {
    if (!selecionado?.id) return;

    try {
      setStatusLoading(true);

      await alterarStatusUsuario(selecionado.id);

      setConfirmOpen(false);
      mostrarMensagem(
        selecionado.ativo
          ? `${selecionado.nome} foi desativado e deixa de receber avisos.`
          : `${selecionado.nome} foi ativado.`
      );

      setSelecionado(null);
      await carregarMoradores();
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Erro ao alterar status.",
        "error"
      );
    } finally {
      setStatusLoading(false);
    }
  }

  const columns = [
    { field: "apartamento", label: "Unidade" },
    { field: "nome", label: "Nome" },
    {
      field: "whatsAppFormatado",
      label: "WhatsApp",
      render: (row) => row.whatsAppFormatado || "—",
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
      field: "ativo",
      label: "Status",
      render: (row) =>
        podeEditar ? (
          <StatusSwitch
            checked={Boolean(row.ativo)}
            onChange={() => solicitarAlteracaoStatus(row)}
            labelAtivo="Ativo"
            labelInativo="Inativo"
          />
        ) : (
          <StatusChip
            ativo={row.ativo}
            labelAtivo="Ativo"
            labelInativo="Inativo"
          />
        ),
    },
    {
      field: "acoes",
      label: "Ações",
      render: (row) => (
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Tooltip title="Visualizar">
            <IconButton
              size="small"
              onClick={() => abrirVisualizacao(row)}
              sx={{
                color: "#64748B",
                "&:hover": { backgroundColor: "#EFF6FF", color: "#2563EB" },
              }}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {podeEditar && (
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
          )}
        </Box>
      ),
    },
  ];

  const blocos = [
    ...new Set(moradores.map((m) => m.bloco).filter(Boolean)),
  ].sort();

  // Apartamentos que têm morador, para o filtro (com o condomínio quando
  // o SuperAdmin vê vários).
  const apartamentosFiltro = [
    ...new Map(
      moradores
        .filter((m) => m.apartamentoId)
        .map((m) => [
          m.apartamentoId,
          {
            value: m.apartamentoId,
            label: `${m.apartamento}${
              isSuperAdmin && m.nomeCondominio ? ` — ${m.nomeCondominio}` : ""
            }`,
          },
        ])
    ).values(),
  ].sort((a, b) =>
    a.label.localeCompare(b.label, "pt-BR", { numeric: true })
  );

  const camposApartamentoBloqueados = isSuperAdmin && !form.condominioId;

  return (
    <Box>
      <PageTable
        titulo="Moradores"
        descricao={
          podeEditar
            ? "Cadastre os moradores e a unidade de cada um."
            : "Consulte quem mora em cada unidade."
        }
        textoBotao={podeEditar ? "Novo morador" : undefined}
        onClick={abrirNovo}
        columns={columns}
        rows={moradores}
        loading={loading}
        emptyMessage="Nenhum morador cadastrado."
        search={{
          enabled: true,
          placeholder: "Buscar por nome, apartamento ou WhatsApp...",
          fields: [
            "nome",
            "apartamento",
            "numeroApartamento",
            "whatsApp",
            "whatsAppFormatado",
          ],
        }}
        filters={[
          ...(apartamentosFiltro.length > 0
            ? [
                {
                  field: "apartamentoId",
                  label: "Unidade",
                  searchable: true,
                  largura: 200,
                  options: [
                    { value: "todos", label: "Todos" },
                    ...apartamentosFiltro,
                  ],
                },
              ]
            : []),
          {
            field: "tipoUnidade",
            label: "Tipo de unidade",
            options: [
              { value: "todos", label: "Todos" },
              ...TIPOS_UNIDADE.map((t) => ({ value: t.valor, label: t.nome })),
            ],
          },
          ...(blocos.length > 0
            ? [
                {
                  field: "bloco",
                  label: "Bloco / quadra",
                  options: [
                    { value: "todos", label: "Todos" },
                    ...blocos.map((b) => ({ value: b, label: b })),
                  ],
                },
              ]
            : []),
          ...(podeEditar
            ? [
                {
                  field: "ativo",
                  label: "Status",
                  options: [
                    { value: "todos", label: "Todos" },
                    { value: true, label: "Ativos" },
                    { value: false, label: "Inativos" },
                  ],
                },
              ]
            : []),
          ...(isSuperAdmin
            ? [
                {
                  field: "condominioId",
                  label: "Condomínio",
                  options: [
                    { value: "todos", label: "Todos" },
                    ...condominios.map((c) => ({
                      value: c.id,
                      label: c.nome,
                    })),
                  ],
                },
              ]
            : []),
        ]}
        sortOptions={[
          { field: "apartamento", label: "Unidade" },
          { field: "nome", label: "Nome" },
        ]}
      />

      <FormDialog
        open={dialogOpen}
        title={modoEdicao ? "Editar morador" : "Novo morador"}
        onClose={() => !saving && setDialogOpen(false)}
        onSubmit={salvar}
        loading={saving}
        submitText={modoEdicao ? "Salvar alterações" : "Cadastrar"}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}>
          {isSuperAdmin && (
            <FormControl fullWidth required>
              <InputLabel>Condomínio</InputLabel>

              <Select
                value={form.condominioId}
                label="Condomínio"
                onChange={(e) => {
                  const id = e.target.value;
                  const condominio = condominios.find((c) => c.id === id);

                  setForm((anterior) => ({
                    ...anterior,
                    condominioId: id,
                    tipoUnidade: tipoUnidadePadraoDoCondominio(
                      condominio?.tipo
                    ),
                  }));
                }}
              >
                {condominios.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.nome}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <FormControl fullWidth>
            <InputLabel>Tipo de unidade</InputLabel>

            <Select
              value={form.tipoUnidade}
              label="Tipo de unidade"
              disabled={
                camposApartamentoBloqueados ||
                Boolean(apartamentoDigitado)
              }
              onChange={(e) => alterarCampo("tipoUnidade", e.target.value)}
            >
              {TIPOS_UNIDADE.map((t) => (
                <MenuItem key={t.valor} value={t.valor}>
                  {t.nome}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Box>
            <Box sx={{ display: "flex", gap: 2 }}>
              <TextField
                label={obterTipoUnidade(form.tipoUnidade).campoBloco}
                sx={{ flex: 1 }}
                placeholder="Opcional"
                disabled={camposApartamentoBloqueados}
                value={form.bloco}
                onChange={(e) => alterarCampo("bloco", e.target.value)}
              />

              <TextField
                label={nomeTipoUnidade(form.tipoUnidade)}
                required
                sx={{ flex: 1 }}
                placeholder={obterTipoUnidade(form.tipoUnidade).exemploNumero}
                disabled={camposApartamentoBloqueados}
                value={form.numeroApartamento}
                onChange={(e) =>
                  alterarCampo("numeroApartamento", e.target.value)
                }
              />
            </Box>

            <Typography
              sx={{
                mt: 0.75,
                ml: 1.75,
                fontSize: 12,
                color:
                  apartamentoDigitado && !apartamentoDigitado.ativo
                    ? "#DC2626"
                    : "#64748B",
              }}
            >
              {textoAjudaApartamento()}
            </Typography>
          </Box>

          <Divider />

          <TextField
            label="Nome"
            fullWidth
            required
            value={form.nome}
            onChange={(e) => alterarCampo("nome", e.target.value)}
          />

          <TextField
            label="WhatsApp"
            fullWidth
            required
            placeholder="(11) 98873-3392"
            helperText="O aviso de encomenda chega neste número."
            inputProps={{ inputMode: "tel" }}
            value={form.whatsApp}
            onChange={(e) =>
              alterarCampo("whatsApp", formatarTelefone(e.target.value))
            }
          />

          <Divider />

          <Typography sx={{ fontWeight: 600, color: "#0F172A" }}>
            Acesso ao aplicativo (opcional)
          </Typography>

          <TextField
            label="E-mail"
            type="email"
            fullWidth
            value={form.email}
            onChange={(e) => alterarCampo("email", e.target.value)}
          />

          <TextField
            label={modoEdicao ? "Nova senha" : "Senha"}
            type="password"
            fullWidth
            autoComplete="new-password"
            helperText={
              modoEdicao
                ? "Deixe em branco para manter a senha atual."
                : "Com e-mail e senha o morador entra no aplicativo. Mínimo de 6 caracteres."
            }
            value={form.senha}
            onChange={(e) => alterarCampo("senha", e.target.value)}
          />

          {erro && (
            <Typography sx={{ color: "#DC2626", fontSize: 14 }}>
              {erro}
            </Typography>
          )}
        </Box>
      </FormDialog>

      <ConfirmDialog
        open={confirmOpen}
        title={selecionado?.ativo ? "Desativar morador?" : "Ativar morador?"}
        message={
          selecionado?.ativo
            ? "O morador deixa de aparecer no registro de encomendas e não recebe mais avisos."
            : "O morador volta a receber encomendas e avisos no WhatsApp."
        }
        onClose={() => setConfirmOpen(false)}
        onConfirm={alterarStatus}
        loading={statusLoading}
      />

      <Dialog
        open={visualizarOpen}
        onClose={() => setVisualizarOpen(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: "#0F172A" }}>
          Detalhes do morador
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ py: 3 }}>
          {selecionado && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Detalhe titulo="Nome">{selecionado.nome}</Detalhe>
              <Detalhe titulo="Unidade">{selecionado.apartamento}</Detalhe>
              {isSuperAdmin && (
                <Detalhe titulo="Condomínio">
                  {selecionado.nomeCondominio}
                </Detalhe>
              )}
              <Detalhe titulo="WhatsApp">
                {selecionado.whatsAppFormatado}
              </Detalhe>
              <Detalhe titulo="Status">
                {selecionado.ativo ? "Ativo" : "Inativo"}
              </Detalhe>
              <Detalhe titulo="Data de cadastro">
                {formatarDataHora(selecionado.dataCadastro)}
              </Detalhe>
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
