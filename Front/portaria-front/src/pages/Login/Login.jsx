import { useState } from "react";
import {
  Box,
  Button,
  Paper,
  TextField,
  Typography,
  IconButton,
  InputAdornment,
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";
import { fazerLogin, redefinirSenha } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import {
  validarCampo,
  required,
  email as validarEmail,
} from "../../utils/validation";

export default function Login() {
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);

  // "login" ou "redefinir" (esqueci minha senha)
  const [modo, setModo] = useState("login");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [sucesso, setSucesso] = useState("");

  function trocarModo(novoModo) {
    setModo(novoModo);
    setErro("");
    setSucesso("");
    setSenha("");
    setNovaSenha("");
    setConfirmacao("");
  }

  async function handleRedefinir(event) {
    event.preventDefault();

    if (carregando) {
      return;
    }

    const erroEmail =
      validarCampo(email, [
        required("Informe o e-mail."),
        validarEmail("Informe um e-mail válido."),
      ]) || null;

    if (erroEmail) {
      setErro(erroEmail);
      return;
    }

    if (novaSenha.length < 6) {
      setErro("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (novaSenha !== confirmacao) {
      setErro("A confirmação não confere com a nova senha.");
      return;
    }

    try {
      setCarregando(true);
      setErro("");

      await redefinirSenha(email.trim(), novaSenha);

      trocarModo("login");
      setSucesso("Senha alterada. Entre com a nova senha.");
    } catch (error) {
      console.error(error);

      setErro(error?.message || "Não foi possível redefinir a senha.");
    } finally {
      setCarregando(false);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();

    if (carregando) {
      return;
    }

    const erroValidacao = validarFormulario();

    if (erroValidacao) {
      setErro(erroValidacao);
      return;
    }

    try {
      setCarregando(true);
      setErro("");

      const dados = await fazerLogin(email.trim(), senha);

      login(dados.token, {
        id: dados.usuarioId,
        nome: dados.nome,
        perfil: dados.perfil,
        condominioId: dados.condominioId ?? null,
        nomeCondominio: dados.nomeCondominio ?? null,
      });
    } catch (error) {
      console.error(error);

      setErro(
        error?.message ||
          "Não foi possível realizar o login."
      );
    } finally {
      setCarregando(false);
    }
  }

  function validarFormulario() {
    const erros = {
      email: validarCampo(email, [
        required("Informe o e-mail."),
        validarEmail("Informe um e-mail válido."),
      ]),

      senha: validarCampo(senha, [
        required("Informe a senha."),
      ]),
    };

    return Object.values(erros).find(Boolean) || null;
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#F8FAFC",
        px: 2,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 400,
          p: 4,
          border: "1px solid #E2E8F0",
          borderRadius: 3,
          boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)",
        }}
      >
        {/* CABEÇALHO */}

        <Box sx={{ mb: 3 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              mb: 2,
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#2563EB",
              color: "#FFFFFF",
            }}
          >
            <Typography
              sx={{
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              P
            </Typography>
          </Box>

          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              color: "#0F172A",
              mb: 1,
            }}
          >
            Portaria
          </Typography>

          <Typography
            sx={{
              color: "#64748B",
            }}
          >
            {modo === "login"
              ? "Entre com seus dados para continuar."
              : "Informe seu e-mail e escolha uma nova senha."}
          </Typography>
        </Box>

        {/* FORMULÁRIO */}

        <Box
          component="form"
          onSubmit={modo === "login" ? handleLogin : handleRedefinir}
          noValidate
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <TextField
            label="E-mail"
            type="email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            fullWidth
            required
          />

          {modo === "redefinir" && (
            <>
              <TextField
                label="Nova senha"
                type="password"
                autoComplete="new-password"
                helperText="Mínimo de 6 caracteres."
                value={novaSenha}
                onChange={(event) => setNovaSenha(event.target.value)}
                fullWidth
              />

              <TextField
                label="Confirmar nova senha"
                type="password"
                autoComplete="new-password"
                value={confirmacao}
                onChange={(event) => setConfirmacao(event.target.value)}
                fullWidth
              />
            </>
          )}

          {modo === "login" && (
          <TextField
            label="Senha"
            type={mostrarSenha ? "text" : "password"}
            value={senha}
            onChange={(event) =>
              setSenha(event.target.value)
            }
            fullWidth
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      type="button"
                      onClick={() =>
                        setMostrarSenha(
                          (prev) => !prev
                        )
                      }
                      edge="end"
                      aria-label={
                        mostrarSenha
                          ? "Ocultar senha"
                          : "Mostrar senha"
                      }
                    >
                      {mostrarSenha ? (
                        <VisibilityOff />
                      ) : (
                        <Visibility />
                      )}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
          )}

          {/* SUCESSO */}

          {sucesso && (
            <Typography
              sx={{
                color: "#16A34A",
                fontSize: 14,
              }}
            >
              {sucesso}
            </Typography>
          )}

          {/* ERRO */}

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

          {/* ENTRAR */}

          <Button
            type="submit"
            variant="contained"
            disabled={carregando}
            sx={{
              backgroundColor: "#2563EB",
              textTransform: "none",
              fontWeight: 600,
              borderRadius: 2,
              py: 1.2,
              boxShadow: "none",

              "&:hover": {
                backgroundColor: "#1D4ED8",
                boxShadow: "none",
              },

              "&.Mui-disabled": {
                backgroundColor: "#93C5FD",
                color: "#FFFFFF",
              },
            }}
          >
            {modo === "login"
              ? carregando
                ? "Entrando..."
                : "Entrar"
              : carregando
                ? "Salvando..."
                : "Redefinir senha"}
          </Button>

          <Button
            type="button"
            onClick={() =>
              trocarModo(modo === "login" ? "redefinir" : "login")
            }
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            {modo === "login" ? "Esqueci minha senha" : "Voltar ao login"}
          </Button>

          <Typography
            sx={{
              color: "#64748B",
              fontSize: 13,
              textAlign: "center",
            }}
          >
            Não tem acesso? Peça ao administrador do seu condomínio.
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
}