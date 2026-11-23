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
  Button,
  IconButton,
  Tooltip,
} from "@mui/material";

import ApartmentRoundedIcon from "@mui/icons-material/ApartmentRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";

import { useAuth } from "../context/AuthContext";
import { obterNomePerfil } from "../utils/perfis";

const drawerWidth = 260;

export default function Menu({
  paginas = [],
  paginaAtual,
  setPaginaAtual,
  onAbrirPerfil,
  aberto = true,
  onAlternar,
}) {
  const { usuario, logout } = useAuth();

  return (
    <Drawer
      variant="persistent"
      open={aberto}
      sx={{
        width: aberto ? drawerWidth : 0,
        flexShrink: 0,
        transition: "width 225ms ease",

        "& .MuiDrawer-paper": {
          width: drawerWidth,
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
          height: 72,
          display: "flex",
          alignItems: "center",
          px: 3,
          gap: 1.5,
        }}
      >
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 2,
            backgroundColor: "#2563EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ApartmentRoundedIcon />
        </Box>

        <Box sx={{ flex: 1 }}>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: 16,
              lineHeight: 1.2,
            }}
          >
            Portaria
          </Typography>

          <Typography
            sx={{
              fontSize: 12,
              color: "#94A3B8",
            }}
          >
            Gestão condominial
          </Typography>
        </Box>

        <Tooltip title="Esconder menu">
          <IconButton
            onClick={onAlternar}
            aria-label="Esconder menu"
            size="small"
            sx={{
              color: "#94A3B8",
              "&:hover": { backgroundColor: "#1E293B", color: "#FFFFFF" },
            }}
          >
            <ChevronLeftRoundedIcon />
          </IconButton>
        </Tooltip>
      </Box>

      <Divider
        sx={{
          borderColor: "#1E293B",
        }}
      />

      {/* NAVEGAÇÃO */}

      <Box
        sx={{
          px: 2,
          pt: 3,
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
              {tituloGrupo && (
                <Typography
                  sx={{
                    px: 1.5,
                    pt: 2,
                    pb: 0.75,
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: 0.8,
                    textTransform: "uppercase",
                    color: "#64748B",
                  }}
                >
                  {tituloGrupo}
                </Typography>
              )}

              <ListItemButton
                selected={selecionado}
                onClick={() =>
                  setPaginaAtual(opcao.chave)
                }
                sx={{
                  mb: 0.5,
                  borderRadius: 2,
                  minHeight: 46,

                  color: selecionado
                    ? "#FFFFFF"
                    : "#CBD5E1",

                  "& .MuiListItemIcon-root": {
                    minWidth: 40,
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
              </ListItemButton>
              </Fragment>
            );
          })}
        </List>
      </Box>

      {/* USUÁRIO LOGADO */}

      <Box sx={{ mt: "auto" }}>
        <Divider
          sx={{
            borderColor: "#1E293B",
          }}
        />

        <Box
          sx={{
            p: 2,
            display: "flex",
            alignItems: "center",
            gap: 1.5,
          }}
        >
          <Tooltip title="Meu perfil">
          <Avatar
            onClick={onAbrirPerfil}
            sx={{
              width: 38,
              height: 38,
              backgroundColor: "#2563EB",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              outline:
                paginaAtual === "perfil" ? "2px solid #60A5FA" : "none",
              outlineOffset: 2,
              "&:hover": { backgroundColor: "#1D4ED8" },
            }}
          >
            {usuario?.nome
              ? usuario.nome
                  .substring(0, 2)
                  .toUpperCase()
              : "US"}
          </Avatar>
          </Tooltip>

          <Box
            sx={{
              minWidth: 0,
              flex: 1,
            }}
          >
            <Typography
              noWrap
              sx={{
                fontSize: 14,
                fontWeight: 600,
                color: "#FFFFFF",
                mb: 0.5,
              }}
            >
              {usuario?.nome || "Usuário"}
            </Typography>

            <Typography
              noWrap
              sx={{
                fontSize: 12,
                color: "#94A3B8",
              }}
            >
              {obterNomePerfil(usuario?.perfil)}
            </Typography>

            {usuario?.nomeCondominio && (
              <Typography
                noWrap
                title={usuario.nomeCondominio}
                sx={{
                  fontSize: 12,
                  color: "#64748B",
                }}
              >
                {usuario.nomeCondominio}
              </Typography>
            )}

            <Button
              fullWidth
              variant="outlined"
              onClick={logout}
              sx={{
                mt: 2,
                color: "#CBD5E1",
                borderColor: "#334155",
                textTransform: "none",
                fontWeight: 600,
                borderRadius: 2,

                "&:hover": {
                  borderColor: "#60A5FA",
                  backgroundColor: "#1E293B",
                },
              }}
            >
              Sair
            </Button>
          </Box>
        </Box>
      </Box>
    </Drawer>
  );
}