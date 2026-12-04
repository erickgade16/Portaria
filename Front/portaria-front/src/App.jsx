import { useEffect, useState } from "react";
import { Box, IconButton, Tooltip } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";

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
import Reservas from "./pages/Reservas/Reservas";
import Ocorrencias from "./pages/Ocorrencias/Ocorrencias";
import Enquetes from "./pages/Enquetes/Enquetes";
import Classificados from "./pages/Classificados/Classificados";

import { useAuth } from "./context/AuthContext";
import { useModoCor } from "./theme/ModoCor";
import { obterPaginasDoPerfil } from "./config/paginas";
import { buscarMeuPerfil } from "./services/api";

const giro = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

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
  reservas: Reservas,
  ocorrencias: Ocorrencias,
  enquetes: Enquetes,
  classificados: Classificados,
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
  const { autenticado, perfil, usuario, atualizarUsuario, logout } = useAuth();

  const [paginaAtual, setPaginaAtual] = useState(null);

  const { modo, alternar: alternarModo } = useModoCor();

  // Recarregar a tela: remonta a página atual, que busca os dados de novo.
  const [recarga, setRecarga] = useState(0);
  const [girando, setGirando] = useState(false);

  function recarregar() {
    setRecarga((n) => n + 1);
    setGirando(true);
    setTimeout(() => setGirando(false), 700);
  }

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

  // Pega do servidor as abas ligadas para o condomínio: a mudança feita pelo
  // SuperAdmin aparece ao abrir o site ou ao recarregar a tela.
  useEffect(() => {
    if (!autenticado) return;

    let cancelado = false;

    buscarMeuPerfil()
      .then((dados) => {
        if (!cancelado && Array.isArray(dados?.modulosDesativados)) {
          atualizarUsuario({ modulosDesativados: dados.modulosDesativados });
        }
      })
      .catch(() => {});

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autenticado, recarga]);

  // Ao sair, esquece a aba aberta: quem entrar depois (talvez com outro
  // perfil) começa pela página inicial dele.
  useEffect(() => {
    if (!autenticado) setPaginaAtual(null);
  }, [autenticado]);

  if (!autenticado) {
    return <Login />;
  }

  const paginas = obterPaginasDoPerfil(perfil, usuario?.modulosDesativados ?? []);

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
        {tipoErro ? (
          <PaginaErro
            tipo={tipoErro}
            onInicio={paginas.length > 0 ? irParaInicio : undefined}
            onSair={tipoErro === "sem-acesso" ? logout : undefined}
          />
        ) : (
          <ErrorBoundary resetKey={chaveAtiva} onInicio={irParaInicio}>
            <Pagina key={recarga} onNavegar={setPaginaAtual} />
          </ErrorBoundary>
        )}

        {!tipoErro && (
          <Box
            sx={{
              position: "fixed",
              right: 24,
              bottom: 24,
              zIndex: 1100,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 1.5,
            }}
          >
            {chaveAtiva === "inicio" && (
              <Tooltip
                title={modo === "dark" ? "Modo claro" : "Modo escuro"}
                placement="left"
              >
                <IconButton
                  onClick={alternarModo}
                  aria-label="Alternar modo claro e escuro"
                  sx={{
                    width: 44,
                    height: 44,
                    color: "var(--c-muted)",
                    backgroundColor: "var(--c-surface)",
                    border: "1px solid var(--c-border)",
                    boxShadow: "0 4px 14px rgba(15, 23, 42, 0.12)",
                    "&:hover": { backgroundColor: "var(--c-subtle)" },
                  }}
                >
                  {modo === "dark" ? <LightModeRoundedIcon /> : <DarkModeRoundedIcon />}
                </IconButton>
              </Tooltip>
            )}

            <Tooltip title="Recarregar tela" placement="left">
              <IconButton
                onClick={recarregar}
                aria-label="Recarregar tela"
                sx={{
                  width: 44,
                  height: 44,
                  color: "#fff",
                  backgroundColor: "#2563EB",
                  boxShadow: "0 4px 14px rgba(37, 99, 235, 0.35)",
                  "&:hover": { backgroundColor: "#1D4ED8" },
                }}
              >
                <RefreshRoundedIcon
                  sx={{ animation: girando ? `${giro} 0.7s ease` : "none" }}
                />
              </IconButton>
            </Tooltip>
          </Box>
        )}
      </Box>
    </Box>
  );
}

export default App;
