import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
  Box,
} from "@mui/material";

export default function ConfirmDialog({
  open,
  title = "Confirmar ação",
  message = "Tem certeza que deseja continuar?",
  onClose,
  onConfirm,
  loading = false,
}) {
  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      PaperProps={{
        sx: {
          borderRadius: 3,
        },
      }}
    >
      <DialogTitle
        sx={{
          px: 3,
          pt: 3,
          pb: 1,
          color: "var(--c-text)",
          fontWeight: 700,
          fontSize: "1.15rem",
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          {title}
        </Box>
      </DialogTitle>

      <DialogContent
        sx={{
          px: 3,
          pt: 1,
          pb: 3,
        }}
      >
        <Typography
          sx={{
            color: "var(--c-muted)",
            fontSize: "0.95rem",
            lineHeight: 1.6,
          }}
        >
          {message}
        </Typography>
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          py: 2,
          borderTop: "1px solid var(--c-border)",
        }}
      >
        <Button
          variant="outlined"
          onClick={onClose}
          disabled={loading}
          sx={{
            textTransform: "none",
            borderRadius: 2,
            px: 2.5,
            color: "var(--c-text2)",
            borderColor: "var(--c-border)",

            "&:hover": {
              borderColor: "#94A3B8",
              backgroundColor: "var(--c-subtle)",
            },
          }}
        >
          Cancelar
        </Button>

        <Button
          variant="contained"
          onClick={onConfirm}
          disabled={loading}
          sx={{
            textTransform: "none",
            borderRadius: 2,
            px: 2.5,
            backgroundColor: "#2563EB",
            fontWeight: 600,
            boxShadow: "none",

            "&:hover": {
              backgroundColor: "#1D4ED8",
              boxShadow: "none",
            },
          }}
        >
          {loading ? "Aguarde..." : "Confirmar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}