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

// Em desenvolvimento pode apontar para o proxy do Vite (VITE_API_URL=/api).
const API_URL = import.meta.env.VITE_API_URL ?? "https://localhost:7232/api";

export default function Administradores() {
  const [administradores, setAdministradores] = useState([]);
  const [condominios, setCondominios] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [visualizarOpen, setVisualizarOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [modoEdicao, setModoEdicao] = useState(false);

  const [administradorSelecionado, setAdministradorSelecionado] =
    useState(null);

  const [form, setForm] = useState({
    nome: "",
    email: "",
    senha: "",
    condominioId: "",
  });

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const obterHeaders = () => {
    const token = sessionStorage.getItem("token");

    return {
      "Content-Type": "application/json",
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
    };
  };

  const mostrarMensagem = (
    message,
    severity = "success"
  ) => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  };

  const carregarAdministradores = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/Usuarios?perfil=2`,
        {
          headers: obterHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(
          "Não foi possível carregar os administradores."
        );
      }

      const data = await response.json();

      setAdministradores(data);
    } catch (error) {
      console.error(error);

      mostrarMensagem(
        error.message ||
          "Erro ao carregar administradores.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const carregarCondominios = async () => {
    try {
      const response = await fetch(
        `${API_URL}/Condominios`,
        {
          headers: obterHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(
          "Não foi possível carregar os condomínios."
        );
      }

      const data = await response.json();

      setCondominios(data);
    } catch (error) {
      console.error(error);

      mostrarMensagem(
        error.message ||
          "Erro ao carregar condomínios.",
        "error"
      );
    }
  };


  useEffect(() => {
    carregarAdministradores();
    carregarCondominios();
  }, []);


  const obterNomeCondominio = (condominioId) => {
    const condominio = condominios.find(
      (item) => item.id === condominioId
    );

    return condominio?.nome || "Não informado";
  };


  const abrirNovo = () => {
    setModoEdicao(false);
    setAdministradorSelecionado(null);

    setForm({
      nome: "",
      email: "",
      senha: "",
      condominioId: "",
    });

    setDialogOpen(true);
  };

  const abrirEdicao = (admin) => {
    setModoEdicao(true);
    setAdministradorSelecionado(admin);

    setForm({
      nome: admin.nome || "",
      email: admin.email || "",
      senha: "",
      condominioId: admin.condominioId || "",
    });

    setDialogOpen(true);
  };


  const abrirVisualizacao = (admin) => {
    setAdministradorSelecionado(admin);
    setVisualizarOpen(true);
  };


  const fecharDialog = () => {
    if (saving) return;

    setDialogOpen(false);
  };


  const alterarCampo = (campo, valor) => {
    setForm((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };

  const salvar = async () => {
    if (!form.nome.trim()) {
      mostrarMensagem(
        "Informe o nome do administrador.",
        "error"
      );
      return;
    }

    if (!form.email.trim()) {
      mostrarMensagem(
        "Informe o e-mail.",
        "error"
      );
      return;
    }


    if (!form.condominioId) {
      mostrarMensagem(
        "Selecione o condomínio.",
        "error"
      );
      return;
    }

    if (!modoEdicao && !form.senha.trim()) {
      mostrarMensagem(
        "Informe a senha.",
        "error"
      );
      return;
    }

    try {
      setSaving(true);

      const body = {
        nome: form.nome.trim(),
        email: form.email.trim(),
        condominioId: Number(form.condominioId),
        perfil: 2,
      };

      if (!modoEdicao && form.senha.trim()) {
        body.senha = form.senha.trim();
      }

      const url = modoEdicao
        ? `${API_URL}/Usuarios/${administradorSelecionado.id}`
        : `${API_URL}/Usuarios`;

      const method = modoEdicao
        ? "PUT"
        : "POST";

      const response = await fetch(url, {
        method,
        headers: obterHeaders(),
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        let mensagem =
          "Não foi possível salvar o administrador.";

        try {
          const erro = await response.json();

          if (erro?.errors) {
            const mensagens = Object.values(
              erro.errors
            ).flat();

            if (mensagens.length > 0) {
              mensagem = mensagens[0];
            }
          } else {
            mensagem =
              erro?.message ||
              erro?.title ||
              mensagem;
          }
        } catch {
        }

        throw new Error(mensagem);
      }

      setDialogOpen(false);

      mostrarMensagem(
        modoEdicao
          ? `Administrador ${form.nome.trim()} atualizado.`
          : `Administrador ${form.nome.trim()} criado. Ele já pode entrar com o e-mail cadastrado.`
      );

      await carregarAdministradores();
    } catch (error) {
      console.error(error);

      mostrarMensagem(
        error.message ||
          "Erro ao salvar administrador.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };


  const solicitarAlteracaoStatus = (admin) => {
    setAdministradorSelecionado(admin);
    setConfirmOpen(true);
  };

  const alterarStatus = async () => {
    if (!administradorSelecionado) {
      return;
    }

    try {
      setStatusLoading(true);

      const response = await fetch(
        `${API_URL}/Usuarios/${administradorSelecionado.id}/status`,
        {
          method: "PATCH",
          headers: obterHeaders(),
        }
      );

      if (!response.ok) {
        let mensagem =
          "Não foi possível alterar o status.";

        try {
          const erro = await response.json();

          mensagem =
            erro?.message ||
            erro?.title ||
            mensagem;
        } catch {
         
        }

        throw new Error(mensagem);
      }

      setConfirmOpen(false);

      mostrarMensagem(
        administradorSelecionado.ativo
          ? `${administradorSelecionado.nome} foi desativado e não consegue mais entrar no sistema.`
          : `${administradorSelecionado.nome} foi ativado e já pode entrar no sistema.`
      );

      await carregarAdministradores();
    } catch (error) {
      console.error(error);

      mostrarMensagem(
        error.message ||
          "Erro ao alterar status.",
        "error"
      );
    } finally {
      setStatusLoading(false);
    }
  };


  const columns = [
    {
      field: "nome",
      label: "Nome",
    },

    {
      field: "email",
      label: "E-mail",
    },

    {
      field: "condominioId",
      label: "Condomínio",
      render: (row) =>
        obterNomeCondominio(row.condominioId),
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
                color: "var(--c-muted)",

                "&:hover": {
                  backgroundColor: "var(--c-soft)",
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
                  backgroundColor: "var(--c-soft)",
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
        titulo="Administradores"
        descricao="Gerencie os administradores dos condomínios."
        textoBotao="Novo administrador"
        onClick={abrirNovo}
        columns={columns}
        rows={administradores}
        loading={loading}
        emptyMessage="Nenhum administrador encontrado."
        search={{
          enabled: true,
          placeholder:
            "Buscar administrador...",
          fields: [
            "nome",
            "email",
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
            ? "Editar administrador"
            : "Novo administrador"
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
            value={form.nome}
            onChange={(e) =>
              alterarCampo(
                "nome",
                e.target.value
              )
            }
          />

          <TextField
            label="E-mail"
            type="email"
            fullWidth
            value={form.email}
            onChange={(e) =>
              alterarCampo(
                "email",
                e.target.value
              )
            }
          />

          <FormControl fullWidth>
            <InputLabel>
              Condomínio
            </InputLabel>

            <Select
              value={form.condominioId}
              label="Condomínio"
              onChange={(e) =>
                alterarCampo(
                  "condominioId",
                  e.target.value
                )
              }
            >
              {condominios.map(
                (condominio) => (
                  <MenuItem
                    key={condominio.id}
                    value={condominio.id}
                  >
                    {condominio.nome}
                  </MenuItem>
                )
              )}
            </Select>
          </FormControl>

          {!modoEdicao && (
            <TextField
              label="Senha"
              type="password"
              fullWidth
              value={form.senha}
              onChange={(e) =>
                alterarCampo(
                  "senha",
                  e.target.value
                )
              }
            />
          )}
        </Box>
      </FormDialog>


      <ConfirmDialog
        open={confirmOpen}
        title={
          administradorSelecionado?.ativo
            ? "Desativar administrador?"
            : "Ativar administrador?"
        }
        message={
          administradorSelecionado?.ativo
            ? "O administrador deixará de estar ativo no sistema."
            : "O administrador voltará a ficar ativo no sistema."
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
      >
        <DialogTitle>
          Detalhes do administrador
        </DialogTitle>

        <DialogContent>
          {administradorSelecionado && (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 2,
                pt: 1,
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
                  {
                    administradorSelecionado.nome
                  }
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
                  {
                    administradorSelecionado.email ||
                    "Não informado"
                  }
                </Typography>
              </Box>

              <Box>

              </Box>

              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Condomínio
                </Typography>

                <Typography>
                  {obterNomeCondominio(
                    administradorSelecionado
                      .condominioId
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
                      administradorSelecionado
                        .ativo
                        ? "#198754"
                        : "#dc3545",
                  }}
                >
                  {
                    administradorSelecionado.ativo
                      ? "Ativo"
                      : "Inativo"
                  }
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
                  {
                    administradorSelecionado
                      .dataCadastro
                      ? new Date(
                          administradorSelecionado
                            .dataCadastro
                        ).toLocaleDateString(
                          "pt-BR"
                        )
                      : "Não informado"
                  }
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() =>
              setVisualizarOpen(false)
            }
            sx={{
              textTransform: "none",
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