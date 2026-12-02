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

import { criarUsuario } from "../../services/api";

import {
  validarCampo,
  required,
  email as validarEmail,
  minLength,
} from "../../utils/validation";

export default function Cadastro({ onVoltar }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] =
    useState("");

  const [mostrarSenha, setMostrarSenha] =
    useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] =
    useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function handleCadastro(event) {
    event.preventDefault();

    if (carregando) {
      return;
    }

    setErro("");
    setSucesso("");

    const erroValidacao = validarFormulario();

    if (erroValidacao) {
      setErro(erroValidacao);
      return;
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas não são iguais.");
      return;
    }

    try {
      setCarregando(true);

      await criarUsuario({
        nome: nome.trim(),
        email: email.trim(),
        senha,
        ativo: true,
      });

      setSucesso("Conta criada com sucesso.");

      setNome("");
      setEmail("");
      setSenha("");
      setConfirmarSenha("");
    } catch (error) {
      console.error(error);

      setErro(
        error?.message ||
          "Não foi possível criar a conta."
      );
    } finally {
      setCarregando(false);
    }
  }

  function validarFormulario() {
    const erros = {
      nome: validarCampo(nome, [
        required("Informe o nome."),
      ]),

      email: validarCampo(email, [
        required("Informe o e-mail."),
        validarEmail("Informe um e-mail válido."),
      ]),

      senha: validarCampo(senha, [
        required("Informe a senha."),
        minLength(
          6,
          "A senha deve ter pelo menos 6 caracteres."
        ),
      ]),

      confirmarSenha: validarCampo(confirmarSenha, [
        required("Confirme a senha."),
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
        backgroundColor: "var(--c-subtle)",
        px: 2,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 400,
          p: 4,
          border: "1px solid var(--c-border)",
          borderRadius: 3,
          boxShadow:
            "0 10px 30px rgba(15, 23, 42, 0.06)",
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
              color: "var(--c-text)",
              mb: 1,
            }}
          >
            Criar conta
          </Typography>

          <Typography
            sx={{
              color: "var(--c-muted)",
            }}
          >
            Preencha seus dados para criar sua conta.
          </Typography>
        </Box>

        {/* FORMULÁRIO */}

        <Box
          component="form"
          onSubmit={handleCadastro}
          noValidate
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <TextField
            label="Nome"
            value={nome}
            onChange={(event) =>
              setNome(event.target.value)
            }
            fullWidth
            required
          />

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
            type={
              mostrarSenha ? "text" : "password"
            }
            value={senha}
            onChange={(event) =>
              setSenha(event.target.value)
            }
            fullWidth
            required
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

          <TextField
            label="Confirmar senha"
            type={
              mostrarConfirmarSenha
                ? "text"
                : "password"
            }
            value={confirmarSenha}
            onChange={(event) =>
              setConfirmarSenha(event.target.value)
            }
            fullWidth
            required
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      type="button"
                      onClick={() =>
                        setMostrarConfirmarSenha(
                          (prev) => !prev
                        )
                      }
                      edge="end"
                      aria-label={
                        mostrarConfirmarSenha
                          ? "Ocultar senha"
                          : "Mostrar senha"
                      }
                    >
                      {mostrarConfirmarSenha ? (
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

          {/* MENSAGEM DE ERRO */}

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

          {/* MENSAGEM DE SUCESSO */}

          {sucesso && (
            <Typography
              sx={{
                color: "#16A34A",
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              {sucesso}
            </Typography>
          )}

          {/* CADASTRAR */}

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
              ? "Criando..."
              : "Criar conta"}
          </Button>

          {/* VOLTAR */}

          <Button
            type="button"
            variant="text"
            onClick={onVoltar}
            disabled={carregando}
            sx={{
              textTransform: "none",
              color: "#2563EB",
              fontWeight: 600,

              "&:hover": {
                backgroundColor: "var(--c-soft)",
              },
            }}
          >
            Voltar para o login
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}