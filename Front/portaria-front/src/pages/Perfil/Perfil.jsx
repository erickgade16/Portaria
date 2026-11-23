import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  TextField,
  Typography,
} from "@mui/material";

import AppSnackbar from "../../components/AppSnackbar";

import { alterarMinhaSenha, buscarMeuPerfil } from "../../services/api";
import { formatarTelefone, obterNomePerfil } from "../../utils/perfis";

const formularioInicial = {
  senhaAtual: "",
  novaSenha: "",
  confirmacao: "",
};

function Dado({ rotulo, valor }) {
  return (
    <Box>
      <Typography sx={{ color: "#64748B", fontSize: 13 }}>{rotulo}</Typography>
      <Typography sx={{ fontWeight: 600 }}>{valor || "—"}</Typography>
    </Box>
  );
}

export default function Perfil() {
  const [perfil, setPerfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(formularioInicial);
  const [erro, setErro] = useState("");

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  useEffect(() => {
    async function carregar() {
      try {
        setPerfil(await buscarMeuPerfil());
      } catch (error) {
        console.error(error);
        setErro(error?.message || "Erro ao carregar o perfil.");
      } finally {
        setLoading(false);
      }
    }

    carregar();
  }, []);

  function alterarCampo(campo, valor) {
    setForm((anterior) => ({ ...anterior, [campo]: valor }));
  }

  async function salvar(event) {
    event.preventDefault();
    setErro("");

    if (!form.senhaAtual) {
      setErro("Informe a senha atual.");
      return;
    }

    if (form.novaSenha.length < 6) {
      setErro("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (form.novaSenha !== form.confirmacao) {
      setErro("A confirmação não confere com a nova senha.");
      return;
    }

    if (form.novaSenha === form.senhaAtual) {
      setErro("A nova senha deve ser diferente da atual.");
      return;
    }

    try {
      setSaving(true);

      await alterarMinhaSenha(form.senhaAtual, form.novaSenha);

      setForm(formularioInicial);
      setSnackbar({
        open: true,
        message: "Senha alterada com sucesso.",
        severity: "success",
      });
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Não foi possível alterar a senha.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box sx={{ maxWidth: 640 }}>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>
        Meu perfil
      </Typography>

      <Typography sx={{ color: "#64748B", mb: 3 }}>
        Seus dados e a troca de senha.
      </Typography>

      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center" }}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 2.5,
            }}
          >
            <Dado rotulo="Nome" valor={perfil?.nome} />
            <Dado rotulo="E-mail" valor={perfil?.email} />
            <Dado rotulo="Perfil" valor={obterNomePerfil(perfil?.perfil)} />
            <Dado rotulo="Condomínio" valor={perfil?.nomeCondominio} />
            <Dado
              rotulo="WhatsApp"
              valor={formatarTelefone(perfil?.whatsApp)}
            />
          </Box>
        )}
      </Paper>

      <Paper
        component="form"
        onSubmit={salvar}
        sx={{ p: 3, borderRadius: 3 }}
      >
        <Typography sx={{ fontWeight: 700, mb: 2 }}>Trocar senha</Typography>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <TextField
            label="Senha atual"
            type="password"
            autoComplete="current-password"
            fullWidth
            value={form.senhaAtual}
            onChange={(e) => alterarCampo("senhaAtual", e.target.value)}
          />

          <TextField
            label="Nova senha"
            type="password"
            autoComplete="new-password"
            helperText="Mínimo de 6 caracteres."
            fullWidth
            value={form.novaSenha}
            onChange={(e) => alterarCampo("novaSenha", e.target.value)}
          />

          <TextField
            label="Confirmar nova senha"
            type="password"
            autoComplete="new-password"
            fullWidth
            value={form.confirmacao}
            onChange={(e) => alterarCampo("confirmacao", e.target.value)}
          />

          {erro && <Alert severity="error">{erro}</Alert>}

          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            sx={{ alignSelf: "flex-start", textTransform: "none" }}
          >
            {saving ? "Salvando..." : "Alterar senha"}
          </Button>
        </Box>
      </Paper>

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
