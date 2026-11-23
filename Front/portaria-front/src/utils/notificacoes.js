// Mesmos valores dos enums StatusNotificacao e TipoNotificacao da API.
export const STATUS_NOTIFICACAO = {
  PENDENTE: 1,
  ENVIADA: 2,
  CONFIRMADA: 3,
  RECUSADA: 4,
  ERRO: 5,
};

export const TIPO_NOTIFICACAO = {
  ENCOMENDA_RECEBIDA: 1,
  CONFIRMACAO_RETIRADA: 2,
  LEMBRETE: 3,
};

export function nomeStatusNotificacao(status) {
  switch (Number(status)) {
    case STATUS_NOTIFICACAO.PENDENTE:
      return "Pendente";
    case STATUS_NOTIFICACAO.ENVIADA:
      return "Enviada";
    case STATUS_NOTIFICACAO.CONFIRMADA:
      return "Confirmada";
    case STATUS_NOTIFICACAO.RECUSADA:
      return "Recusada";
    case STATUS_NOTIFICACAO.ERRO:
      return "Erro";
    default:
      return "Desconhecido";
  }
}

export function nomeTipoNotificacao(tipo) {
  switch (Number(tipo)) {
    case TIPO_NOTIFICACAO.ENCOMENDA_RECEBIDA:
      return "Aviso de chegada";
    case TIPO_NOTIFICACAO.CONFIRMACAO_RETIRADA:
      return "Confirmação de retirada";
    case TIPO_NOTIFICACAO.LEMBRETE:
      return "Lembrete de retirada";
    default:
      return "Notificação";
  }
}
