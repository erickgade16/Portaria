// A API devolve datas em UTC sem o "Z" no final.
function lerData(valor) {
  if (!valor) return null;

  const texto = String(valor);
  const temFuso = /Z$|[+-]\d{2}:?\d{2}$/.test(texto);
  const data = new Date(temFuso ? texto : `${texto}Z`);

  return Number.isNaN(data.getTime()) ? null : data;
}

// dias = 0 -> hoje; dias = 7 -> nos últimos 7 dias (contando hoje).
export function dentroDeDias(valor, dias) {
  const data = lerData(valor);

  if (!data) return false;

  const inicio = new Date();
  inicio.setHours(0, 0, 0, 0);
  inicio.setDate(inicio.getDate() - dias);

  return data >= inicio;
}

// Opções prontas para um filtro de data do PageTable.
export const OPCOES_PERIODO = [
  { value: "todos", label: "Qualquer data" },
  { value: "hoje", label: "Hoje", test: (v) => dentroDeDias(v, 0) },
  { value: "7dias", label: "Últimos 7 dias", test: (v) => dentroDeDias(v, 6) },
  {
    value: "30dias",
    label: "Últimos 30 dias",
    test: (v) => dentroDeDias(v, 29),
  },
];
