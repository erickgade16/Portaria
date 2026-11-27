// Tipos de unidade (mesmos valores do enum TipoUnidade da API) e de
// condomínio (TipoCondominio). A tabela continua se chamando "apartamentos".

export const TIPO_UNIDADE = {
  APARTAMENTO: 1,
  CASA: 2,
  SALA: 3,
  LOJA: 4,
};

export const TIPOS_UNIDADE = [
  {
    valor: TIPO_UNIDADE.APARTAMENTO,
    nome: "Apartamento",
    abreviacao: "Apto",
    // Rótulo do campo e prefixo usado no texto ("Bloco A - Apto 12").
    campoBloco: "Bloco",
    prefixoBloco: "Bloco",
    exemploNumero: "Ex.: 101",
  },
  {
    valor: TIPO_UNIDADE.CASA,
    nome: "Casa",
    abreviacao: "Casa",
    campoBloco: "Quadra / rua",
    prefixoBloco: "Quadra",
    exemploNumero: "Ex.: 12",
  },
  {
    valor: TIPO_UNIDADE.SALA,
    nome: "Sala",
    abreviacao: "Sala",
    campoBloco: "Bloco / torre",
    prefixoBloco: "Bloco",
    exemploNumero: "Ex.: 304",
  },
  {
    valor: TIPO_UNIDADE.LOJA,
    nome: "Loja",
    abreviacao: "Loja",
    campoBloco: "Bloco / torre",
    prefixoBloco: "Bloco",
    exemploNumero: "Ex.: 5",
  },
];

export const TIPO_CONDOMINIO = {
  RESIDENCIAL: 1,
  CASAS: 2,
  COMERCIAL: 3,
  MISTO: 4,
};

export const TIPOS_CONDOMINIO = [
  { valor: TIPO_CONDOMINIO.RESIDENCIAL, nome: "Residencial (prédio)" },
  { valor: TIPO_CONDOMINIO.CASAS, nome: "Condomínio de casas" },
  { valor: TIPO_CONDOMINIO.COMERCIAL, nome: "Prédio comercial" },
  { valor: TIPO_CONDOMINIO.MISTO, nome: "Misto" },
];

export function obterTipoUnidade(tipo) {
  return (
    TIPOS_UNIDADE.find((t) => t.valor === Number(tipo)) ?? TIPOS_UNIDADE[0]
  );
}

export function nomeTipoUnidade(tipo) {
  return obterTipoUnidade(tipo).nome;
}

export function nomeTipoCondominio(tipo) {
  return (
    TIPOS_CONDOMINIO.find((t) => t.valor === Number(tipo))?.nome ??
    TIPOS_CONDOMINIO[0].nome
  );
}

// Tipo de unidade sugerido para cada tipo de condomínio.
export function tipoUnidadePadraoDoCondominio(tipoCondominio) {
  switch (Number(tipoCondominio)) {
    case TIPO_CONDOMINIO.CASAS:
      return TIPO_UNIDADE.CASA;

    case TIPO_CONDOMINIO.COMERCIAL:
      return TIPO_UNIDADE.SALA;

    default:
      return TIPO_UNIDADE.APARTAMENTO;
  }
}

// Sugere o tipo para uma unidade nova: o que mais aparece nas unidades
// já cadastradas (um condomínio de casas passa a sugerir "Casa" sozinho).
export function tipoUnidadeMaisComum(unidades = []) {
  const contagem = {};

  unidades.forEach((u) => {
    const tipo = Number(u.tipo ?? u.tipoUnidade ?? TIPO_UNIDADE.APARTAMENTO);
    contagem[tipo] = (contagem[tipo] ?? 0) + 1;
  });

  const maisComum = Object.entries(contagem).sort((a, b) => b[1] - a[1])[0];

  return maisComum ? Number(maisComum[0]) : TIPO_UNIDADE.APARTAMENTO;
}

// "Bloco A - Apto 12", "Quadra 3 - Casa 12", "Sala 304"...
export function formatarUnidade(bloco, numero, tipo) {
  if (!numero) {
    return "Não informado";
  }

  const { abreviacao, prefixoBloco } = obterTipoUnidade(tipo);
  const unidade = `${abreviacao} ${numero}`;

  return bloco ? `${prefixoBloco} ${bloco} - ${unidade}` : unidade;
}
