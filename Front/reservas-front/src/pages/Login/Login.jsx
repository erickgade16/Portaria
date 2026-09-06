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
import { fazerLogin } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import {
  validarCampo,
  required,
  email as validarEmail,
} from "../../utils/validation";

export default function Login({ onCadastro }) {
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);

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
            Entre com seus dados para continuar.
          </Typography>
        </Box>

        {/* FORMULÁRIO */}

        <Box
          component="form"
          onSubmit={handleLogin}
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
            {carregando
              ? "Entrando..."
              : "Entrar"}
          </Button>

          {/* CADASTRO */}

          <Button
            type="button"
            variant="text"
            onClick={onCadastro}
            disabled={carregando}
            sx={{
              textTransform: "none",
              color: "#2563EB",
              fontWeight: 600,

              "&:hover": {
                backgroundColor: "#EFF6FF",
              },
            }}
          >
            Criar nova conta
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}