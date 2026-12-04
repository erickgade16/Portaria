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
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import HowToRegRoundedIcon from "@mui/icons-material/HowToRegRounded";
import PersonAddRoundedIcon from "@mui/icons-material/PersonAddRounded";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import ReportProblemRoundedIcon from "@mui/icons-material/ReportProblemRounded";
import PollRoundedIcon from "@mui/icons-material/PollRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import ManageSearchRoundedIcon from "@mui/icons-material/ManageSearchRounded";

import { PERFIL_TEXTO } from "../utils/perfis";

const { SUPER_ADMIN, ADMINISTRADOR, PORTEIRO } = PERFIL_TEXTO;

/**
 * Abas do menu e quem pode ver cada uma.
 * A primeira aba permitida é a página inicial do perfil.
 * "grupo" agrupa as abas no menu (título da seção); a ordem desta lista é a do menu.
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
    grupo: "Operação",
    icone: <Inventory2RoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "paradas",
    nome: "Paradas",
    grupo: "Operação",
    icone: <ScheduleRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "autorizacoes",
    nome: "Autorização de entrada",
    grupo: "Operação",
    icone: <HowToRegRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "reservas",
    nome: "Reservas",
    grupo: "Operação",
    icone: <EventAvailableRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "ocorrencias",
    nome: "Ocorrências",
    grupo: "Operação",
    icone: <ReportProblemRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "enquetes",
    nome: "Enquetes",
    grupo: "Comunicação",
    icone: <PollRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "classificados",
    nome: "Classificados",
    grupo: "Comunicação",
    icone: <StorefrontRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "avisos",
    nome: "Avisar morador",
    grupo: "Comunicação",
    icone: <NotificationsActiveRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "comunicados",
    nome: "Comunicados",
    grupo: "Comunicação",
    icone: <CampaignRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "historico",
    nome: "Histórico de avisos",
    grupo: "Comunicação",
    icone: <HistoryRoundedIcon />,
    perfis: [ADMINISTRADOR, PORTEIRO, SUPER_ADMIN],
  },
  {
    chave: "moradores",
    nome: "Moradores",
    grupo: "Cadastros",
    icone: <HomeWorkRoundedIcon />,
    perfis: [SUPER_ADMIN, ADMINISTRADOR, PORTEIRO],
  },
  {
    chave: "solicitacoes",
    nome: "Solicitações",
    grupo: "Cadastros",
    icone: <PersonAddRoundedIcon />,
    perfis: [SUPER_ADMIN, ADMINISTRADOR, PORTEIRO],
  },
  {
    chave: "apartamentos",
    nome: "Unidades",
    grupo: "Cadastros",
    icone: <ApartmentRoundedIcon />,
    perfis: [SUPER_ADMIN, ADMINISTRADOR, PORTEIRO],
  },
  {
    chave: "usuarios",
    nome: "Equipe",
    grupo: "Cadastros",
    icone: <PeopleRoundedIcon />,
    perfis: [SUPER_ADMIN, ADMINISTRADOR],
  },
  {
    chave: "administradores",
    nome: "Administradores",
    grupo: "Cadastros",
    icone: <AdminPanelSettingsRoundedIcon />,
    perfis: [SUPER_ADMIN],
  },
  {
    chave: "relatorios",
    nome: "Relatórios",
    grupo: "Administração",
    icone: <AssessmentRoundedIcon />,
    perfis: [ADMINISTRADOR, SUPER_ADMIN],
  },
  {
    chave: "condominios",
    nome: "Condomínios",
    grupo: "Administração",
    icone: <BusinessRoundedIcon />,
    perfis: [SUPER_ADMIN],
  },
  {
    chave: "planos",
    nome: "Planos e cobrança",
    grupo: "Administração",
    icone: <PaymentsRoundedIcon />,
    perfis: [SUPER_ADMIN],
  },
  {
    chave: "auditoria",
    nome: "Auditoria",
    grupo: "Administração",
    icone: <ManageSearchRoundedIcon />,
    perfis: [SUPER_ADMIN],
  },
  {
    chave: "configuracoes",
    nome: "Configurações",
    grupo: "Administração",
    icone: <SettingsRoundedIcon />,
    perfis: [SUPER_ADMIN],
  },
];

// modulosDesativados: abas que o SuperAdmin desligou para o condomínio
// (chaves "site.xxx"). Perfil e abas só do SuperAdmin não entram nisso.
export function obterPaginasDoPerfil(perfil, modulosDesativados = []) {
  return PAGINAS.filter(
    (pagina) =>
      pagina.perfis.includes(perfil) &&
      !modulosDesativados.includes(`site.${pagina.chave}`)
  );
}
