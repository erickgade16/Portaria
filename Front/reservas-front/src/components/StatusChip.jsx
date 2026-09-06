import { Chip } from "@mui/material";

export default function StatusChip({
  ativo,
  labelAtivo = "Ativa",
  labelInativo = "Inativa",
}) {
  return (
    <Chip
      label={ativo ? labelAtivo : labelInativo}
      size="small"
      sx={{
        fontWeight: 600,
        borderRadius: 1.5,
        backgroundColor: ativo
          ? "#DCFCE7"
          : "#FEE2E2",
        color: ativo
          ? "#166534"
          : "#991B1B",
        border: "1px solid",
        borderColor: ativo
          ? "#BBF7D0"
          : "#FECACA",
      }}
    />
  );
}