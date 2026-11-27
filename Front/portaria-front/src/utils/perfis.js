import { formatarUnidade } from "./unidades";

// Mesmos valores do enum PerfilUsuario da API.
export const PERFIL = {
  SEM_PERFIL: 0,
  SUPER_ADMIN: 1,
  ADMINISTRADOR: 2,
  PORTEIRO: 3,
  MORADOR: 4,
};

// O login devolve o perfil como texto ("SuperAdmin", "Porteiro"...).
export const PERFIL_TEXTO = {
  SUPER_ADMIN: "SuperAdmin",
  ADMINISTRADOR: "Administrador",
  PORTEIRO: "Porteiro",
  MORADOR: "Morador",
};

export function obterNomePerfil(perfil) {
  switch (perfil) {
    case PERFIL.SUPER_ADMIN:
    case PERFIL_TEXTO.SUPER_ADMIN:
      return "Super Admin";

    case PERFIL.ADMINISTRADOR:
    case PERFIL_TEXTO.ADMINISTRADOR:
      return "Administrador";

    case PERFIL.PORTEIRO:
    case PERFIL_TEXTO.PORTEIRO:
      return "Porteiro";

    case PERFIL.MORADOR:
    case PERFIL_TEXTO.MORADOR:
      return "Morador";

    default:
      return "Sem perfil";
  }
}

// Mesmos valores do enum StatusEncomenda da API.
export const STATUS_ENCOMENDA = {
  AGUARDANDO_RETIRADA: 1,
  RETIRADA: 2,
  CONTESTADA: 3,
};

export function obterNomeStatusEncomenda(status) {
  switch (Number(status)) {
    case STATUS_ENCOMENDA.AGUARDANDO_RETIRADA:
      return "Aguardando retirada";

    case STATUS_ENCOMENDA.RETIRADA:
      return "Retirada";

    case STATUS_ENCOMENDA.CONTESTADA:
      return "Contestada";

    default:
      return "Desconhecido";
  }
}

// Texto da unidade conforme o tipo: "Bloco A - Apto 12", "Casa 12", "Sala 304".
// Sem o tipo, assume apartamento.
export function formatarApartamento(bloco, numero, tipo) {
  return formatarUnidade(bloco, numero, tipo);
}

/**
 * A API grava as datas em UTC mas devolve sem o "Z" no final,
 * então o navegador acharia que é horário local. Aqui corrige isso.
 */
export function formatarDataHora(valor) {
  if (!valor) {
    return "—";
  }

  const texto = String(valor);
  const temFuso = /Z$|[+-]\d{2}:?\d{2}$/.test(texto);
  const data = new Date(temFuso ? texto : `${texto}Z`);

  if (Number.isNaN(data.getTime())) {
    return "—";
  }

  return data.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Máscara de telefone enquanto digita:
 * "11988733392" -> "(11) 98873-3392"   |   "1133334444" -> "(11) 3333-4444"
 * Também serve para exibir o número salvo (a API guarda só os dígitos).
 */
export function formatarTelefone(valor) {
  let d = String(valor ?? "").replace(/\D/g, "");

  // Número salvo com o 55 do Brasil na frente.
  if (d.length > 11 && d.startsWith("55")) {
    d = d.slice(2);
  }

  d = d.slice(0, 11);

  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  }

  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function somenteDigitos(valor) {
  return String(valor ?? "").replace(/\D/g, "");
}

export function telefoneValido(valor) {
  const d = somenteDigitos(valor);

  return d.length === 10 || d.length === 11;
}
