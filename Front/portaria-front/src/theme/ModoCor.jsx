import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { ThemeProvider } from "@mui/material/styles";

import { criarTema } from "./theme";

const ModoCorContext = createContext({ modo: "light", alternar: () => {} });

function modoInicial() {
  try {
    const salvo = localStorage.getItem("tema");

    if (salvo === "dark" || salvo === "light") return salvo;
  } catch {
    // sem acesso ao armazenamento: usa o claro
  }

  return "light";
}

// Guarda o modo claro/escuro, aplica no <html> (variáveis de cor) e no tema.
export function ModoCorProvider({ children }) {
  const [modo, setModo] = useState(modoInicial);

  useEffect(() => {
    document.documentElement.dataset.theme = modo;

    try {
      localStorage.setItem("tema", modo);
    } catch {
      // ignora
    }
  }, [modo]);

  const tema = useMemo(() => criarTema(modo), [modo]);

  const valor = useMemo(
    () => ({
      modo,
      alternar: () => setModo((atual) => (atual === "dark" ? "light" : "dark")),
    }),
    [modo]
  );

  return (
    <ModoCorContext.Provider value={valor}>
      <ThemeProvider theme={tema}>{children}</ThemeProvider>
    </ModoCorContext.Provider>
  );
}

export function useModoCor() {
  return useContext(ModoCorContext);
}
