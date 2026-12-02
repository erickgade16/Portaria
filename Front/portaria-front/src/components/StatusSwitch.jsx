import { Box, Switch, Typography } from "@mui/material";

export default function StatusSwitch({
  checked,
  onChange,
  disabled = false,
  labelAtivo = "Ativo",
  labelInativo = "Inativo",
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.5,
      }}
    >
      <Switch
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        disableRipple
        sx={{
          width: 42,
          height: 24,
          padding: 0,

          "& .MuiSwitch-switchBase": {
            padding: 0,
            margin: "2px",
            transition: "transform 200ms ease",

            "&.Mui-checked": {
              transform: "translateX(18px)",
              color: "#FFFFFF",

              "& + .MuiSwitch-track": {
                backgroundColor: "#2563EB",
                opacity: 1,
              },
            },
          },

          "& .MuiSwitch-thumb": {
            width: 20,
            height: 20,
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.25)",
          },

          "& .MuiSwitch-track": {
            borderRadius: 12,
            backgroundColor: "#CBD5E1",
            opacity: 1,
            transition: "background-color 200ms ease",
          },
        }}
      />

      <Typography
        variant="body2"
        sx={{
          fontSize: 13,
          fontWeight: 500,
          color: checked ? "#2563EB" : "var(--c-muted)",
          transition: "color 200ms ease",
        }}
      >
        {checked ? labelAtivo : labelInativo}
      </Typography>
    </Box>
  );
}