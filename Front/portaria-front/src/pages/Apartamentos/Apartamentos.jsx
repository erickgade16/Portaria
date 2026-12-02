import { useEffect, useState } from "react";

import {
  Box,
  Button,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import EditIcon from "@mui/icons-material/Edit";
import GroupsIcon from "@mui/icons-material/Groups";

import PageTable from "../../components/PageTable";
import FormDialog from "../../components/FormDialog";
import StatusSwitch from "../../components/StatusSwitch";
import StatusChip from "../../components/StatusChip";
import ConfirmDialog from "../../components/ConfirmDialog";
import AppSnackbar from "../../components/AppSnackbar";
import MoradoresApartamentoDialog from "../../components/MoradoresApartamentoDialog";

import { useAuth } from "../../context/AuthContext";
import { filtrosDetalheUnidade } from "../../utils/filtrosLocalizacao";
import CamposUnidade from "../../components/CamposUnidade";
import {
  TIPOS_UNIDADE,
  formatarUnidade,
  nomeTipoUnidade,
  obterTipoUnidade,
  tipoUnidadeMaisComum,
  tipoUnidadePadraoDoCondominio,
} from "../../utils/unidades";
import {
  alterarStatusApartamento,
  buscarApartamentos,
  buscarCondominios,
  criarApartamento,
  editarApartamento,
} from "../../services/api";

const formularioInicial = {
  condominioId: "",
  bloco: "",
  numero: "",
  tipo: 1,
  andar: "",
  lote: "",
  ocupante: "",
  nomeLoja: "",
};

export default function Apartamentos() {
  const { isSuperAdmin, isPorteiro } = useAuth();

  // Porteiro só consulta.
  const podeEditar = !isPorteiro;

  const [apartamentos, setApartamentos] = useState([]);
  const [condominios, setCondominios] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [selecionado, setSelecionado] = useState(null);
  const [moradoresAberto, setMoradoresAberto] = useState(false);
  const [apartamentoMoradores, setApartamentoMoradores] = useState(null);

  const [form, setForm] = useState(formularioInicial);
  const [erro, setErro] = useState("");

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

      const data = await buscarApartamentos();

      setApartamentos(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Erro ao carregar unidades.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  async function carregarCondominios() {
    if (!isSuperAdmin) return;

    try {
      const data = await buscarCondominios();
      setCondominios(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    carregar();
    carregarCondominios();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function abrirNovo() {
    setModoEdicao(false);
    setSelecionado(null);
    setErro("");
    setForm({ ...formularioInicial, tipo: tipoUnidadeMaisComum(apartamentos) });
    setDialogOpen(true);
  }

  function abrirEdicao(apartamento) {
    setModoEdicao(true);
    setSelecionado(apartamento);
    setErro("");
    setForm({
      condominioId: apartamento.condominioId ?? "",
      bloco: apartamento.bloco || "",
      numero: apartamento.numero || "",
      tipo: apartamento.tipo ?? 1,
      andar: apartamento.andar || "",
      lote: apartamento.lote || "",
      ocupante: apartamento.ocupante || "",
      nomeLoja: apartamento.nomeLoja || "",
    });
    setDialogOpen(true);
  }

  function abrirMoradores(apartamento) {
    setApartamentoMoradores(apartamento);
    setMoradoresAberto(true);
  }

  function alterarCampo(campo, valor) {
    setForm((anterior) => ({ ...anterior, [campo]: valor }));
  }

  async function salvar() {
    setErro("");

    if (isSuperAdmin && !form.condominioId) {
      setErro("Selecione o condomínio.");
      return;
    }

    if (!form.numero.trim()) {
      setErro("Informe o número da unidade.");
      return;
    }

    try {
      setSaving(true);

      const dados = {
        ...form,
        condominioId: isSuperAdmin ? form.condominioId : null,
      };

      const rotulo = formatarUnidade(
        form.bloco?.trim(),
        form.numero.trim(),
        form.tipo
      );

      if (modoEdicao) {
        await editarApartamento(selecionado.id, dados);
        mostrarMensagem(`${nomeTipoUnidade(form.tipo)} ${rotulo} atualizada.`);
      } else {
        await criarApartamento(dados);
        mostrarMensagem(`${nomeTipoUnidade(form.tipo)} ${rotulo} cadastrada.`);
      }

      setDialogOpen(false);
      await carregar();
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  function solicitarAlteracaoStatus(apartamento) {
    setSelecionado(apartamento);
    setConfirmOpen(true);
  }

  async function alterarStatus() {
    if (!selecionado) return;

    try {
      setStatusLoading(true);

      await alterarStatusApartamento(selecionado.id);

      setConfirmOpen(false);
      mostrarMensagem(
        selecionado.ativo
          ? `${formatarUnidade(selecionado.bloco, selecionado.numero, selecionado.tipo)} desativada.`
          : `${formatarUnidade(selecionado.bloco, selecionado.numero, selecionado.tipo)} ativada.`
      );

      await carregar();
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Erro ao alterar status.",
        "error"
      );
    } finally {
      setStatusLoading(false);
    }
  }

  const columns = [
    {
      field: "tipo",
      label: "Tipo",
      render: (row) => nomeTipoUnidade(row.tipo),
    },
    {
      field: "bloco",
      label: "Bloco / quadra",
      render: (row) => row.bloco || "—",
    },
    { field: "numero", label: "Número" },
    {
      field: "quantidadeMoradores",
      label: "Moradores",
      render: (row) => (
        <Tooltip title="Ver moradores">
          <Button
            size="small"
            startIcon={<GroupsIcon fontSize="small" />}
            onClick={() => abrirMoradores(row)}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            {row.quantidadeMoradores ?? 0}
          </Button>
        </Tooltip>
      ),
    },
    ...(isSuperAdmin
      ? [
          {
            field: "nomeCondominio",
            label: "Condomínio",
            render: (row) => row.nomeCondominio || "—",
          },
        ]
      : []),
    {
      field: "ativo",
      label: "Status",
      render: (row) =>
        podeEditar ? (
          <StatusSwitch
            checked={Boolean(row.ativo)}
            onChange={() => solicitarAlteracaoStatus(row)}
            labelAtivo="Ativo"
            labelInativo="Inativo"
          />
        ) : (
          <StatusChip
            ativo={row.ativo}
            labelAtivo="Ativo"
            labelInativo="Inativo"
          />
        ),
    },
    ...(podeEditar
      ? [
          {
            field: "acoes",
            label: "Ações",
            render: (row) => (
              <Tooltip title="Editar">
                <IconButton
                  size="small"
                  onClick={() => abrirEdicao(row)}
                  sx={{
                    color: "#2563EB",
                    "&:hover": {
                      backgroundColor: "var(--c-soft)",
                      color: "#1D4ED8",
                    },
                  }}
                >
                  <EditIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            ),
          },
        ]
      : []),
  ];

  const blocos = [
    ...new Set(apartamentos.map((a) => a.bloco).filter(Boolean)),
  ].sort();

  return (
    <Box>
      <PageTable
        titulo="Unidades"
        descricao={
          podeEditar
            ? "Cadastre as unidades (apartamentos, casas, salas, lojas)."
            : "Consulte as unidades do condomínio."
        }
        textoBotao={podeEditar ? "Nova unidade" : undefined}
        onClick={abrirNovo}
        columns={columns}
        rows={apartamentos}
        loading={loading}
        emptyMessage="Nenhuma unidade cadastrada."
        search={{
          enabled: true,
          placeholder: "Buscar por bloco ou número...",
          fields: ["bloco", "numero", "nomeCondominio"],
        }}
        filters={[
          ...(blocos.length > 0
            ? [
                {
                  field: "bloco",
                  label: "Bloco",
                  options: [
                    { value: "todos", label: "Todos" },
                    ...blocos.map((b) => ({ value: b, label: b })),
                  ],
                },
              ]
            : []),
          {
            field: "tipo",
            label: "Tipo",
            options: [
              { value: "todos", label: "Todos" },
              ...TIPOS_UNIDADE.map((x) => ({ value: x.valor, label: x.nome })),
            ],
          },
          ...filtrosDetalheUnidade({ numero: "numero", tipo: "tipo" }),
          {
            field: "ativo",
            label: "Status",
            options: [
              { value: "todos", label: "Todos" },
              { value: true, label: "Ativos" },
              { value: false, label: "Inativos" },
            ],
          },
          ...(isSuperAdmin
            ? [
                {
                  field: "condominioId",
                  label: "Condomínio",
                  options: [
                    { value: "todos", label: "Todos" },
                    ...condominios.map((c) => ({
                      value: c.id,
                      label: c.nome,
                    })),
                  ],
                },
              ]
            : []),
        ]}
        sortOptions={[
          { field: "bloco", label: "Bloco" },
          { field: "numero", label: "Número" },
          { field: "quantidadeMoradores", label: "Moradores" },
        ]}
      />

      <FormDialog
        open={dialogOpen}
        title={modoEdicao ? "Editar unidade" : "Nova unidade"}
        onClose={() => !saving && setDialogOpen(false)}
        onSubmit={salvar}
        loading={saving}
        submitText={modoEdicao ? "Salvar alterações" : "Cadastrar"}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}>
          {isSuperAdmin && (
            <FormControl fullWidth required>
              <InputLabel>Condomínio</InputLabel>

              <Select
                value={form.condominioId}
                label="Condomínio"
                onChange={(e) => {
                  const id = e.target.value;
                  const condominio = condominios.find((c) => c.id === id);

                  setForm((anterior) => ({
                    ...anterior,
                    condominioId: id,
                    tipo: tipoUnidadePadraoDoCondominio(condominio?.tipo),
                  }));
                }}
              >
                {condominios.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.nome}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <FormControl fullWidth required>
            <InputLabel>Tipo de unidade</InputLabel>

            <Select
              value={form.tipo}
              label="Tipo de unidade"
              onChange={(e) => alterarCampo("tipo", e.target.value)}
            >
              {TIPOS_UNIDADE.map((x) => (
                <MenuItem key={x.valor} value={x.valor}>
                  {x.nome}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label={obterTipoUnidade(form.tipo).campoBloco}
            fullWidth
            helperText="Opcional. Deixe em branco se não houver."
            value={form.bloco}
            onChange={(e) => alterarCampo("bloco", e.target.value)}
          />

          <TextField
            label="Número"
            placeholder={obterTipoUnidade(form.tipo).exemploNumero}
            fullWidth
            required
            value={form.numero}
            onChange={(e) => alterarCampo("numero", e.target.value)}
          />

          <CamposUnidade
            tipo={form.tipo}
            form={form}
            alterarCampo={alterarCampo}
          />

          {erro && (
            <Typography sx={{ color: "#DC2626", fontSize: 14 }}>
              {erro}
            </Typography>
          )}
        </Box>
      </FormDialog>

      <MoradoresApartamentoDialog
        open={moradoresAberto}
        apartamento={apartamentoMoradores}
        podeEditar
        onClose={() => setMoradoresAberto(false)}
        onAlterado={carregar}
      />

      <ConfirmDialog
        open={confirmOpen}
        title={
          selecionado?.ativo
            ? "Desativar unidade?"
            : "Ativar unidade?"
        }
        message={
          selecionado?.ativo
            ? "Não será possível registrar novas encomendas nem cadastrar moradores nesta unidade."
            : "A unidade voltará a receber encomendas e moradores."
        }
        onClose={() => setConfirmOpen(false)}
        onConfirm={alterarStatus}
        loading={statusLoading}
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
