import { Box, Button, Typography } from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";

export default function PageHeader({
  titulo,
  descricao,
  textoBotao,
  onClick,
  acaoExtra,
  mb = 4,
}) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        mb,
        px: 3,
        py: 2.5,
      }}
    >
      <Box>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            color: "var(--c-text)",
          }}
        >
          {titulo}
        </Typography>

        <Typography
          sx={{
            color: "var(--c-muted)",
            mt: 0.5,
          }}
        >
          {descricao}
        </Typography>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
      {acaoExtra}
      {textoBotao && (
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon />}
          onClick={onClick}
          sx={{
            backgroundColor: "#2563EB",
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            px: 2.5,
            py: 1.2,
            boxShadow: "none",

            "&:hover": {
              backgroundColor: "#1D4ED8",
              boxShadow: "none",
            },
          }}
        >
          {textoBotao}
        </Button>
      )}
      </Box>
    </Box>
  );
}