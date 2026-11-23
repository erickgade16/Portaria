import BusinessRoundedIcon from "@mui/icons-material/BusinessRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import HomeWorkRoundedIcon from "@mui/icons-material/HomeWorkRounded";
import ApartmentRoundedIcon from "@mui/icons-material/ApartmentRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import NotificationsActiveRoundedIcon from "@mui/icons-material/NotificationsActiveRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import AssessmentRoundedIcon from "@mui/icons-material/AssessmentRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";

import { PERFIL_TEXTO } from "../utils/perfis";

const { SUPER_ADMIN, ADMINISTRADOR, PORTEIRO } = PERFIL_TEXTO;

/**
 * Abas do menu e quem pode ver cada uma.
 * A primeira aba permitida é a página inicial do perfil.
 * A API também valida o perfil: esconder a aba é só para a interface.
 */
export const PAGINAS = [
  {
    chave: "inicio",
    nome: "Início",
    icone: <DashboardRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "encomendas",
    nome: "Encomendas",
    icone: <Inventory2RoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "paradas",
    nome: "Paradas",
    icone: <ScheduleRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "avisos",
    nome: "Avisar morador",
    icone: <NotificationsActiveRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "comunicados",
    nome: "Comunicados",
    icone: <CampaignRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "historico",
    nome: "Histórico de avisos",
    icone: <HistoryRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "relatorios",
    nome: "Relatórios",
    icone: <AssessmentRoundedIcon />,
    perfis: [ADMINISTRADOR, SUPER_ADMIN],
  },
  {
    chave: "condominios",
    nome: "Condomínios",
    icone: <BusinessRoundedIcon />,
    perfis: [SUPER_ADMIN],
  },
  {
    chave: "configuracoes",
    nome: "Configurações",
    icone: <SettingsRoundedIcon />,
    perfis: [SUPER_ADMIN],
  },
  {
    chave: "moradores",
    nome: "Moradores",
    icone: <HomeWorkRoundedIcon />,
    perfis: [SUPER_ADMIN, ADMINISTRADOR, PORTEIRO],
  },
  {
    chave: "apartamentos",
    nome: "Apartamentos",
    icone: <ApartmentRoundedIcon />,
    perfis: [SUPER_ADMIN, ADMINISTRADOR, PORTEIRO],
  },
  {
    chave: "usuarios",
    nome: "Equipe",
    icone: <PeopleRoundedIcon />,
    perfis: [SUPER_ADMIN, ADMINISTRADOR],
  },
];

export function obterPaginasDoPerfil(perfil) {
  return PAGINAS.filter((pagina) => pagina.perfis.includes(perfil));
}
