import { Chip } from "@mui/material";

import {
  STATUS_NOTIFICACAO,
  nomeStatusNotificacao,
} from "../utils/notificacoes";

const CORES = {
  [STATUS_NOTIFICACAO.PENDENTE]: {
    fundo: "#FEF3C7",
    texto: "#92400E",
    borda: "#FDE68A",
  },
  [STATUS_NOTIFICACAO.ENVIADA]: {
    fundo: "#DBEAFE",
    texto: "#1E40AF",
    borda: "#BFDBFE",
  },
  [STATUS_NOTIFICACAO.CONFIRMADA]: {
    fundo: "#DCFCE7",
    texto: "#166534",
    borda: "#BBF7D0",
  },
  [STATUS_NOTIFICACAO.RECUSADA]: {
    fundo: "#FFEDD5",
    texto: "#9A3412",
    borda: "#FED7AA",
  },
  [STATUS_NOTIFICACAO.ERRO]: {
    fundo: "#FEE2E2",
    texto: "#991B1B",
    borda: "#FECACA",
  },
};

export default function StatusNotificacaoChip({ status }) {
  const cor = CORES[Number(status)] ?? {
    fundo: "#F1F5F9",
    texto: "#475569",
    borda: "#E2E8F0",
  };

  return (
    <Chip
      label={nomeStatusNotificacao(status)}
      size="small"
      sx={{
        fontWeight: 600,
        borderRadius: 1.5,
        backgroundColor: cor.fundo,
        color: cor.texto,
        border: "1px solid",
        borderColor: cor.borda,
      }}
    />
  );
}
