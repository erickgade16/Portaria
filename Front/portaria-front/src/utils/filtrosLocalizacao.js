// Filtros de localização das tabelas: Condomínio (só SuperAdmin), Tipo,
// Bloco e Unidade, montados a partir dos valores que existem na própria lista.
// Com muitas opções o PageTable mostra uma lista com busca.

import { TIPOS_UNIDADE } from "./unidades";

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

/**
 * @param rows linhas da tabela (já com o campo "apartamento" montado)
 * @param opcoes.superAdmin mostra o filtro de condomínio
 * @param opcoes.condominio nome do campo do condomínio na linha
 * @param opcoes.bloco nome do campo do bloco na linha
 * @param opcoes.apartamento nome do campo do apartamento na linha
 */
export function filtrosLocalizacao(
  rows,
  {
    superAdmin = false,
    condominio = "nomeCondominio",
    bloco = "bloco",
    apartamento = "apartamento",
    tipo = "tipoUnidade",
  } = {}
) {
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
    montar(rows, bloco, "Bloco / quadra"),
    montar(rows, apartamento, "Unidade", {
      searchable: true,
      largura: 200,
    }),
  ].filter(Boolean);
}
