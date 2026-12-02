import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";

export default function FormDialog({
  open,
  title,
  children,
  onClose,
  onSubmit,
  loading = false,
  submitText = "Salvar",
}) {
  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle
        sx={{
          fontWeight: 700,
          color: "var(--c-text)",
          borderBottom: "1px solid var(--c-border)",
        }}
      >
        {title}
      </DialogTitle>

      <DialogContent
        sx={{
          "&&": { pt: 3 },
        }}
      >
        {children}
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          py: 2,
          borderTop: "1px solid var(--c-border)",
          gap: 1,
        }}
      >
        <Button
          variant="outlined"
          onClick={onClose}
          disabled={loading}
          sx={{
            textTransform: "none",
            borderRadius: 2,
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
          onClick={onSubmit}
          disabled={loading}
          sx={{
            backgroundColor: "#2563EB",
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            boxShadow: "none",

            "&:hover": {
              backgroundColor: "#1D4ED8",
              boxShadow: "none",
            },
          }}
        >
          {loading ? "Salvando..." : submitText}
        </Button>
      </DialogActions>
    </Dialog>
  );
}