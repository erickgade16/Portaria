import { useEffect, useMemo, useState } from "react";

import { Alert, Box, CircularProgress, Typography } from "@mui/material";

import StatusNotificacaoChip from "./StatusNotificacaoChip";

import { buscarNotificacoesEncomenda } from "../services/api";
import { formatarDataHora } from "../utils/perfis";
import { TIPO_NOTIFICACAO, nomeTipoNotificacao } from "../utils/notificacoes";

// A API devolve datas em UTC sem o "Z" no final.
function lerData(valor) {
  if (!valor) return null;

  const texto = String(valor);
  const temFuso = /Z$|[+-]\d{2}:?\d{2}$/.test(texto);
  const data = new Date(temFuso ? texto : `${texto}Z`);

  return Number.isNaN(data.getTime()) ? null : data;
}

// Notificação pendente ainda não tem data de envio: usa o momento do
// fato que a gerou só para posicionar na linha do tempo.
function dataDeReferencia(notificacao, encomenda) {
  if (notificacao.dataEnvio) return notificacao.dataEnvio;

  switch (Number(notificacao.tipo)) {
    case TIPO_NOTIFICACAO.ENCOMENDA_RECEBIDA:
      return encomenda.dataRecebimento;
    case TIPO_NOTIFICACAO.CONFIRMACAO_RETIRADA:
      return encomenda.dataRetirada;
    default:
      return null;
  }
}

// Linha do tempo da encomenda: recebida, avisos ao morador e retirada.
export default function HistoricoEncomenda({ encomenda }) {
  const [notificacoes, setNotificacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        setLoading(true);
        setErro("");

        const dados = await buscarNotificacoesEncomenda(encomenda.id);

        if (ativo) setNotificacoes(Array.isArray(dados) ? dados : []);
      } catch (error) {
        console.error(error);
        if (ativo) {
          setErro(error?.message || "Erro ao carregar o histórico.");
        }
      } finally {
        if (ativo) setLoading(false);
      }
    }

    carregar();

    return () => {
      ativo = false;
    };
  }, [encomenda.id]);

  const eventos = useMemo(() => {
    const lista = [
      {
        chave: "recebida",
        titulo: "Encomenda recebida",
        data: encomenda.dataRecebimento,
        detalhe: encomenda.nomeRecebidaPor
          ? `Por ${encomenda.nomeRecebidaPor}`
          : null,
        cor: "#2563EB",
      },
      ...notificacoes.map((n) => ({
        chave: `notificacao-${n.id}`,
        titulo: nomeTipoNotificacao(n.tipo),
        data: dataDeReferencia(n, encomenda),
        dataReal: n.dataEnvio,
        detalhe: n.nomeMorador ? `Para ${n.nomeMorador}` : null,
        status: n.status,
        cor: "#94A3B8",
      })),
    ];

    if (encomenda.dataRetirada) {
      lista.push({
        chave: "retirada",
        titulo: "Encomenda retirada",
        data: encomenda.dataRetirada,
        detalhe: encomenda.nomeRetiradaPor
          ? `Entregue por ${encomenda.nomeRetiradaPor}`
          : null,
        cor: "#16A34A",
      });
    }

    const tempo = (e) => lerData(e.data)?.getTime() ?? Infinity;

    return lista.sort((a, b) => tempo(a) - tempo(b));
  }, [encomenda, notificacoes]);

  return (
    <Box>
      <Typography sx={{ fontWeight: 700, color: "var(--c-text)", mb: 1.5 }}>
        Histórico
      </Typography>

      {erro && (
        <Alert severity="warning" sx={{ mb: 1.5 }}>
          {erro}
        </Alert>
      )}

      <Box sx={{ position: "relative", pl: 3 }}>
        <Box
          sx={{
            position: "absolute",
            left: 7,
            top: 8,
            bottom: 8,
            width: 2,
            backgroundColor: "#E2E8F0",
          }}
        />

        {eventos.map((evento) => (
          <Box key={evento.chave} sx={{ position: "relative", mb: 2 }}>
            <Box
              sx={{
                position: "absolute",
                left: -24,
                top: 4,
                width: 16,
                height: 16,
                borderRadius: "50%",
                backgroundColor: evento.cor,
                border: "3px solid #fff",
                boxShadow: "0 0 0 1px #E2E8F0",
              }}
            />

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                flexWrap: "wrap",
              }}
            >
              <Typography sx={{ fontWeight: 600 }}>{evento.titulo}</Typography>

              {evento.status !== undefined && (
                <StatusNotificacaoChip status={evento.status} />
              )}
            </Box>

            <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
              {evento.status !== undefined && !evento.dataReal
                ? "Ainda não enviada"
                : formatarDataHora(evento.data)}
              {evento.detalhe ? ` · ${evento.detalhe}` : ""}
            </Typography>
          </Box>
        ))}

        {loading && <CircularProgress size={20} sx={{ ml: -0.5 }} />}
      </Box>
    </Box>
  );
}
