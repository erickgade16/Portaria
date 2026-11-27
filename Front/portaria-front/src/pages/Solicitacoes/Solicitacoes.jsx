import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Chip,
  IconButton,
  TextField,
  Tooltip,
} from "@mui/material";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import PageTable from "../../components/PageTable";
import { filtrosLocalizacao } from "../../utils/filtrosLocalizacao";
import FormDialog from "../../components/FormDialog";
import ConfirmDialog from "../../components/ConfirmDialog";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  buscarSolicitacoesCadastro,
  aprovarSolicitacaoCadastro,
  recusarSolicitacaoCadastro,
} from "../../services/api";
import {
  formatarApartamento,
  formatarDataHora,
  formatarTelefone,
} from "../../utils/perfis";

const STATUS = {
  Pendente: { fundo: "#FEF3C7", cor: "#92400E", texto: "Aguardando" },
  Aprovada: { fundo: "#DCFCE7", cor: "#166534", texto: "Aprovada" },
  Recusada: { fundo: "#FEE2E2", cor: "#991B1B", texto: "Recusada" },
};

export default function Solicitacoes() {
  const { isSuperAdmin } = useAuth();

  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [aprovando, setAprovando] = useState(null);
  const [recusando, setRecusando] = useState(null);
  const [motivo, setMotivo] = useState("");

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  function mostrarMensagem(message, severity = "success") {
    setSnackbar({ open: true, message, severity });
  }

  async function carregar() {
    try {
      setLoading(true);
      setItens((await buscarSolicitacoesCadastro()) ?? []);
    } catch (error) {
      mostrarMensagem(
        error.message || "Não foi possível buscar as solicitações.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const pendentes = itens.filter((x) => x.status === "Pendente").length;

  const rows = useMemo(
    () =>
      itens.map((x) => ({
        ...x,
        apartamento: formatarApartamento(x.bloco, x.numeroApartamento, x.tipoUnidade),
        whatsAppFormatado: formatarTelefone(x.whatsApp),
        dataTexto: formatarDataHora(x.dataSolicitacao),
        statusTexto: STATUS[x.status]?.texto ?? x.status,
      })),
    [itens]
  );

  async function aprovar() {
    try {
      setSalvando(true);
      const nome = aprovando.nome;
      await aprovarSolicitacaoCadastro(aprovando.id);
      setAprovando(null);
      mostrarMensagem(
        `Cadastro de ${nome} aprovado. Ele já pode entrar no app com o e-mail e a senha que escolheu.`
      );
      await carregar();
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao aprovar.", "error");
    } finally {
      setSalvando(false);
    }
  }

  async function recusar() {
    try {
      setSalvando(true);
      const nome = recusando.nome;
      await recusarSolicitacaoCadastro(recusando.id, motivo.trim());
      setRecusando(null);
      setMotivo("");
      mostrarMensagem(`Solicitação de ${nome} recusada.`);
      await carregar();
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao recusar.", "error");
    } finally {
      setSalvando(false);
    }
  }

  const columns = [
    { field: "nome", label: "Nome" },
    { field: "apartamento", label: "Unidade" },
    { field: "whatsAppFormatado", label: "WhatsApp" },
    { field: "email", label: "E-mail" },
    ...(isSuperAdmin
      ? [{ field: "condominioNome", label: "Condomínio" }]
      : []),
    { field: "dataTexto", label: "Pedido em" },
    {
      field: "statusTexto",
      label: "Situação",
      render: (row) => {
        const s = STATUS[row.status] ?? STATUS.Pendente;

        return (
          <Tooltip title={row.motivo ? `Motivo: ${row.motivo}` : ""}>
            <Chip
              size="small"
              label={s.texto}
              sx={{ fontWeight: 600, backgroundColor: s.fundo, color: s.cor }}
            />
          </Tooltip>
        );
      },
    },
    {
      field: "acoes",
      label: "Ações",
      render: (row) => {
        const pendente = row.status === "Pendente";

        return (
          <Box sx={{ display: "flex", gap: 0.5 }}>
            <Tooltip title={pendente ? "Aprovar cadastro" : ""}>
              <span>
                <IconButton
                  size="small"
                  disabled={!pendente}
                  onClick={() => setAprovando(row)}
                >
                  <CheckRoundedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title={pendente ? "Recusar" : ""}>
              <span>
                <IconButton
                  size="small"
                  disabled={!pendente}
                  onClick={() => {
                    setMotivo("");
                    setRecusando(row);
                  }}
                >
                  <CloseRoundedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        );
      },
    },
  ];

  return (
    <Box>
      {pendentes > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {pendentes} solicitação(ões) aguardando a sua aprovação.
        </Alert>
      )}

      <PageTable
        titulo="Solicitações de cadastro"
        descricao="Moradores que pediram cadastro pelo aplicativo. Confirme que a pessoa mora no apartamento antes de aprovar."
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage="Nenhuma solicitação de cadastro."
        search={{
          enabled: true,
          placeholder: "Buscar por nome, e-mail ou apartamento...",
          fields: ["nome", "email", "apartamento"],
        }}
        filters={[
          ...filtrosLocalizacao(rows, { superAdmin: isSuperAdmin, condominio: "condominioNome" }),
          {
            field: "status",
            label: "Situação",
            options: [
              { value: "todos", label: "Todas" },
              { value: "Pendente", label: "Aguardando" },
              { value: "Aprovada", label: "Aprovadas" },
              { value: "Recusada", label: "Recusadas" },
            ],
          },
        ]}
        sortOptions={[
          { field: "dataSolicitacao", label: "Data do pedido" },
          { field: "nome", label: "Nome" },
        ]}
        rowsPerPage={10}
      />

      <ConfirmDialog
        open={Boolean(aprovando)}
        title="Aprovar cadastro"
        message={`Aprovar ${aprovando?.nome ?? ""} (${aprovando?.apartamento ?? ""})? O morador poderá entrar no aplicativo.`}
        onClose={() => setAprovando(null)}
        onConfirm={aprovar}
        loading={salvando}
      />

      <FormDialog
        open={Boolean(recusando)}
        title={`Recusar — ${recusando?.nome ?? ""}`}
        onClose={() => setRecusando(null)}
        onSubmit={recusar}
        loading={salvando}
        submitText="Recusar"
      >
        <TextField
          fullWidth
          multiline
          minRows={2}
          label="Motivo (opcional)"
          helperText="O morador vê este motivo ao tentar entrar."
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 200 } }}
        />
      </FormDialog>

      <AppSnackbar
        open={snackbar.open}
        message={snackbar.message}
        severity={snackbar.severity}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      />
    </Box>
  );
}
