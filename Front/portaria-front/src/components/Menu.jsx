import { Fragment } from "react";

import {
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Avatar,
  IconButton,
  Tooltip,
} from "@mui/material";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";

import { useAuth } from "../context/AuthContext";
import { obterNomePerfil } from "../utils/perfis";
import { useModoCor } from "../theme/ModoCor";

const drawerWidth = 260;
const drawerWidthRecolhido = 76;

export default function Menu({
  paginas = [],
  paginaAtual,
  setPaginaAtual,
  onAbrirPerfil,
  aberto = true,
  onAlternar,
}) {
  const { usuario, logout } = useAuth();
  const { modo, alternar } = useModoCor();
  const largura = aberto ? drawerWidth : drawerWidthRecolhido;

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: largura,
        flexShrink: 0,
        transition: "width 225ms ease",

        "& .MuiDrawer-paper": {
          width: largura,
          overflowX: "hidden",
          transition: "width 225ms ease",

          // Barra de rolagem fina e discreta, no tom do menu.
          scrollbarWidth: "thin",
          scrollbarColor: "#334155 transparent",
          "&::-webkit-scrollbar": { width: 6 },
          "&::-webkit-scrollbar-track": { background: "transparent" },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "#334155",
            borderRadius: 3,
          },
          "&::-webkit-scrollbar-thumb:hover": { backgroundColor: "#475569" },
          boxSizing: "border-box",
          backgroundColor: "#0F172A",
          color: "#FFFFFF",
          borderRight: "1px solid #1E293B",
        },
      }}
    >
      {/* LOGO */}

      <Box
        sx={{
          minHeight: 84,
          display: "flex",
          alignItems: "center",
          justifyContent: aberto ? "flex-start" : "center",
          px: aberto ? 3 : 0,
          py: 2.5,
          gap: 1.5,
        }}
      >
        <Tooltip title={aberto ? "" : "Mostrar menu"} placement="right">
          <Box
            component="img"
            src="/favicon.svg"
            alt="GadePort"
            onClick={aberto ? undefined : onAlternar}
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              border: "1px solid #334155",
              cursor: aberto ? "default" : "pointer",
            }}
          />
        </Tooltip>

        {aberto && (
          <>
            <Box sx={{ flex: 1 }}>
              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: 18,
                  lineHeight: 1.2,
                  letterSpacing: "-0.01em",
                }}
              >
                GadePort
              </Typography>
            </Box>

            <Tooltip title="Minimizar menu">
              <IconButton
                onClick={onAlternar}
                aria-label="Minimizar menu"
                size="small"
                sx={{
                  color: "#94A3B8",
                  "&:hover": { backgroundColor: "#1E293B", color: "#FFFFFF" },
                }}
              >
                <ChevronLeftRoundedIcon />
              </IconButton>
            </Tooltip>
          </>
        )}
      </Box>

      <Divider
        sx={{
          borderColor: "#1E293B",
        }}
      />

      {/* NAVEGAÇÃO */}

      <Box
        sx={{
          px: aberto ? 2 : 1.25,
          pt: 3,
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        <List sx={{ p: 0 }}>
          {paginas.map((opcao, indice) => {
            const selecionado =
              paginaAtual === opcao.chave;

            const tituloGrupo =
              opcao.grupo && opcao.grupo !== paginas[indice - 1]?.grupo
                ? opcao.grupo
                : null;

            return (
              <Fragment key={opcao.chave}>
              {tituloGrupo && !aberto && indice > 0 && (
                <Divider sx={{ borderColor: "#1E293B", my: 1 }} />
              )}

              {tituloGrupo && aberto && (
                <Typography
                  sx={{
                    px: 1.5,
                    pt: 2,
                    pb: 0.75,
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: 0.8,
                    textTransform: "uppercase",
                    color: "var(--c-muted)",
                  }}
                >
                  {tituloGrupo}
                </Typography>
              )}

              <Tooltip
                title={aberto ? "" : opcao.nome}
                placement="right"
              >
              <ListItemButton
                selected={selecionado}
                onClick={() =>
                  setPaginaAtual(opcao.chave)
                }
                sx={{
                  mb: 0.5,
                  borderRadius: 2,
                  minHeight: 46,
                  justifyContent: aberto ? "flex-start" : "center",
                  px: aberto ? 2 : 0,

                  color: selecionado
                    ? "#FFFFFF"
                    : "#CBD5E1",

                  "& .MuiListItemIcon-root": {
                    minWidth: aberto ? 40 : 0,
                    justifyContent: "center",
                    color: selecionado
                      ? "#FFFFFF"
                      : "#94A3B8",
                  },

                  "&:hover": {
                    backgroundColor: "#1E293B",
                    color: "#FFFFFF",

                    "& .MuiListItemIcon-root": {
                      color: "#60A5FA",
                    },
                  },

                  "&.Mui-selected": {
                    backgroundColor: "#2563EB",
                    color: "#FFFFFF",

                    "& .MuiListItemIcon-root": {
                      color: "#FFFFFF",
                    },
                  },

                  "&.Mui-selected:hover": {
                    backgroundColor: "#1D4ED8",
                  },
                }}
              >
                <ListItemIcon>
                  {opcao.icone}
                </ListItemIcon>

                {aberto && (
                  <ListItemText
                    primary={opcao.nome}
                    slotProps={{
                      primary: {
                        sx: {
                          fontSize: 14,
                          fontWeight: selecionado
                            ? 600
                            : 500,
                        },
                      },
                    }}
                  />
                )}
              </ListItemButton>
              </Tooltip>
              </Fragment>
            );
          })}
        </List>
      </Box>

      {/* USUÁRIO LOGADO */}

      <Box sx={{ mt: "auto", p: aberto ? 2 : 1 }}>
        <Box
          sx={{
            p: aberto ? 1.5 : 0.5,
            py: aberto ? 1.5 : 1.5,
            display: "flex",
            flexDirection: aberto ? "row" : "column",
            alignItems: "center",
            gap: aberto ? 1.5 : 1,
            borderRadius: 3,
            backgroundColor: aberto ? "#111C33" : "transparent",
            border: aberto ? "1px solid #1E293B" : "none",
          }}
        >
          <Tooltip title="Meu perfil">
            <Avatar
              onClick={onAbrirPerfil}
              sx={{
                width: 36,
                height: 36,
                backgroundColor: "#2563EB",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                outline:
                  paginaAtual === "perfil" ? "2px solid #60A5FA" : "none",
                outlineOffset: 2,
                "&:hover": { backgroundColor: "#1D4ED8" },
              }}
            >
              {usuario?.nome
                ? usuario.nome.substring(0, 2).toUpperCase()
                : "US"}
            </Avatar>
          </Tooltip>

          {aberto && (
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              noWrap
              sx={{
                fontSize: 13.5,
                fontWeight: 600,
                color: "#FFFFFF",
                lineHeight: 1.3,
              }}
            >
              {usuario?.nome || "Usuário"}
            </Typography>

            <Typography
              noWrap
              title={usuario?.nomeCondominio || ""}
              sx={{
                fontSize: 12,
                color: "#94A3B8",
                lineHeight: 1.3,
              }}
            >
              {obterNomePerfil(usuario?.perfil)}
              {usuario?.nomeCondominio
                ? ` · ${usuario.nomeCondominio}`
                : ""}
            </Typography>
          </Box>
          )}

          <Tooltip
            title={modo === "dark" ? "Modo claro" : "Modo escuro"}
            placement={aberto ? "bottom" : "right"}
          >
            <IconButton
              onClick={alternar}
              aria-label="Alternar modo claro e escuro"
              size="small"
              sx={{
                color: "#94A3B8",
                "&:hover": { backgroundColor: "#1E293B", color: "#FBBF24" },
              }}
            >
              {modo === "dark" ? (
                <LightModeRoundedIcon fontSize="small" />
              ) : (
                <DarkModeRoundedIcon fontSize="small" />
              )}
            </IconButton>
          </Tooltip>

          <Tooltip title="Sair" placement={aberto ? "bottom" : "right"}>
            <IconButton
              onClick={logout}
              aria-label="Sair"
              size="small"
              sx={{
                color: "#94A3B8",
                "&:hover": { backgroundColor: "#1E293B", color: "#F87171" },
              }}
            >
              <LogoutRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Drawer>
  );
}