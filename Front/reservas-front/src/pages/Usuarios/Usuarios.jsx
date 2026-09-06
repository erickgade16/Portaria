import { useEffect, useState } from "react";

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

const API_URL = "https://localhost:7232/api";

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [visualizarOpen, setVisualizarOpen] =
    useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [modoEdicao, setModoEdicao] = useState(false);

  const [usuarioSelecionado, setUsuarioSelecionado] =
    useState(null);

  const [erro, setErro] = useState("");

  const [form, setForm] = useState({
    nome: "",
    email: "",
    whatsapp: "",
    perfil: 0,
  });

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  function obterHeaders() {
    const token = localStorage.getItem("token");

    return {
      "Content-Type": "application/json",

      ...(token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : {}),
    };
  }

  async function tratarErroResponse(
    response,
    mensagemPadrao
  ) {
    const texto = await response.text();

    if (!texto) {
      throw new Error(mensagemPadrao);
    }

    try {
      const erroResponse = JSON.parse(texto);

      if (erroResponse?.errors) {
        const mensagens = Object.values(
          erroResponse.errors
        ).flat();

        if (mensagens.length > 0) {
          throw new Error(mensagens[0]);
        }
      }

      if (typeof erroResponse === "string") {
        throw new Error(erroResponse);
      }

      if (erroResponse?.message) {
        throw new Error(erroResponse.message);
      }

      if (erroResponse?.title) {
        throw new Error(erroResponse.title);
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error(texto);
      }

      throw error;
    }

    throw new Error(mensagemPadrao);
  }

  async function obterJson(response) {
    const texto = await response.text();

    if (!texto) {
      return null;
    }

    return JSON.parse(texto);
  }

  function mostrarMensagem(
    message,
    severity = "success"
  ) {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  }

  async function carregarUsuarios() {
    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/Usuarios`,
        {
          headers: obterHeaders(),
        }
      );

      if (!response.ok) {
        await tratarErroResponse(
          response,
          "Não foi possível carregar os usuários."
        );
      }

      const data = await obterJson(response);

      setUsuarios(
        Array.isArray(data) ? data : []
      );
    } catch (error) {
      console.error(error);

      mostrarMensagem(
        error?.message ||
          "Erro ao carregar usuários.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarUsuarios();
  }, []);

  function obterNomePerfil(perfil) {
    switch (Number(perfil)) {
      case 0:
        return "Sem perfil";

      case 2:
        return "Administrador";

      case 3:
        return "Porteiro";

      case 4:
        return "Morador";

      default:
        return "Sem perfil";
    }
  }

  function abrirNovo() {
    setModoEdicao(false);
    setUsuarioSelecionado(null);
    setErro("");

    setForm({
      nome: "",
      email: "",
      whatsapp: "",
      perfil: 0,
    });

    setDialogOpen(true);
  }

  function abrirEdicao(usuario) {
    setModoEdicao(true);
    setUsuarioSelecionado(usuario);
    setErro("");

    setForm({
      nome: usuario?.nome || "",
      email: usuario?.email || "",
      whatsapp: usuario?.whatsapp || "",
      perfil:
        usuario?.perfil === null ||
        usuario?.perfil === undefined
          ? 0
          : Number(usuario.perfil),
    });

    setDialogOpen(true);
  }

  function abrirVisualizacao(usuario) {
    setUsuarioSelecionado(usuario);
    setVisualizarOpen(true);
  }

  function fecharDialog() {
    if (saving) {
      return;
    }

    setDialogOpen(false);
    setErro("");
  }

  function alterarCampo(campo, valor) {
    setForm((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  function validarFormulario() {
    if (!form.nome.trim()) {
      return "Informe o nome.";
    }

    if (!form.email.trim()) {
      return "Informe o e-mail.";
    }

    return null;
  }

  async function criarUsuario() {
    const body = {
      nome: form.nome.trim(),
      email: form.email.trim() || null,
      whatsApp: form.whatsapp.trim() || null,
      perfil: Number(form.perfil),
      ativo: true,
    };

    const response = await fetch(
      `${API_URL}/Usuarios`,
      {
        method: "POST",
        headers: obterHeaders(),
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      await tratarErroResponse(
        response,
        "Não foi possível criar o usuário."
      );
    }

    return obterJson(response);
  }

  async function editarUsuario(id) {
    const body = {
      nome: form.nome.trim(),
      email: form.email.trim() || null,
      whatsApp: form.whatsapp.trim() || null,
      perfil: Number(form.perfil),
    };

    const response = await fetch(
      `${API_URL}/Usuarios/${id}`,
      {
        method: "PUT",
        headers: obterHeaders(),
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      await tratarErroResponse(
        response,
        "Não foi possível editar o usuário."
      );
    }

    return true;
  }

  async function salvar() {
    setErro("");

    const erroValidacao =
      validarFormulario();

    if (erroValidacao) {
      setErro(erroValidacao);

      mostrarMensagem(
        erroValidacao,
        "error"
      );

      return;
    }

    try {
      setSaving(true);

      if (modoEdicao) {
        if (!usuarioSelecionado?.id) {
          throw new Error(
            "Usuário não selecionado."
          );
        }

        await editarUsuario(
          usuarioSelecionado.id
        );

        mostrarMensagem(
          "Usuário atualizado com sucesso."
        );
      } else {
        await criarUsuario();

        mostrarMensagem(
          "Usuário criado com sucesso."
        );
      }

      setDialogOpen(false);
      setUsuarioSelecionado(null);
      setErro("");

      setForm({
        nome: "",
        email: "",
        whatsapp: "",
        perfil: 0,
      });

      await carregarUsuarios();
    } catch (error) {
      console.error(error);

      setErro(
        error?.message ||
          "Não foi possível salvar o usuário."
      );

      mostrarMensagem(
        error?.message ||
          "Não foi possível salvar o usuário.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  function solicitarAlteracaoStatus(usuario) {
    setUsuarioSelecionado(usuario);
    setConfirmOpen(true);
  }

  async function alterarStatus() {
    if (!usuarioSelecionado?.id) {
      return;
    }

    try {
      setStatusLoading(true);

      const response = await fetch(
        `${API_URL}/Usuarios/${usuarioSelecionado.id}/status`,
        {
          method: "PATCH",
          headers: obterHeaders(),
        }
      );

      if (!response.ok) {
        await tratarErroResponse(
          response,
          "Não foi possível alterar o status."
        );
      }

      setConfirmOpen(false);

      mostrarMensagem(
        usuarioSelecionado.ativo
          ? "Usuário desativado."
          : "Usuário ativado."
      );

      setUsuarioSelecionado(null);

      await carregarUsuarios();
    } catch (error) {
      console.error(error);

      mostrarMensagem(
        error?.message ||
          "Erro ao alterar status.",
        "error"
      );
    } finally {
      setStatusLoading(false);
    }
  }

  const columns = [
    {
      field: "nome",
      label: "Nome",
    },

    {
      field: "email",
      label: "E-mail",
      render: (row) =>
        row.email || "Não informado",
    },

    {
      field: "whatsapp",
      label: "WhatsApp",
      render: (row) =>
        row.whatsapp || "Não informado",
    },

    {
      field: "perfil",
      label: "Perfil",
      render: (row) =>
        obterNomePerfil(row.perfil),
    },

    {
      field: "ativo",
      label: "Status",
      render: (row) => (
        <StatusSwitch
          checked={Boolean(row.ativo)}
          onChange={() =>
            solicitarAlteracaoStatus(row)
          }
          labelAtivo="Ativo"
          labelInativo="Inativo"
        />
      ),
    },

    {
      field: "acoes",
      label: "Ações",
      render: (row) => (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.5,
          }}
        >
          <Tooltip title="Visualizar">
            <IconButton
              size="small"
              onClick={() =>
                abrirVisualizacao(row)
              }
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

          <Tooltip title="Editar">
            <IconButton
              size="small"
              onClick={() =>
                abrirEdicao(row)
              }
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
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <PageTable
        titulo="Usuários"
        descricao="Gerencie os usuários e seus respectivos perfis."
        textoBotao="Novo usuário"
        onClick={abrirNovo}
        columns={columns}
        rows={usuarios}
        loading={loading}
        emptyMessage="Nenhum usuário encontrado."
        search={{
          enabled: true,
          placeholder: "Buscar usuário...",
          fields: [
            "nome",
            "email",
            "whatsapp",
          ],
        }}
        filters={[
          {
            field: "ativo",
            label: "Status",
            options: [
              {
                value: "todos",
                label: "Todos",
              },
              {
                value: true,
                label: "Ativos",
              },
              {
                value: false,
                label: "Inativos",
              },
            ],
          },

          {
            field: "perfil",
            label: "Perfil",
            options: [
              {
                value: "todos",
                label: "Todos",
              },
              {
                value: 0,
                label: "Sem perfil",
              },
              {
                value: 2,
                label: "Administrador",
              },
              {
                value: 3,
                label: "Porteiro",
              },
              {
                value: 4,
                label: "Morador",
              },
            ],
          },
        ]}
        sortOptions={[
          {
            field: "nome",
            label: "Nome",
          },
          {
            field: "email",
            label: "E-mail",
          },
        ]}
      />

      <FormDialog
        open={dialogOpen}
        title={
          modoEdicao
            ? "Editar usuário"
            : "Novo usuário"
        }
        onClose={fecharDialog}
        onSubmit={salvar}
        loading={saving}
        submitText={
          modoEdicao
            ? "Salvar alterações"
            : "Cadastrar"
        }
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
            mt: 1,
          }}
        >
          <TextField
            label="Nome"
            fullWidth
            required
            value={form.nome}
            onChange={(event) =>
              alterarCampo(
                "nome",
                event.target.value
              )
            }
            error={Boolean(
              erro && !form.nome.trim()
            )}
          />

          <TextField
            label="E-mail"
            type="email"
            fullWidth
            required
            value={form.email}
            onChange={(event) =>
              alterarCampo(
                "email",
                event.target.value
              )
            }
            error={Boolean(
              erro && !form.email.trim()
            )}
          />

          <TextField
            label="WhatsApp"
            fullWidth
            value={form.whatsapp}
            onChange={(event) =>
              alterarCampo(
                "whatsapp",
                event.target.value
              )
            }
            helperText="Opcional"
          />

          <FormControl fullWidth required>
            <InputLabel>
              Perfil
            </InputLabel>

            <Select
              value={Number(form.perfil)}
              label="Perfil"
              onChange={(event) =>
                alterarCampo(
                  "perfil",
                  Number(event.target.value)
                )
              }
            >
              <MenuItem value={0}>
                Sem perfil
              </MenuItem>

              <MenuItem value={2}>
                Administrador
              </MenuItem>

              <MenuItem value={3}>
                Porteiro
              </MenuItem>

              <MenuItem value={4}>
                Morador
              </MenuItem>
            </Select>
          </FormControl>

          {erro && (
            <Typography
              sx={{
                color: "#DC2626",
                fontSize: 14,
              }}
            >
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
            ? "O usuário deixará de estar ativo no sistema."
            : "O usuário voltará a ficar ativo no sistema."
        }
        onClose={() =>
          setConfirmOpen(false)
        }
        onConfirm={alterarStatus}
        loading={statusLoading}
      />

      <Dialog
        open={visualizarOpen}
        onClose={() =>
          setVisualizarOpen(false)
        }
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: 3,
          },
        }}
      >
        <DialogTitle
          sx={{
            fontWeight: 700,
            color: "#0F172A",
          }}
        >
          Detalhes do usuário
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ py: 3 }}>
          {usuarioSelecionado && (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Nome
                </Typography>

                <Typography fontWeight={600}>
                  {usuarioSelecionado.nome}
                </Typography>
              </Box>

              <Divider />

              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  E-mail
                </Typography>

                <Typography>
                  {usuarioSelecionado.email ||
                    "Não informado"}
                </Typography>
              </Box>

              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  WhatsApp
                </Typography>

                <Typography>
                  {usuarioSelecionado.whatsapp ||
                    "Não informado"}
                </Typography>
              </Box>

              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Perfil
                </Typography>

                <Typography fontWeight={600}>
                  {obterNomePerfil(
                    usuarioSelecionado.perfil
                  )}
                </Typography>
              </Box>

              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Status
                </Typography>

                <Typography
                  fontWeight={600}
                  sx={{
                    color:
                      usuarioSelecionado.ativo
                        ? "#16A34A"
                        : "#DC2626",
                  }}
                >
                  {usuarioSelecionado.ativo
                    ? "Ativo"
                    : "Inativo"}
                </Typography>
              </Box>

              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Data de cadastro
                </Typography>

                <Typography>
                  {usuarioSelecionado.dataCadastro
                    ? new Date(
                        usuarioSelecionado.dataCadastro
                      ).toLocaleDateString(
                        "pt-BR"
                      )
                    : "Não informado"}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            borderTop: "1px solid #E2E8F0",
          }}
        >
          <Button
            onClick={() =>
              setVisualizarOpen(false)
            }
            variant="outlined"
            sx={{
              textTransform: "none",
              borderRadius: 2,
              color: "#2563EB",
              borderColor: "#2563EB",

              "&:hover": {
                borderColor: "#1D4ED8",
                backgroundColor: "#EFF6FF",
              },
            }}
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
          setSnackbar((anterior) => ({
            ...anterior,
            open: false,
          }))
        }
      />
    </Box>
  );
}