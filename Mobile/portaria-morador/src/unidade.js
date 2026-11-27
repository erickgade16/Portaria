// Tipos de unidade (mesmos valores do enum TipoUnidade da API).
const TIPOS = {
  1: { nome: "Apartamento", abrev: "Apto", bloco: "Bloco" },
  2: { nome: "Casa", abrev: "Casa", bloco: "Quadra" },
  3: { nome: "Sala", abrev: "Sala", bloco: "Bloco" },
  4: { nome: "Loja", abrev: "Loja", bloco: "Bloco" },
};

export function tipoUnidade(tipo) {
  return TIPOS[Number(tipo)] ?? TIPOS[1];
}
