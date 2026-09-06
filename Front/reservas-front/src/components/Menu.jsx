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
} from "@mui/material";

import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import BusinessRoundedIcon from "@mui/icons-material/BusinessRounded";
import ApartmentRoundedIcon from "@mui/icons-material/ApartmentRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";

import { useAuth } from "../context/AuthContext";

const drawerWidth = 260;

export default function Menu({
  paginaAtual,
  setPaginaAtual,
}) {
  const { usuario, logout } = useAuth();

  const isSuperAdmin =
    usuario?.perfil === "SuperAdmin";

  const opcoes = [
    {
      nome: "Home",
      icone: <HomeRoundedIcon />,
    },

    ...(isSuperAdmin
      ? [
          {
            nome: "Condomínios",
            icone: <BusinessRoundedIcon />,
          },
          {
            nome: "Administradores",
            icone: <ApartmentRoundedIcon />,
          },
          {
            nome: "Usuários",
            icone: <PeopleRoundedIcon />,
          },
        ]
      : []),
  ];

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,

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

        <Box>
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
        <Typography
          sx={{
            px: 1.5,
            mb: 1,
            fontSize: 11,
            fontWeight: 600,
            color: "#64748B",
            textTransform: "uppercase",
            letterSpacing: 1,
          }}
        >
          Menu
        </Typography>

        <List sx={{ p: 0 }}>
          {opcoes.map((opcao) => {
            const selecionado =
              paginaAtual === opcao.nome;

            return (
              <ListItemButton
                key={opcao.nome}
                selected={selecionado}
                onClick={() =>
                  setPaginaAtual(opcao.nome)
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
          <Avatar
            sx={{
              width: 38,
              height: 38,
              backgroundColor: "#2563EB",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {usuario?.nome
              ? usuario.nome
                  .substring(0, 2)
                  .toUpperCase()
              : "US"}
          </Avatar>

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
              {usuario?.perfil || "Usuário"}
            </Typography>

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