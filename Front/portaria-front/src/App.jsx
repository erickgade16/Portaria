import { useEffect, useState } from "react";
import { Box, IconButton, Tooltip } from "@mui/material";

import Menu from "./components/Menu";
import ErrorBoundary from "./components/ErrorBoundary";
import PaginaErro from "./components/PaginaErro";
import Login from "./pages/Login/Login";
import Condominios from "./pages/Condominios/Condominios";
import Usuarios from "./pages/Usuarios/Usuarios";
import Administradores from "./pages/Administradores/Administradores";
import Moradores from "./pages/Moradores/Moradores";
import Apartamentos from "./pages/Apartamentos/Apartamentos";
import Encomendas from "./pages/Encomendas/Encomendas";
import Inicio from "./pages/Inicio/Inicio";
import Paradas from "./pages/Paradas/Paradas";
import Avisos from "./pages/Avisos/Avisos";
import HistoricoAvisos from "./pages/HistoricoAvisos/HistoricoAvisos";
import Comunicados from "./pages/Comunicados/Comunicados";
import Planos from "./pages/Planos/Planos";
import Autorizacoes from "./pages/Autorizacoes/Autorizacoes";
import Solicitacoes from "./pages/Solicitacoes/Solicitacoes";
import Configuracoes from "./pages/Configuracoes/Configuracoes";
import Relatorios from "./pages/Relatorios/Relatorios";
import Perfil from "./pages/Perfil/Perfil";
import Auditoria from "./pages/Auditoria/Auditoria";

import { useAuth } from "./context/AuthContext";
import { obterPaginasDoPerfil } from "./config/paginas";

const COMPONENTES = {
  inicio: Inicio,
  encomendas: Encomendas,
  paradas: Paradas,
  avisos: Avisos,
  comunicados: Comunicados,
  historico: HistoricoAvisos,
  condominios: Condominios,
  planos: Planos,
  autorizacoes: Autorizacoes,
  solicitacoes: Solicitacoes,
  configuracoes: Configuracoes,
  relatorios: Relatorios,
  moradores: Moradores,
  apartamentos: Apartamentos,
  usuarios: Usuarios,
  administradores: Administradores,
  auditoria: Auditoria,
  perfil: Perfil,
};

function App() {
  const { autenticado, perfil, logout } = useAuth();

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

  // Ao sair, esquece a aba aberta: quem entrar depois (talvez com outro
  // perfil) começa pela página inicial dele.
  useEffect(() => {
    if (!autenticado) setPaginaAtual(null);
  }, [autenticado]);

  if (!autenticado) {
    return <Login />;
  }

  const paginas = obterPaginasDoPerfil(perfil);

  // Sem aba escolhida: abre a primeira permitida. Aba escolhida que não é
  // do perfil: acesso negado (403). Aba que não existe: não encontrada (404).
  const semEscolha = paginaAtual === null || paginaAtual === undefined;

  const permitida =
    paginaAtual === "perfil" ||
    paginas.some((p) => p.chave === paginaAtual);

  const chaveAtiva = permitida
    ? paginaAtual
    : semEscolha
      ? paginas[0]?.chave
      : paginaAtual;

  let tipoErro = null;

  if (semEscolha && paginas.length === 0) {
    tipoErro = "sem-acesso";
  } else if (!permitida && !semEscolha) {
    tipoErro = Object.hasOwn(COMPONENTES, paginaAtual) ? "403" : "404";
  } else if (!COMPONENTES[chaveAtiva]) {
    tipoErro = "404";
  }

  const Pagina = tipoErro ? null : COMPONENTES[chaveAtiva];

  function irParaInicio() {
    setPaginaAtual(paginas[0]?.chave ?? null);
  }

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
          backgroundColor: "var(--c-bg)",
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
              <Box
                component="img"
                src="/favicon.svg"
                alt="GadePort"
                sx={{ width: 32, height: 32, borderRadius: 1.5 }}
              />
            </IconButton>
          </Tooltip>
        )}

        {tipoErro ? (
          <PaginaErro
            tipo={tipoErro}
            onInicio={paginas.length > 0 ? irParaInicio : undefined}
            onSair={tipoErro === "sem-acesso" ? logout : undefined}
          />
        ) : (
          <ErrorBoundary resetKey={chaveAtiva} onInicio={irParaInicio}>
            <Pagina onNavegar={setPaginaAtual} />
          </ErrorBoundary>
        )}
      </Box>
    </Box>
  );
}

export default App;
