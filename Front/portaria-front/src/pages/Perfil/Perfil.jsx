import { useEffect, useState } from "react";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  TextField,
  Typography,
} from "@mui/material";

import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  alterarMinhaSenha,
  atualizarMeuPerfil,
  buscarMeuPerfil,
  buscarMinhaAtividade,
} from "../../services/api";
import {
  formatarDataHora,
  formatarTelefone,
  obterNomePerfil,
  somenteDigitos,
  telefoneValido,
} from "../../utils/perfis";

const formularioSenhaInicial = {
  senhaAtual: "",
  novaSenha: "",
  confirmacao: "",
};

const cartao = { p: 3, mb: 3, borderRadius: 3 };

// A API devolve datas em UTC sem o "Z" no final.
function formatarData(valor) {
  if (!valor) return "—";

  const texto = String(valor);
  const temFuso = /Z$|[+-]\d{2}:?\d{2}$/.test(texto);
  const data = new Date(temFuso ? texto : `${texto}Z`);

  return Number.isNaN(data.getTime())
    ? "—"
    : data.toLocaleDateString("pt-BR");
}

function iniciais(nome) {
  const partes = String(nome ?? "").trim().split(/\s+/).filter(Boolean);

  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0][0].toUpperCase();

  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function Dado({ rotulo, valor }) {
  return (
    <Box>
      <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>{rotulo}</Typography>
      <Typography sx={{ fontWeight: 600 }}>{valor || "—"}</Typography>
    </Box>
  );
}

function Indicador({ titulo, valor, detalhe }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 160,
        p: 2,
        border: "1px solid var(--c-border)",
        borderRadius: 3,
      }}
    >
      <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>{titulo}</Typography>

      <Typography sx={{ fontSize: 26, fontWeight: 700, color: "var(--c-text)" }}>
        {valor}
      </Typography>

      <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>{detalhe}</Typography>
    </Paper>
  );
}

export default function Perfil() {
  const { atualizarUsuario } = useAuth();

  const [perfil, setPerfil] = useState(null);
  const [atividade, setAtividade] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erroCarga, setErroCarga] = useState("");

  const [editando, setEditando] = useState(false);
  const [dados, setDados] = useState({ nome: "", email: "", whatsApp: "" });
  const [erroDados, setErroDados] = useState("");
  const [salvandoDados, setSalvandoDados] = useState(false);

  const [formSenha, setFormSenha] = useState(formularioSenhaInicial);
  const [erroSenha, setErroSenha] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);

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
        setErroCarga(error?.message || "Erro ao carregar o perfil.");
      } finally {
        setLoading(false);
      }

      // A atividade é extra: se falhar, o resto da tela continua.
      try {
        setAtividade(await buscarMinhaAtividade());
      } catch (error) {
        console.error(error);
      }
    }

    carregar();
  }, []);

  function iniciarEdicao() {
    setDados({
      nome: perfil?.nome ?? "",
      email: perfil?.email ?? "",
      whatsApp: formatarTelefone(perfil?.whatsApp),
    });
    setErroDados("");
    setEditando(true);
  }

  function cancelarEdicao() {
    setEditando(false);
    setErroDados("");
  }

  async function salvarDados(event) {
    event.preventDefault();
    setErroDados("");

    if (!dados.nome.trim()) {
      setErroDados("Informe o nome.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())) {
      setErroDados("Informe um e-mail válido.");
      return;
    }

    if (dados.whatsApp && !telefoneValido(dados.whatsApp)) {
      setErroDados("WhatsApp inválido. Use DDD + número.");
      return;
    }

    try {
      setSalvandoDados(true);

      const salvo = await atualizarMeuPerfil({
        ...dados,
        whatsApp: somenteDigitos(dados.whatsApp),
      });

      setPerfil((atual) => ({ ...atual, ...salvo }));
      atualizarUsuario({ nome: salvo.nome });
      setEditando(false);

      setSnackbar({
        open: true,
        message: "Seus dados foram atualizados.",
        severity: "success",
      });
    } catch (error) {
      console.error(error);
      setErroDados(error?.message || "Não foi possível salvar os dados.");
    } finally {
      setSalvandoDados(false);
    }
  }

  function alterarSenhaCampo(campo, valor) {
    setFormSenha((anterior) => ({ ...anterior, [campo]: valor }));
  }

  async function salvarSenha(event) {
    event.preventDefault();
    setErroSenha("");

    if (!formSenha.senhaAtual) {
      setErroSenha("Informe a senha atual.");
      return;
    }

    if (formSenha.novaSenha.length < 6) {
      setErroSenha("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (formSenha.novaSenha !== formSenha.confirmacao) {
      setErroSenha("A confirmação não confere com a nova senha.");
      return;
    }

    if (formSenha.novaSenha === formSenha.senhaAtual) {
      setErroSenha("A nova senha deve ser diferente da atual.");
      return;
    }

    try {
      setSalvandoSenha(true);

      await alterarMinhaSenha(formSenha.senhaAtual, formSenha.novaSenha);

      setFormSenha(formularioSenhaInicial);
      setSnackbar({
        open: true,
        message: "Sua senha foi alterada. Use a nova senha no próximo acesso.",
        severity: "success",
      });
    } catch (error) {
      console.error(error);
      setErroSenha(error?.message || "Não foi possível alterar a senha.");
    } finally {
      setSalvandoSenha(false);
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (erroCarga) {
    return <Alert severity="error">{erroCarga}</Alert>;
  }

  const condominio = perfil?.condominio;

  const enderecoCondominio = condominio
    ? [
        [condominio.endereco, condominio.numero].filter(Boolean).join(", "),
        [condominio.cidade, condominio.estado].filter(Boolean).join(" - "),
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <Box sx={{ maxWidth: 900 }}>
      <Paper sx={cartao}>
        <Box
          sx={{ display: "flex", alignItems: "center", gap: 2.5, flexWrap: "wrap" }}
        >
          <Avatar
            sx={{
              width: 72,
              height: 72,
              fontSize: 26,
              fontWeight: 700,
              bgcolor: "#0F172A",
            }}
          >
            {iniciais(perfil?.nome)}
          </Avatar>

          <Box sx={{ flex: 1, minWidth: 220 }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {perfil?.nome}
            </Typography>

            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 1 }}>
              <Chip size="small" label={obterNomePerfil(perfil?.perfil)} />

              {perfil?.nomeCondominio && (
                <Chip
                  size="small"
                  variant="outlined"
                  label={perfil.nomeCondominio}
                />
              )}

              <Chip
                size="small"
                label={perfil?.ativo ? "Ativo" : "Inativo"}
                sx={{
                  fontWeight: 600,
                  backgroundColor: perfil?.ativo ? "#DCFCE7" : "#FEE2E2",
                  color: perfil?.ativo ? "#166534" : "#991B1B",
                }}
              />
            </Box>

            <Typography sx={{ color: "var(--c-muted)", fontSize: 13, mt: 1 }}>
              Membro desde {formatarData(perfil?.dataCadastro)}
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Paper
        component="form"
        onSubmit={salvarDados}
        sx={cartao}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 2,
          }}
        >
          <Typography sx={{ fontWeight: 700 }}>Meus dados</Typography>

          {!editando && (
            <Button
              onClick={iniciarEdicao}
              sx={{ textTransform: "none" }}
            >
              Editar
            </Button>
          )}
        </Box>

        {editando ? (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Nome"
              value={dados.nome}
              onChange={(e) =>
                setDados((d) => ({ ...d, nome: e.target.value }))
              }
              slotProps={{ htmlInput: { maxLength: 150 } }}
              fullWidth
              required
            />

            <TextField
              label="E-mail"
              type="email"
              value={dados.email}
              onChange={(e) =>
                setDados((d) => ({ ...d, email: e.target.value }))
              }
              helperText="É o e-mail que você usa para entrar."
              fullWidth
              required
            />

            <TextField
              label="WhatsApp"
              value={dados.whatsApp}
              onChange={(e) =>
                setDados((d) => ({
                  ...d,
                  whatsApp: formatarTelefone(e.target.value),
                }))
              }
              placeholder="(11) 98888-7777"
              fullWidth
            />

            {erroDados && <Alert severity="error">{erroDados}</Alert>}

            <Box sx={{ display: "flex", gap: 1 }}>
              <Button
                type="submit"
                variant="contained"
                disabled={salvandoDados}
                sx={{ textTransform: "none" }}
              >
                {salvandoDados ? "Salvando..." : "Salvar"}
              </Button>

              <Button
                onClick={cancelarEdicao}
                disabled={salvandoDados}
                sx={{ textTransform: "none" }}
              >
                Cancelar
              </Button>
            </Box>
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
            <Dado
              rotulo="WhatsApp"
              valor={formatarTelefone(perfil?.whatsApp)}
            />
            <Dado rotulo="Perfil" valor={obterNomePerfil(perfil?.perfil)} />
          </Box>
        )}
      </Paper>

      {atividade && (
        <Paper sx={cartao}>
          <Typography sx={{ fontWeight: 700, mb: 0.5 }}>
            Minha atividade
          </Typography>

          <Typography sx={{ color: "var(--c-muted)", fontSize: 14, mb: 2 }}>
            {atividade.ultimaAtividade
              ? `Última atividade em ${formatarDataHora(
                  atividade.ultimaAtividade
                )}.`
              : "Você ainda não registrou nenhuma atividade."}
          </Typography>

          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            <Indicador
              titulo="Encomendas registradas"
              valor={atividade.encomendasRegistradas}
              detalhe={`${atividade.encomendasRegistradasUltimos30Dias} nos últimos 30 dias`}
            />
            <Indicador
              titulo="Retiradas registradas"
              valor={atividade.retiradasRegistradas}
              detalhe={`${atividade.retiradasRegistradasUltimos30Dias} nos últimos 30 dias`}
            />
            <Indicador
              titulo="Avisos enviados"
              valor={atividade.avisosEnviados}
              detalhe={`${atividade.avisosEnviadosUltimos30Dias} nos últimos 30 dias`}
            />
          </Box>
        </Paper>
      )}

      {condominio && (
        <Paper sx={cartao}>
          <Typography sx={{ fontWeight: 700, mb: 2 }}>
            Meu condomínio
          </Typography>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 2.5,
            }}
          >
            <Dado rotulo="Nome" valor={condominio.nome} />
            <Dado rotulo="CNPJ" valor={condominio.cnpj} />
            <Dado rotulo="Endereço" valor={enderecoCondominio} />
            <Dado
              rotulo="Horário da portaria"
              valor={`${condominio.horarioAbertura} às ${condominio.horarioFechamento}`}
            />
          </Box>
        </Paper>
      )}

      <Paper component="form" onSubmit={salvarSenha} sx={cartao}>
        <Typography sx={{ fontWeight: 700, mb: 2 }}>Trocar senha</Typography>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <TextField
            label="Senha atual"
            type="password"
            autoComplete="current-password"
            fullWidth
            value={formSenha.senhaAtual}
            onChange={(e) => alterarSenhaCampo("senhaAtual", e.target.value)}
          />

          <TextField
            label="Nova senha"
            type="password"
            autoComplete="new-password"
            helperText="Mínimo de 6 caracteres."
            fullWidth
            value={formSenha.novaSenha}
            onChange={(e) => alterarSenhaCampo("novaSenha", e.target.value)}
          />

          <TextField
            label="Confirmar nova senha"
            type="password"
            autoComplete="new-password"
            fullWidth
            value={formSenha.confirmacao}
            onChange={(e) => alterarSenhaCampo("confirmacao", e.target.value)}
          />

          {erroSenha && <Alert severity="error">{erroSenha}</Alert>}

          <Button
            type="submit"
            variant="contained"
            disabled={salvandoSenha}
            sx={{ alignSelf: "flex-start", textTransform: "none" }}
          >
            {salvandoSenha ? "Salvando..." : "Alterar senha"}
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
