import { useEffect, useState } from "react";

import { Alert, Box } from "@mui/material";

import PageTable from "../../components/PageTable";
import AppSnackbar from "../../components/AppSnackbar";
import StatusEncomendaChip from "../../components/StatusEncomendaChip";

import { buscarEncomendas } from "../../services/api";
import {
  STATUS_ENCOMENDA,
  formatarDataHora,
} from "../../utils/perfis";

export default function MinhasEncomendas() {
  const [encomendas, setEncomendas] = useState([]);
  const [loading, setLoading] = useState(false);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "error",
  });

  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);

        // A API já devolve só as encomendas do morador logado.
        const data = await buscarEncomendas();

        setEncomendas(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        setSnackbar({
          open: true,
          message: error?.message || "Erro ao carregar encomendas.",
          severity: "error",
        });
      } finally {
        setLoading(false);
      }
    }

    carregar();
  }, []);

  const aguardando = encomendas.filter(
    (e) => e.status === STATUS_ENCOMENDA.AGUARDANDO_RETIRADA
  ).length;

  const columns = [
    {
      field: "dataRecebimento",
      label: "Chegou em",
      render: (row) => formatarDataHora(row.dataRecebimento),
    },
    {
      field: "transportadora",
      label: "Transportadora",
      render: (row) => row.transportadora || "—",
    },
    {
      field: "codigoRastreio",
      label: "Rastreio",
      render: (row) => row.codigoRastreio || "—",
    },
    {
      field: "observacao",
      label: "Observação",
      render: (row) => row.observacao || "—",
    },
    {
      field: "status",
      label: "Status",
      render: (row) => <StatusEncomendaChip status={row.status} />,
    },
    {
      field: "dataRetirada",
      label: "Retirada em",
      render: (row) => formatarDataHora(row.dataRetirada),
    },
  ];

  return (
    <Box>
      {aguardando > 0 && (
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          {aguardando === 1
            ? "Você tem 1 encomenda esperando na portaria."
            : `Você tem ${aguardando} encomendas esperando na portaria.`}
        </Alert>
      )}

      <PageTable
        titulo="Minhas encomendas"
        descricao="Acompanhe as encomendas que chegaram para você."
        columns={columns}
        rows={encomendas}
        loading={loading}
        emptyMessage="Nenhuma encomenda chegou para você ainda."
        search={{
          enabled: true,
          placeholder: "Buscar por transportadora ou rastreio...",
          fields: ["transportadora", "codigoRastreio", "observacao"],
        }}
        filters={[
          {
            field: "status",
            label: "Status",
            options: [
              { value: "todos", label: "Todos" },
              {
                value: STATUS_ENCOMENDA.AGUARDANDO_RETIRADA,
                label: "Aguardando retirada",
              },
              { value: STATUS_ENCOMENDA.RETIRADA, label: "Retirada" },
            ],
          },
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
