import { Box, IconButton, Slide, Snackbar, Typography } from "@mui/material";

import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorRoundedIcon from "@mui/icons-material/ErrorRounded";
import WarningRoundedIcon from "@mui/icons-material/WarningRounded";
import InfoRoundedIcon from "@mui/icons-material/InfoRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

const TIPOS = {
  success: { cor: "#4ADE80", Icone: CheckCircleRoundedIcon },
  error: { cor: "#F87171", Icone: ErrorRoundedIcon },
  warning: { cor: "#FBBF24", Icone: WarningRoundedIcon },
  info: { cor: "#60A5FA", Icone: InfoRoundedIcon },
};

// Desliza suave de cima ao entrar e sai rápido.
function Entrada(props) {
  return (
    <Slide
      {...props}
      direction="down"
      easing={{
        enter: "cubic-bezier(0.22, 1, 0.36, 1)",
        exit: "cubic-bezier(0.4, 0, 1, 1)",
      }}
      timeout={{ enter: 400, exit: 200 }}
    />
  );
}

export default function AppSnackbar({
  open,
  message,
  severity = "success",
  onClose,
}) {
  const { cor, Icone } = TIPOS[severity] ?? TIPOS.success;

  return (
    <Snackbar
      open={open}
      autoHideDuration={severity === "error" ? 7000 : 4000}
      onClose={(evento, motivo) => {
        // Clicar fora da caixa não fecha o aviso.
        if (motivo === "clickaway") return;
        onClose?.(evento, motivo);
      }}
      slots={{ transition: Entrada }}
      anchorOrigin={{
        vertical: "top",
        horizontal: "center",
      }}
      sx={{ mt: 1 }}
    >
      <Box
        role="alert"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.25,
          maxWidth: 520,
          py: 1.25,
          pl: 2,
          pr: 1,
          backgroundColor: "#0F172A",
          borderRadius: 3,
          boxShadow: "0 10px 30px rgba(15, 23, 42, 0.25)",
        }}
      >
        <Icone sx={{ fontSize: 22, color: cor, flexShrink: 0 }} />

        <Typography
          sx={{
            flex: 1,
            minWidth: 0,
            fontSize: 14,
            fontWeight: 500,
            color: "#F8FAFC",
            lineHeight: 1.4,
            wordBreak: "break-word",
          }}
        >
          {message}
        </Typography>

        <IconButton
          size="small"
          aria-label="Fechar aviso"
          onClick={onClose}
          sx={{
            color: "#94A3B8",
            "&:hover": { color: "#F8FAFC", backgroundColor: "#1E293B" },
          }}
        >
          <CloseRoundedIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>
    </Snackbar>
  );
}
