import { createTheme } from "@mui/material/styles";

// Tema do site nos modos claro e escuro.
export function criarTema(modo = "light") {
  const escuro = modo === "dark";

  return createTheme({
    typography: {
      fontFamily: "Inter, Arial, sans-serif",

      h4: {
        fontWeight: 700,
      },

      h5: {
        fontWeight: 700,
      },

      h6: {
        fontWeight: 600,
      },

      body1: {
        fontWeight: 400,
      },

      body2: {
        fontWeight: 400,
      },

      button: {
        fontWeight: 600,
        textTransform: "none",
      },
    },

    palette: {
      mode: modo,
      primary: {
        main: "#2563EB",
      },
      ...(escuro && {
        background: {
          default: "#0B1220",
          paper: "#111A2E",
        },
        text: {
          primary: "#E2E8F0",
          secondary: "#94A3B8",
        },
        divider: "#243049",
      }),
    },

    shape: {
      borderRadius: 8,
    },

    components: {
      MuiPaper: {
        styleOverrides: {
          // Sem o degradê claro que o MUI põe sobre as superfícies no escuro.
          root: { backgroundImage: "none" },
        },
      },
    },
  });
}

export default criarTema("light");
