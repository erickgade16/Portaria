import { useState } from "react";
import { Box, IconButton, Tooltip } from "@mui/material";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";

import Menu from "./components/Menu";
import Login from "./pages/Login/Login";
import Condominios from "./pages/Condominios/Condominios";
import Usuarios from "./pages/Usuarios/Usuarios";
import Moradores from "./pages/Moradores/Moradores";
import Apartamentos from "./pages/Apartamentos/Apartamentos";
import Encomendas from "./pages/Encomendas/Encomendas";
import Inicio from "./pages/Inicio/Inicio";
import Paradas from "./pages/Paradas/Paradas";
import Avisos from "./pages/Avisos/Avisos";
import Configuracoes from "./pages/Configuracoes/Configuracoes";
import Relatorios from "./pages/Relatorios/Relatorios";
import Perfil from "./pages/Perfil/Perfil";

import { useAuth } from "./context/AuthContext";
import { obterPaginasDoPerfil } from "./config/paginas";

const COMPONENTES = {
  inicio: Inicio,
  encomendas: Encomendas,
  paradas: Paradas,
  avisos: Avisos,
  condominios: Condominios,
  configuracoes: Configuracoes,
  relatorios: Relatorios,
  moradores: Moradores,
  apartamentos: Apartamentos,
  usuarios: Usuarios,
  perfil: Perfil,
};

function App() {
  const { autenticado, perfil } = useAuth();

  const [paginaAtual, setPaginaAtual] = useState(null);

  // Menu lateral recolhível; a escolha fica guardada neste navegador.
  const [menuAberto, setMenuAberto] = useState(() => {
    try {
      return localStorage.getItem("menuAberto") !== "false";
    } catch {
      return true;
    }
  });

  function alternarMenu() {
    setMenuAberto((atual) => {
      const novo = !atual;

      try {
        localStorage.setItem("menuAberto", String(novo));
      } catch {
        // sem armazenamento: só não lembra a escolha
      }

      return novo;
    });
  }

  if (!autenticado) {
    return <Login />;
  }

  const paginas = obterPaginasDoPerfil(perfil);

  // Se a aba escolhida não é do perfil (ou nenhuma foi escolhida),
  // abre a primeira permitida.
  const chaveAtiva =
    paginaAtual === "perfil" ||
    paginas.some((p) => p.chave === paginaAtual)
    ? paginaAtual
    : paginas[0]?.chave;

  const Pagina = COMPONENTES[chaveAtiva];

  return (
    <Box sx={{ display: "flex" }}>
      <Menu
        paginas={paginas}
        paginaAtual={chaveAtiva}
        setPaginaAtual={setPaginaAtual}
        onAbrirPerfil={() => setPaginaAtual("perfil")}
        aberto={menuAberto}
        onAlternar={alternarMenu}
      />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minHeight: "100vh",
          backgroundColor: "#f5f7f6",
          p: 4,
          minWidth: 0,
        }}
      >
        {!menuAberto && (
          <Tooltip title="Mostrar menu">
            <IconButton
              onClick={alternarMenu}
              aria-label="Mostrar menu"
              sx={{ mb: 1, ml: -1 }}
            >
              <MenuRoundedIcon />
            </IconButton>
          </Tooltip>
        )}

        {Pagina ? (
          <Pagina onNavegar={setPaginaAtual} />
        ) : (
          <Box sx={{ color: "#64748B" }}>
            Seu perfil não tem acesso a nenhuma tela.
          </Box>
        )}
      </Box>
    </Box>
  );
}

export default App;
