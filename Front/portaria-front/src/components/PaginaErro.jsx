import { Box, Button, Typography } from "@mui/material";

import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SearchOffRoundedIcon from "@mui/icons-material/SearchOffRounded";

const TIPOS = {
  403: {
    codigo: "403",
    titulo: "Acesso negado",
    texto:
      "Você não tem permissão para ver esta tela. Se precisar de acesso, fale com o administrador do condomínio.",
    icone: LockRoundedIcon,
    cor: "#B45309",
    fundo: "#FEF3C7",
  },
  404: {
    codigo: "404",
    titulo: "Página não encontrada",
    texto: "A tela que você procurou não existe ou foi movida.",
    icone: SearchOffRoundedIcon,
    cor: "#2563EB",
    fundo: "#DBEAFE",
  },
  erro: {
    codigo: "Erro",
    titulo: "Algo deu errado",
    texto:
      "Ocorreu um problema inesperado ao mostrar esta tela. Seus dados não foram perdidos. Tente novamente; se continuar, avise o suporte.",
    icone: ErrorOutlineRoundedIcon,
    cor: "#B91C1C",
    fundo: "#FEE2E2",
  },
  "sem-acesso": {
    codigo: "403",
    titulo: "Nenhuma tela liberada",
    texto:
      "Seu perfil ainda não tem acesso a nenhuma tela. Peça ao administrador do condomínio para revisar o seu cadastro.",
    icone: LockRoundedIcon,
    cor: "#B45309",
    fundo: "#FEF3C7",
  },
};

/**
 * Página de erro padrão do app.
 * tipo: "403" (acesso negado), "404" (não encontrada), "erro" (falha
 * inesperada) ou "sem-acesso" (perfil sem nenhuma tela).
 * Os botões só aparecem quando a função correspondente é passada.
 */
export default function PaginaErro({
  tipo = "erro",
  detalhe,
  onInicio,
  onTentar,
  onSair,
  tela = false,
}) {
  const info = TIPOS[tipo] ?? TIPOS.erro;
  const Icone = info.icone;

  return (
    <Box
      role="alert"
      sx={{
        minHeight: tela ? "100vh" : "70vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        gap: 1.5,
        px: 2,
        backgroundColor: tela ? "var(--c-bg)" : "transparent",
      }}
    >
      <Box
        sx={{
          width: 88,
          height: 88,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: info.fundo,
          color: info.cor,
          mb: 1,
        }}
      >
        <Icone sx={{ fontSize: 44 }} />
      </Box>

      <Typography
        sx={{
          fontSize: 14,
          fontWeight: 700,
          letterSpacing: 2,
          color: info.cor,
          textTransform: "uppercase",
        }}
      >
        {info.codigo}
      </Typography>

      <Typography sx={{ fontSize: 28, fontWeight: 700, color: "var(--c-text)" }}>
        {info.titulo}
      </Typography>

      <Typography sx={{ color: "var(--c-muted)", maxWidth: 460 }}>
        {info.texto}
      </Typography>

      {detalhe && import.meta.env.DEV && (
        <Box
          component="pre"
          sx={{
            m: 0,
            mt: 1,
            p: 1.5,
            maxWidth: 560,
            overflow: "auto",
            textAlign: "left",
            fontSize: 12,
            color: "#7F1D1D",
            backgroundColor: "#FEF2F2",
            border: "1px solid #FECACA",
            borderRadius: 2,
            whiteSpace: "pre-wrap",
          }}
        >
          {detalhe}
        </Box>
      )}

      <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", mt: 2, justifyContent: "center" }}>
        {onTentar && (
          <Button
            variant="contained"
            startIcon={<RefreshRoundedIcon />}
            onClick={onTentar}
            sx={{ textTransform: "none" }}
          >
            Tentar novamente
          </Button>
        )}

        {onInicio && (
          <Button
            variant={onTentar ? "outlined" : "contained"}
            startIcon={<HomeRoundedIcon />}
            onClick={onInicio}
            sx={{ textTransform: "none" }}
          >
            Voltar ao início
          </Button>
        )}

        {onSair && (
          <Button
            variant="outlined"
            startIcon={<LogoutRoundedIcon />}
            onClick={onSair}
            sx={{ textTransform: "none" }}
          >
            Sair
          </Button>
        )}
      </Box>
    </Box>
  );
}
