import { useEffect, useState } from "react";

import { buscarConfiguracao } from "../services/api";

// Mesmos padrões da API (ConfiguracaoCondominio).
export const MENSAGEM_LEMBRETE_PADRAO =
  "Olá, {nome}! Sua encomenda{origem} chegou {tempo} e ainda " +
  "está aguardando retirada na portaria do {condominio}. " +
  "Atendimento: {horario}.";

export const CONFIG_PADRAO = {
  nomeCondominio: "",
  diasParada: 3,
  diasCritica: 7,
  horarioAbertura: "08:00",
  horarioFechamento: "22:00",
  mensagemLembrete: MENSAGEM_LEMBRETE_PADRAO,
  mensagemRodape: null,
};

// Variáveis que o condomínio pode usar no texto do lembrete.
export const VARIAVEIS_LEMBRETE = [
  { nome: "{nome}", descricao: "primeiro nome do morador" },
  { nome: "{origem}", descricao: "transportadora, ex.: (Correios)" },
  { nome: "{tempo}", descricao: "há quanto tempo chegou, ex.: há 3 dias" },
  { nome: "{condominio}", descricao: "nome do condomínio" },
  { nome: "{horario}", descricao: "horário da portaria" },
];

export function preencherMensagem(modelo, valores) {
  return String(modelo ?? "").replace(/\{(\w+)\}/g, (trecho, chave) =>
    valores[chave] !== undefined ? valores[chave] : trecho
  );
}

export function adicionarRodape(mensagem, rodape) {
  const texto = String(rodape ?? "").trim();

  return texto ? `${mensagem}\n\n${texto}` : mensagem;
}

export function textoHorario(config) {
  return `${config.horarioAbertura} às ${config.horarioFechamento}`;
}

// Configuração do condomínio de quem está logado. Enquanto carrega (ou se
// der erro) valem os padrões, então as telas nunca ficam sem valores.
export function useConfiguracao() {
  const [config, setConfig] = useState(CONFIG_PADRAO);

  useEffect(() => {
    let ativo = true;

    buscarConfiguracao()
      .then((dados) => {
        if (ativo && dados) setConfig({ ...CONFIG_PADRAO, ...dados });
      })
      .catch((error) => console.error(error));

    return () => {
      ativo = false;
    };
  }, []);

  return config;
}
