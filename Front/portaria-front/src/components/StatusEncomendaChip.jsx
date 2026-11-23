import { Chip } from "@mui/material";

import {
  STATUS_ENCOMENDA,
  obterNomeStatusEncomenda,
} from "../utils/perfis";

const CORES = {
  [STATUS_ENCOMENDA.AGUARDANDO_RETIRADA]: {
    fundo: "#FEF3C7",
    texto: "#92400E",
    borda: "#FDE68A",
  },
  [STATUS_ENCOMENDA.RETIRADA]: {
    fundo: "#DCFCE7",
    texto: "#166534",
    borda: "#BBF7D0",
  },
  [STATUS_ENCOMENDA.CONTESTADA]: {
    fundo: "#FEE2E2",
    texto: "#991B1B",
    borda: "#FECACA",
  },
};

export default function StatusEncomendaChip({ status }) {
  const cor = CORES[Number(status)] ?? {
    fundo: "#F1F5F9",
    texto: "#475569",
    borda: "#E2E8F0",
  };

  return (
    <Chip
      label={obterNomeStatusEncomenda(status)}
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
