import { useState } from "react";
import { Box } from "@mui/material";

import Menu from "./components/Menu";
import Condominios from "./pages/Condominios/Condominios";
import Administradores from "./pages/Administradores/Administradores";
import Login from "./pages/Login/Login";
import Cadastro from "./pages/Cadastro/Cadastro";
import Usuarios from "./pages/Usuarios/Usuarios";

import { useAuth } from "./context/AuthContext";

function App() {
  const { autenticado } = useAuth();

  const [paginaAtual, setPaginaAtual] = useState("Condomínios");
  const [mostrarCadastro, setMostrarCadastro] = useState(false);


  if (!autenticado) {
    if (mostrarCadastro) {
      return (
        <Cadastro
          onVoltar={() => setMostrarCadastro(false)}
        />
      );
    }

    return (
      <Login
        onCadastro={() => setMostrarCadastro(true)}
      />
    );
  }


  const renderizarPagina = () => {
    switch (paginaAtual) {
      case "Condomínios":
        return <Condominios />;

      case "Administradores":
        return <Administradores />;

      case "Usuários":
        return <Usuarios />;

      default:
        return <Condominios />;
    }
  };

  return (
    <Box sx={{ display: "flex" }}>
      <Menu
        paginaAtual={paginaAtual}
        setPaginaAtual={setPaginaAtual}
      />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minHeight: "100vh",
          backgroundColor: "#f5f7f6",
          p: 4,
        }}
      >
        {renderizarPagina()}
      </Box>
    </Box>
  );
}

export default App;