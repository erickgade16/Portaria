// Filtros de localização das tabelas. Com "Todos" os tipos só aparecem
// Condomínio (SuperAdmin) e Tipo de unidade; ao escolher um tipo surgem os
// filtros daquele tipo (bloco, andar, número, lote, empresa, nome da loja).

import { TIPO_UNIDADE, TIPOS_UNIDADE } from "./unidades";

function valoresUnicos(rows, campo) {
  const valores = rows
    .map((linha) => linha[campo])
    .filter((valor) => {
      const texto = String(valor ?? "").trim();

      return texto !== "" && texto !== "—" && texto !== "Não informado";
    });

  return [...new Set(valores)].sort((a, b) =>
    String(a).localeCompare(String(b), "pt-BR", { numeric: true })
  );
}

function montar(rows, campo, label, extra = {}) {
  const valores = valoresUnicos(rows, campo);

  if (valores.length === 0) return null;

  return {
    field: campo,
    label,
    ...extra,
    options: [
      { value: "todos", label: "Todos" },
      ...valores.map((valor) => ({ value: valor, label: String(valor) })),
    ],
  };
}

// Filtros que dependem do tipo escolhido: Andar, Número (digitado, exato),
// Lote, Empresa/ocupante e Nome da loja. Só aparecem para os tipos que usam.
export function filtrosDetalheUnidade({
  numero = "numeroApartamento",
  tipo = "tipoUnidade",
  numeroSempre = false,
} = {}) {
  const ehTipo =
    (...tipos) =>
    (filtros) =>
      tipos.includes(Number(filtros[tipo]));

  return [
    {
      field: "andar",
      label: "Andar",
      modo: "exato",
      placeholder: "Ex.: 3",
      visivelQuando: ehTipo(TIPO_UNIDADE.APARTAMENTO, TIPO_UNIDADE.SALA),
    },
    {
      field: numero,
      label: "Número",
      modo: "exato",
      placeholder: "Ex.: 101",
      // Em telas só de moradores o número pode ser buscado sem escolher tipo.
      visivelQuando: numeroSempre
        ? undefined
        : ehTipo(
            TIPO_UNIDADE.APARTAMENTO,
            TIPO_UNIDADE.CASA,
            TIPO_UNIDADE.SALA,
            TIPO_UNIDADE.LOJA
          ),
    },
    {
      field: "lote",
      label: "Lote",
      modo: "exato",
      placeholder: "Ex.: 7",
      visivelQuando: ehTipo(TIPO_UNIDADE.CASA),
    },
    {
      field: "ocupante",
      label: "Empresa / ocupante",
      modo: "contem",
      visivelQuando: ehTipo(TIPO_UNIDADE.SALA),
    },
    {
      field: "nomeLoja",
      label: "Nome da loja",
      modo: "contem",
      visivelQuando: ehTipo(TIPO_UNIDADE.LOJA),
    },
  ];
}

/**
 * @param rows linhas da tabela (com os campos da unidade vindos da API)
 * @param opcoes.superAdmin mostra o filtro de condomínio
 * @param opcoes.condominio campo do condomínio na linha
 * @param opcoes.bloco campo do bloco/quadra na linha
 * @param opcoes.numero campo do número da unidade (sem bloco) na linha
 * @param opcoes.tipo campo do tipo da unidade na linha
 */
export function filtrosLocalizacao(
  rows,
  {
    superAdmin = false,
    condominio = "nomeCondominio",
    bloco = "bloco",
    numero = "numeroApartamento",
    tipo = "tipoUnidade",
    numeroSempre = false,
  } = {}
) {
  const ehTipo =
    (...tipos) =>
    (filtros) =>
      tipos.includes(Number(filtros[tipo]));

  const escolheuTipo = (filtros) =>
    [1, 2, 3, 4].includes(Number(filtros[tipo]));

  const blocoFiltro = montar(rows, bloco, "Bloco / quadra", {
    visivelQuando: escolheuTipo,
  });

  return [
    superAdmin ? montar(rows, condominio, "Condomínio", { searchable: true }) : null,
    // Mostra sempre os quatro tipos, mesmo os que ainda não têm registro.
    {
      field: tipo,
      label: "Tipo de unidade",
      options: [
        { value: "todos", label: "Todos" },
        ...TIPOS_UNIDADE.map((t) => ({ value: t.valor, label: t.nome })),
      ],
    },
    // Mesmo campo, rótulo diferente: casa usa "Quadra / rua".
    blocoFiltro && {
      ...blocoFiltro,
      label: "Bloco / torre",
      visivelQuando: (filtros) =>
        escolheuTipo(filtros) &&
        !ehTipo(TIPO_UNIDADE.CASA)(filtros),
    },
    blocoFiltro && {
      ...blocoFiltro,
      field: bloco,
      label: "Quadra / rua",
      visivelQuando: ehTipo(TIPO_UNIDADE.CASA),
    },
    ...filtrosDetalheUnidade({ numero, tipo, numeroSempre }),
  ].filter(Boolean);
}
