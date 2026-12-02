import { useEffect, useMemo, useState } from "react";

import { Box, Paper, Typography } from "@mui/material";

import PageTable from "../../components/PageTable";
import { filtrosLocalizacao } from "../../utils/filtrosLocalizacao";
import AppSnackbar from "../../components/AppSnackbar";
import StatusNotificacaoChip from "../../components/StatusNotificacaoChip";

import { useAuth } from "../../context/AuthContext";
import { buscarHistoricoAvisos } from "../../services/api";
import {
  formatarApartamento,
  formatarDataHora,
  formatarTelefone,
} from "../../utils/perfis";
import { STATUS_NOTIFICACAO } from "../../utils/notificacoes";
import { OPCOES_PERIODO, dentroDeDias } from "../../utils/periodo";

// Nome do status que a API devolve -> número usado pelo chip.
const STATUS_NUMERO = {
  Pendente: STATUS_NOTIFICACAO.PENDENTE,
  Enviada: STATUS_NOTIFICACAO.ENVIADA,
  Confirmada: STATUS_NOTIFICACAO.CONFIRMADA,
  Recusada: STATUS_NOTIFICACAO.RECUSADA,
  Erro: STATUS_NOTIFICACAO.ERRO,
};

const TIPOS = [
  "Aviso de chegada",
  "Lembrete de retirada",
  "Confirmação de retirada",
  "Motoboy",
  "iFood",
  "Visita",
  "Outro",
  "Comunicado",
];

function Indicador({ titulo, valor, cor, detalhe }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 180,
        p: 2.5,
        border: "1px solid var(--c-border)",
        borderRadius: 3,
      }}
    >
      <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>{titulo}</Typography>

      <Typography sx={{ fontSize: 28, fontWeight: 700, color: cor }}>
        {valor}
      </Typography>

      {detalhe && (
        <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>{detalhe}</Typography>
      )}
    </Paper>
  );
}

export default function HistoricoAvisos() {
  const { isSuperAdmin } = useAuth();

  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(false);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);

        const data = await buscarHistoricoAvisos(90);

        setItens(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        setSnackbar({
          open: true,
          message: error?.message || "Erro ao carregar o histórico.",
          severity: "error",
        });
      } finally {
        setLoading(false);
      }
    }

    carregar();
  }, []);

  const rows = useMemo(
    () =>
      itens.map((i) => ({
        ...i,
        id: i.chave,
        numeroApartamento: i.apartamento,
        apartamento: formatarApartamento(i.bloco, i.apartamento, i.tipoUnidade),
        statusNumero: STATUS_NUMERO[i.status] ?? 0,
      })),
    [itens]
  );

  const hoje = rows.filter(
    (r) => r.status !== "Pendente" && dentroDeDias(r.data, 0)
  ).length;

  const pendentes = rows.filter((r) => r.status === "Pendente").length;

  const columns = [
    {
      field: "data",
      label: "Data",
      render: (row) =>
        row.status === "Pendente"
          ? "— (não enviado)"
          : formatarDataHora(row.data),
    },
    { field: "tipo", label: "Tipo" },
    { field: "morador", label: "Morador" },
    { field: "apartamento", label: "Unidade" },
    {
      field: "whatsApp",
      label: "WhatsApp",
      render: (row) => (row.whatsApp ? formatarTelefone(row.whatsApp) : "—"),
    },
    {
      field: "detalhe",
      label: "Detalhe",
      render: (row) => row.detalhe || "—",
    },
    { field: "origem", label: "Origem" },
    ...(isSuperAdmin
      ? [
          {
            field: "condominio",
            label: "Condomínio",
            render: (row) => row.condominio || "—",
          },
        ]
      : []),
    {
      field: "enviadoPor",
      label: "Enviado por",
      render: (row) => row.enviadoPor || "—",
    },
    {
      field: "status",
      label: "Status",
      render: (row) => <StatusNotificacaoChip status={row.statusNumero} />,
    },
  ];

  return (
    <Box>
      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Indicador
          titulo="Avisos nos últimos 90 dias"
          valor={rows.length}
          cor="var(--c-text)"
        />
        <Indicador titulo="Enviados hoje" valor={hoje} cor="#16A34A" />
        <Indicador
          titulo="Pendentes de envio"
          valor={pendentes}
          cor="#B45309"
          detalhe="Encomendas registradas sem aviso enviado"
        />
      </Box>

      <PageTable
        titulo="Histórico de avisos"
        descricao="Todos os avisos feitos aos moradores pelo WhatsApp: chegada, lembrete, retirada e avisos rápidos."
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage="Nenhum aviso neste período."
        search={{
          enabled: true,
          placeholder: "Buscar por morador, apartamento ou tipo...",
          fields: [
            "morador",
            "apartamento",
            "tipo",
            "detalhe",
            "enviadoPor",
            "condominio",
          ],
        }}
        filters={[
          ...filtrosLocalizacao(rows, { superAdmin: isSuperAdmin, condominio: "condominio" }),
          {
            field: "origem",
            label: "Origem",
            options: [
              { value: "todos", label: "Todas" },
              { value: "Encomenda", label: "Encomenda" },
              { value: "Aviso rápido", label: "Aviso rápido" },
            ],
          },
          {
            field: "tipo",
            label: "Tipo",
            options: [
              { value: "todos", label: "Todos" },
              ...TIPOS.map((t) => ({ value: t, label: t })),
            ],
          },
          {
            field: "status",
            label: "Status",
            options: [
              { value: "todos", label: "Todos" },
              ...Object.keys(STATUS_NUMERO).map((s) => ({
                value: s,
                label: s,
              })),
            ],
          },
          { field: "data", label: "Data", options: OPCOES_PERIODO },
        ]}
        sortOptions={[
          { field: "data", label: "Data" },
          { field: "morador", label: "Morador" },
          { field: "apartamento", label: "Unidade" },
        ]}
      />

      <AppSnackbar
        open={snackbar.open}
        message={snackbar.message}
        severity={snackbar.severity}
        onClose={() =>
          setSnackbar((anterior) => ({ ...anterior, open: false }))
        }
      />
    </Box>
  );
}
