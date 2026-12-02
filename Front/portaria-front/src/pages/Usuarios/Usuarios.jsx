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
import ConfirmDialog from "../../components/ConfirmDialog";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  alterarStatusUsuario,
  buscarCondominios,
  buscarUsuarios,
  criarUsuario,
  editarUsuario,
} from "../../services/api";
import {
  PERFIL,
  formatarDataHora,
  formatarTelefone,
  obterNomePerfil,
  somenteDigitos,
  telefoneValido,
} from "../../utils/perfis";

const formularioInicial = {
  nome: "",
  email: "",
  whatsApp: "",
  senha: "",
  perfil: PERFIL.PORTEIRO,
  condominioId: "",
};

function Detalhe({ titulo, children }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {titulo}
      </Typography>

      <Typography>{children}</Typography>
    </Box>
  );
}

export default function Usuarios() {
  const { isSuperAdmin, usuario: usuarioLogado } = useAuth();

  // Equipe que o usuário logado pode cadastrar.
  // Moradores ficam na aba Moradores.
  const perfisDisponiveis = isSuperAdmin
    ? [PERFIL.SUPER_ADMIN, PERFIL.ADMINISTRADOR, PERFIL.PORTEIRO]
    : [PERFIL.PORTEIRO];

  const [usuarios, setUsuarios] = useState([]);
  const [condominios, setCondominios] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [visualizarOpen, setVisualizarOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [modoEdicao, setModoEdicao] = useState(false);
  const [usuarioSelecionado, setUsuarioSelecionado] =
    useState(null);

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

  async function carregarUsuarios() {
    try {
      setLoading(true);

      const data = await buscarUsuarios();

      setUsuarios(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Erro ao carregar usuários.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  async function carregarApoio() {
    if (!isSuperAdmin) return;

    try {
      const listaCondominios = await buscarCondominios();

      setCondominios(
        Array.isArray(listaCondominios) ? listaCondominios : []
      );
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    carregarUsuarios();
    carregarApoio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Moradores têm aba própria; o Administrador só vê os porteiros.
  const linhas = useMemo(
    () => usuarios.filter((u) => perfisDisponiveis.includes(u.perfil)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [usuarios, isSuperAdmin]
  );

  const precisaCondominio =
    isSuperAdmin && Number(form.perfil) !== PERFIL.SUPER_ADMIN;


  function abrirNovo() {
    setModoEdicao(false);
    setUsuarioSelecionado(null);
    setErro("");
    setForm(formularioInicial);
    setDialogOpen(true);
  }

  function abrirEdicao(usuario) {
    setModoEdicao(true);
    setUsuarioSelecionado(usuario);
    setErro("");

    setForm({
      nome: usuario?.nome || "",
      email: usuario?.email || "",
      whatsApp: formatarTelefone(usuario?.whatsApp),
      senha: "",
      perfil: Number(usuario?.perfil ?? PERFIL.PORTEIRO),
      condominioId: usuario?.condominioId ?? "",
    });

    setDialogOpen(true);
  }

  function abrirVisualizacao(usuario) {
    setUsuarioSelecionado(usuario);
    setVisualizarOpen(true);
  }

  function fecharDialog() {
    if (saving) return;

    setDialogOpen(false);
    setErro("");
  }

  function alterarCampo(campo, valor) {
    setForm((anterior) => {
      return { ...anterior, [campo]: valor };
    });
  }

  function validarFormulario() {
    if (!form.nome.trim()) return "Informe o nome.";
    if (!form.email.trim()) return "Informe o e-mail.";

    if (!modoEdicao && form.senha.length < 6) {
      return "A senha deve ter pelo menos 6 caracteres.";
    }

    if (modoEdicao && form.senha && form.senha.length < 6) {
      return "A nova senha deve ter pelo menos 6 caracteres.";
    }

    if (form.whatsApp && !telefoneValido(form.whatsApp)) {
      return "WhatsApp inválido. Use DDD + número, ex.: (11) 98873-3392.";
    }

    if (precisaCondominio && !form.condominioId) {
      return "Selecione o condomínio.";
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
      whatsApp: somenteDigitos(form.whatsApp),
      condominioId: precisaCondominio ? form.condominioId : null,
      apartamentoId: null,
    };

    try {
      setSaving(true);

      if (modoEdicao) {
        await editarUsuario(usuarioSelecionado.id, dados);
        mostrarMensagem(`${form.nome.trim()} atualizado.`);
      } else {
        await criarUsuario(dados);
        mostrarMensagem(
          `${form.nome.trim()} adicionado à equipe. Ele já pode entrar com o e-mail cadastrado.`
        );
      }

      setDialogOpen(false);
      setUsuarioSelecionado(null);
      setForm(formularioInicial);

      await Promise.all([carregarUsuarios(), carregarApoio()]);
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Não foi possível salvar o usuário.");
    } finally {
      setSaving(false);
    }
  }

  function solicitarAlteracaoStatus(usuario) {
    setUsuarioSelecionado(usuario);
    setConfirmOpen(true);
  }

  async function alterarStatus() {
    if (!usuarioSelecionado?.id) return;

    try {
      setStatusLoading(true);

      await alterarStatusUsuario(usuarioSelecionado.id);

      setConfirmOpen(false);
      mostrarMensagem(
        usuarioSelecionado.ativo
          ? `${usuarioSelecionado.nome} foi desativado e não consegue mais entrar.`
          : `${usuarioSelecionado.nome} foi ativado e já pode entrar.`
      );

      setUsuarioSelecionado(null);
      await carregarUsuarios();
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
    { field: "nome", label: "Nome" },
    {
      field: "email",
      label: "E-mail",
      render: (row) => row.email || "Não informado",
    },
    {
      field: "perfil",
      label: "Perfil",
      render: (row) => obterNomePerfil(row.perfil),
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
      render: (row) => (
        <StatusSwitch
          checked={Boolean(row.ativo)}
          disabled={row.id === usuarioLogado?.id}
          onChange={() => solicitarAlteracaoStatus(row)}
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
                color: "var(--c-muted)",
                "&:hover": { backgroundColor: "var(--c-soft)", color: "#2563EB" },
              }}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Editar">
            <IconButton
              size="small"
              onClick={() => abrirEdicao(row)}
              sx={{
                color: "#2563EB",
                "&:hover": { backgroundColor: "var(--c-soft)", color: "#1D4ED8" },
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <PageTable
        titulo="Equipe"
        descricao={
          isSuperAdmin
            ? "Gerencie a equipe (administradores e porteiros) de todos os condomínios."
            : "Gerencie os porteiros do seu condomínio."
        }
        textoBotao="Novo membro da equipe"
        onClick={abrirNovo}
        columns={columns}
        rows={linhas}
        loading={loading}
        emptyMessage="Nenhum usuário encontrado."
        search={{
          enabled: true,
          placeholder: "Buscar por nome ou e-mail...",
          fields: ["nome", "email", "whatsApp"],
        }}
        filters={[
          {
            field: "ativo",
            label: "Status",
            options: [
              { value: "todos", label: "Todos" },
              { value: true, label: "Ativos" },
              { value: false, label: "Inativos" },
            ],
          },
          {
            field: "perfil",
            label: "Perfil",
            options: [
              { value: "todos", label: "Todos" },
              ...perfisDisponiveis.map((p) => ({
                value: p,
                label: obterNomePerfil(p),
              })),
            ],
          },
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
          { field: "nome", label: "Nome" },
          { field: "email", label: "E-mail" },
        ]}
      />

      <FormDialog
        open={dialogOpen}
        title={modoEdicao ? "Editar usuário" : "Novo usuário"}
        onClose={fecharDialog}
        onSubmit={salvar}
        loading={saving}
        submitText={modoEdicao ? "Salvar alterações" : "Cadastrar"}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}>
          <FormControl fullWidth required>
            <InputLabel>Perfil</InputLabel>

            <Select
              value={Number(form.perfil)}
              label="Perfil"
              disabled={
                modoEdicao && usuarioSelecionado?.id === usuarioLogado?.id
              }
              onChange={(event) =>
                alterarCampo("perfil", Number(event.target.value))
              }
            >
              {perfisDisponiveis.map((p) => (
                <MenuItem key={p} value={p}>
                  {obterNomePerfil(p)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Nome"
            fullWidth
            required
            value={form.nome}
            onChange={(e) => alterarCampo("nome", e.target.value)}
          />

          <TextField
            label="E-mail"
            type="email"
            fullWidth
            required
            helperText="Usado para entrar no sistema."
            value={form.email}
            onChange={(e) => alterarCampo("email", e.target.value)}
          />

          <TextField
            label="WhatsApp"
            fullWidth
            helperText="Opcional"
            placeholder="(11) 98873-3392"
            inputProps={{ inputMode: "tel" }}
            value={form.whatsApp}
            onChange={(e) =>
              alterarCampo("whatsApp", formatarTelefone(e.target.value))
            }
          />

          <TextField
            label={modoEdicao ? "Nova senha" : "Senha"}
            type="password"
            fullWidth
            required={!modoEdicao}
            helperText={
              modoEdicao
                ? "Deixe em branco para manter a senha atual."
                : "Mínimo de 6 caracteres."
            }
            value={form.senha}
            onChange={(e) => alterarCampo("senha", e.target.value)}
          />

          {precisaCondominio && (
            <FormControl fullWidth required>
              <InputLabel>Condomínio</InputLabel>

              <Select
                value={form.condominioId}
                label="Condomínio"
                onChange={(e) =>
                  alterarCampo("condominioId", e.target.value)
                }
              >
                {condominios.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.nome}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          {erro && (
            <Typography sx={{ color: "#DC2626", fontSize: 14 }}>
              {erro}
            </Typography>
          )}
        </Box>
      </FormDialog>

      <ConfirmDialog
        open={confirmOpen}
        title={
          usuarioSelecionado?.ativo
            ? "Desativar usuário?"
            : "Ativar usuário?"
        }
        message={
          usuarioSelecionado?.ativo
            ? "O usuário não vai mais conseguir entrar no sistema."
            : "O usuário voltará a conseguir entrar no sistema."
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
        <DialogTitle sx={{ fontWeight: 700, color: "var(--c-text)" }}>
          Detalhes do usuário
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ py: 3 }}>
          {usuarioSelecionado && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Detalhe titulo="Nome">{usuarioSelecionado.nome}</Detalhe>
              <Detalhe titulo="E-mail">
                {usuarioSelecionado.email || "Não informado"}
              </Detalhe>
              <Detalhe titulo="WhatsApp">
                {formatarTelefone(usuarioSelecionado.whatsApp) ||
                  "Não informado"}
              </Detalhe>
              <Detalhe titulo="Perfil">
                {obterNomePerfil(usuarioSelecionado.perfil)}
              </Detalhe>
              {usuarioSelecionado.nomeCondominio && (
                <Detalhe titulo="Condomínio">
                  {usuarioSelecionado.nomeCondominio}
                </Detalhe>
              )}
              <Detalhe titulo="Status">
                {usuarioSelecionado.ativo ? "Ativo" : "Inativo"}
              </Detalhe>
              <Detalhe titulo="Data de cadastro">
                {formatarDataHora(usuarioSelecionado.dataCadastro)}
              </Detalhe>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: "1px solid var(--c-border)" }}>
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
