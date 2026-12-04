import { useEffect, useState } from "react";
import {
  Box,
  IconButton,
  TextField,
  Tooltip,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Button,
  Dialog,
  DialogActions,
  Divider,
  Switch,
  Typography,
  DialogTitle,
  DialogContent,
} from "@mui/material";

import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import HourglassBottomRoundedIcon from "@mui/icons-material/HourglassBottomRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";

import {
  TIPOS_CONDOMINIO,
  nomeTipoCondominio,
} from "../../utils/unidades";
import PageTable from "../../components/PageTable";
import FormDialog from "../../components/FormDialog";
import ConfirmDialog from "../../components/ConfirmDialog";
import StatusSwitch from "../../components/StatusSwitch";
import AppSnackbar from "../../components/AppSnackbar";
import { formatarDataHora } from "../../utils/perfis";
import { buscarCep, formatarCep } from "../../utils/cep";

import {
  buscarCondominios,
  criarAvaliacao,
  criarCondominio,
  editarCondominio,
  alterarStatusCondominio,
  buscarModulosCondominio,
  salvarModulosCondominio,
} from "../../services/api";

const TITULO_SECAO = {
  color: "var(--c-muted)",
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: 0.6,
  textTransform: "uppercase",
  mb: 1.5,
};

const ESTADOS = [
  ["AC", "Acre"], ["AL", "Alagoas"], ["AP", "Amapá"], ["AM", "Amazonas"],
  ["BA", "Bahia"], ["CE", "Ceará"], ["DF", "Distrito Federal"],
  ["ES", "Espírito Santo"], ["GO", "Goiás"], ["MA", "Maranhão"],
  ["MT", "Mato Grosso"], ["MS", "Mato Grosso do Sul"], ["MG", "Minas Gerais"],
  ["PA", "Pará"], ["PB", "Paraíba"], ["PR", "Paraná"], ["PE", "Pernambuco"],
  ["PI", "Piauí"], ["RJ", "Rio de Janeiro"], ["RN", "Rio Grande do Norte"],
  ["RS", "Rio Grande do Sul"], ["RO", "Rondônia"], ["RR", "Roraima"],
  ["SC", "Santa Catarina"], ["SP", "São Paulo"], ["SE", "Sergipe"],
  ["TO", "Tocantins"],
];

// 00.000.000/0000-00 enquanto digita.
function mascararCnpj(valor) {
  const d = String(valor).replace(/\D/g, "").slice(0, 14);

  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

const formularioInicial = {
  nome: "",
  cnpj: "",
  endereco: "",
  numero: "",
  cidade: "",
  estado: "",
  tipo: 1,
};

// A API devolve a data em UTC, sem o "Z" no final.
function fimDaAvaliacao(condominio) {
  if (!condominio?.avaliacaoExpiraEm) return null;

  const texto = String(condominio.avaliacaoExpiraEm);
  const temFuso = /Z$|[+-]\d{2}:?\d{2}$/.test(texto);

  return new Date(temFuso ? texto : `${texto}Z`);
}

export default function Condominios() {
  const [condominios, setCondominios] = useState([]);

  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [modalAberto, setModalAberto] = useState(false);
  const [condominioEditando, setCondominioEditando] =
    useState(null);

  const [cep, setCep] = useState("");
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [formulario, setFormulario] =
    useState(formularioInicial);

  const [confirmacaoAberta, setConfirmacaoAberta] =
    useState(false);
  const [condominioStatus, setCondominioStatus] =
    useState(null);

  const [condominioSelecionado, setCondominioSelecionado] =
    useState(null);
  const [modalVisualizacao, setModalVisualizacao] =
    useState(false);

  // Conta de avaliação de 48 horas
  // Módulos (abas) ligados em cada condomínio
  const [modulosCondominio, setModulosCondominio] = useState(null);
  const [modulos, setModulos] = useState([]);
  const [carregandoModulos, setCarregandoModulos] = useState(false);

  const [avaliacaoAberta, setAvaliacaoAberta] = useState(false);
  const [formAvaliacao, setFormAvaliacao] = useState({ nome: "", email: "" });
  const [resultadoAvaliacao, setResultadoAvaliacao] = useState(null);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  async function carregarCondominios() {
    try {
      setLoading(true);

      const dados = await buscarCondominios();

      setCondominios(dados);
    } catch (error) {
      mostrarMensagem(
        error.message ||
          "Não foi possível buscar os condomínios.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarCondominios();
  }, []);

  function mostrarMensagem(
    message,
    severity = "success"
  ) {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  }

  async function abrirModulos(condominio) {
    setModulosCondominio(condominio);
    setModulos([]);
    setCarregandoModulos(true);

    try {
      setModulos(await buscarModulosCondominio(condominio.id));
    } catch (error) {
      console.error(error);
      mostrarMensagem(error.message, "error");
      setModulosCondominio(null);
    } finally {
      setCarregandoModulos(false);
    }
  }

  function alternarModulo(chave) {
    setModulos((atual) =>
      atual.map((m) => (m.chave === chave ? { ...m, ativo: !m.ativo } : m))
    );
  }

  async function salvarModulos() {
    try {
      setSalvando(true);

      await salvarModulosCondominio(
        modulosCondominio.id,
        modulos.filter((m) => !m.ativo).map((m) => m.chave)
      );

      mostrarMensagem("Módulos salvos. Valem no próximo acesso ou ao recarregar.");
      setModulosCondominio(null);
    } catch (error) {
      console.error(error);
      mostrarMensagem(error.message, "error");
    } finally {
      setSalvando(false);
    }
  }

  function abrirAvaliacao() {
    setFormAvaliacao({ nome: "", email: "" });
    setAvaliacaoAberta(true);
  }

  function fecharAvaliacao() {
    if (salvando) return;

    setAvaliacaoAberta(false);
  }

  async function salvarAvaliacao() {
    if (formAvaliacao.nome.trim().length < 3) {
      mostrarMensagem("Informe o nome de quem vai testar.", "error");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formAvaliacao.email.trim())) {
      mostrarMensagem("Informe um e-mail válido.", "error");
      return;
    }

    try {
      setSalvando(true);

      const resultado = await criarAvaliacao({
        nome: formAvaliacao.nome.trim(),
        email: formAvaliacao.email.trim(),
      });

      setAvaliacaoAberta(false);
      setResultadoAvaliacao(resultado);

      await carregarCondominios();
    } catch (error) {
      mostrarMensagem(
        error.message || "Não foi possível criar a conta de avaliação.",
        "error"
      );
    } finally {
      setSalvando(false);
    }
  }

  async function copiarAcesso() {
    const r = resultadoAvaliacao;

    const texto = [
      "Conta de avaliação GadePort (válida por 48 horas)",
      "",
      "Site",
      `E-mail: ${r.email}`,
      `Senha: ${r.senha}`,
      "",
      "Aplicativo do morador",
      `E-mail: ${r.emailMorador}`,
      `Senha: ${r.senha}`,
      "",
      `Válida até ${formatarDataHora(r.expiraEm)}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(texto);
      mostrarMensagem("Acesso copiado.");
    } catch {
      mostrarMensagem("Não foi possível copiar. Selecione e copie o texto.", "error");
    }
  }

  async function aoDigitarCep(valor) {
    const formatado = formatarCep(valor);
    setCep(formatado);

    if (formatado.replace(/\D/g, "").length !== 8) return;

    setBuscandoCep(true);

    try {
      const achado = await buscarCep(formatado);

      if (!achado) {
        mostrarMensagem("CEP não encontrado.", "error");
        return;
      }

      setFormulario((atual) => ({
        ...atual,
        endereco: achado.endereco || atual.endereco,
        cidade: achado.cidade || atual.cidade,
        estado: achado.estado || atual.estado,
      }));
    } catch {
      mostrarMensagem("Não foi possível buscar o CEP.", "error");
    } finally {
      setBuscandoCep(false);
    }
  }

  function abrirNovoCondominio() {
    setCondominioEditando(null);
    setCep("");
    setFormulario(formularioInicial);
    setModalAberto(true);
  }

  function abrirEdicao(condominio) {
    setCondominioEditando(condominio);
    setCep("");

    setFormulario({
      nome: condominio.nome ?? "",
      cnpj: mascararCnpj(condominio.cnpj ?? ""),
      endereco: condominio.endereco ?? "",
      numero: condominio.numero ?? "",
      cidade: condominio.cidade ?? "",
      estado: condominio.estado ?? "",
      tipo: condominio.tipo ?? 1,
    });

    setModalAberto(true);
  }

  function fecharModal() {
    if (salvando) {
      return;
    }

    setModalAberto(false);
    setCondominioEditando(null);
    setCep("");
    setFormulario(formularioInicial);
  }

  function alterarCampo(campo, valor) {
    setFormulario((atual) => ({
      ...atual,
      [campo]: valor,
    }));
  }

  async function salvarCondominio() {
    if (!formulario.nome.trim()) {
      mostrarMensagem(
        "Informe o nome do condomínio.",
        "error"
      );
      return;
    }

    if (!formulario.cnpj.trim()) {
      mostrarMensagem("Informe o CNPJ.", "error");
      return;
    }

    if (!formulario.endereco.trim()) {
      mostrarMensagem(
        "Informe o endereço.",
        "error"
      );
      return;
    }

    if (!formulario.numero.trim()) {
      mostrarMensagem("Informe o número.", "error");
      return;
    }

    if (!formulario.cidade.trim()) {
      mostrarMensagem("Informe a cidade.", "error");
      return;
    }

    if (!formulario.estado.trim()) {
      mostrarMensagem("Informe o estado.", "error");
      return;
    }

    try {
      setSalvando(true);

      if (condominioEditando) {
        await editarCondominio(
          condominioEditando.id,
          formulario
        );

        mostrarMensagem(
          `Condomínio ${formulario.nome.trim()} atualizado.`
        );
      } else {
        await criarCondominio(formulario);

        mostrarMensagem(
          `Condomínio ${formulario.nome.trim()} criado. Defina o plano dele em Planos e cobrança.`
        );
      }

      fecharModal();

      await carregarCondominios();
    } catch (error) {
      mostrarMensagem(
        error.message ||
          "Não foi possível salvar o condomínio.",
        "error"
      );
    } finally {
      setSalvando(false);
    }
  }

  function solicitarAlteracaoStatus(condominio) {
    setCondominioStatus(condominio);
    setConfirmacaoAberta(true);
  }

  function fecharConfirmacao() {
    if (salvando) {
      return;
    }

    setConfirmacaoAberta(false);
    setCondominioStatus(null);
  }

  async function confirmarAlteracaoStatus() {
    if (!condominioStatus) {
      return;
    }

    try {
      setSalvando(true);

      await alterarStatusCondominio(
        condominioStatus.id
      );

      setCondominios((condominiosAtuais) =>
        condominiosAtuais.map((item) =>
          item.id === condominioStatus.id
            ? {
                ...item,
                ativo: !item.ativo,
              }
            : item
        )
      );

      mostrarMensagem(
        `Condomínio ${condominioStatus.nome} ${
          condominioStatus.ativo
            ? "desativado"
            : "ativado"
        }.`,
        "success"
      );

      setConfirmacaoAberta(false);
      setCondominioStatus(null);
    } catch (error) {
      mostrarMensagem(
        error.message ||
          "Não foi possível alterar o status.",
        "error"
      );
    } finally {
      setSalvando(false);
    }
  }

  function visualizarCondominio(condominio) {
    setCondominioSelecionado(condominio);
    setModalVisualizacao(true);
  }

  function fecharModalVisualizacao() {
    setCondominioSelecionado(null);
    setModalVisualizacao(false);
  }

  const columns = [
    {
      field: "nome",
      label: "Condomínio",
      render: (row) => {
        const fim = fimDaAvaliacao(row);

        if (!fim) return row.nome;

        const encerrada = fim <= new Date();

        return (
          <Box>
            <Typography sx={{ fontSize: "inherit" }}>{row.nome}</Typography>

            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 600,
                color: encerrada ? "#DC2626" : "#B45309",
              }}
            >
              {encerrada
                ? "Avaliação encerrada"
                : `Avaliação até ${formatarDataHora(row.avaliacaoExpiraEm)}`}
            </Typography>
          </Box>
        );
      },
    },
    {
      field: "cnpj",
      label: "CNPJ",
    },
    {
      field: "endereco",
      label: "Endereço",
      render: (row) =>
        `${row.endereco}, ${row.numero}`,
    },
    {
      field: "tipo",
      label: "Tipo",
      render: (row) => nomeTipoCondominio(row.tipo),
    },
    {
      field: "cidade",
      label: "Cidade",
    },
    {
      field: "estado",
      label: "UF",
    },
    {
      field: "ativo",
      label: "Status",
      render: (row) => (
        <StatusSwitch
          checked={Boolean(row.ativo)}
          onChange={() =>
            solicitarAlteracaoStatus(row)
          }
          labelAtivo="Ativo"
          labelInativo="Inativo"
        />
      ),
    },
    {
      field: "acoes",
      label: "Ações",
      render: (row) => (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.5,
          }}
        >
          <Tooltip title="Visualizar">
            <IconButton
              size="small"
              onClick={() =>
                visualizarCondominio(row)
              }
              sx={{
                color: "var(--c-muted)",

                "&:hover": {
                  backgroundColor: "var(--c-soft)",
                  color: "#2563EB",
                },
              }}
            >
              <VisibilityRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Módulos">
            <IconButton
              size="small"
              onClick={() => abrirModulos(row)}
              sx={{
                color: "var(--c-muted)",

                "&:hover": {
                  backgroundColor: "var(--c-soft)",
                  color: "#2563EB",
                },
              }}
            >
              <TuneRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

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
              <EditRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <>
      <PageTable
        titulo="Condomínios"
        descricao="Gerencie os condomínios cadastrados no sistema."
        textoBotao="Novo condomínio"
        onClick={abrirNovoCondominio}
        acaoExtra={
          <Button
            variant="outlined"
            startIcon={<HourglassBottomRoundedIcon />}
            onClick={abrirAvaliacao}
            sx={{
              textTransform: "none",
              fontWeight: 600,
              borderRadius: 2,
              px: 2.5,
              py: 1.2,
            }}
          >
            Conta de avaliação (48h)
          </Button>
        }
        columns={columns}
        rows={condominios}
        loading={loading}
        emptyMessage="Nenhum condomínio encontrado."
        search={{
          enabled: true,
          placeholder: "Buscar condomínio...",
          fields: [
            "nome",
            "cnpj",
            "endereco",
            "cidade",
            "estado",
          ],
        }}
        filters={[
          {
            field: "tipo",
            label: "Tipo",
            options: [
              { value: "todos", label: "Todos" },
              ...TIPOS_CONDOMINIO.map((x) => ({
                value: x.valor,
                label: x.nome,
              })),
            ],
          },
          {
            field: "ativo",
            label: "Status",
            options: [
              {
                value: "todos",
                label: "Todos",
              },
              {
                value: true,
                label: "Ativos",
              },
              {
                value: false,
                label: "Inativos",
              },
            ],
          },
        ]}
        sortOptions={[
          {
            field: "nome",
            label: "Nome",
          },
          {
            field: "cidade",
            label: "Cidade",
          },
        ]}
      />

      <FormDialog
        open={modalAberto}
        title={
          condominioEditando
            ? "Editar condomínio"
            : "Novo condomínio"
        }
        onClose={fecharModal}
        onSubmit={salvarCondominio}
        loading={salvando}
        submitText={
          condominioEditando
            ? "Salvar alterações"
            : "Cadastrar"
        }
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <Box>
            <Typography sx={TITULO_SECAO}>Identificação</Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: 2,
              }}
            >
              <TextField
                label="Nome do condomínio"
                value={formulario.nome}
                onChange={(event) =>
                  alterarCampo("nome", event.target.value)
                }
                fullWidth
                required
                autoFocus
              />

              <FormControl fullWidth required>
                <InputLabel id="tipo-condominio-label">
                  Tipo de condomínio
                </InputLabel>

                <Select
                  labelId="tipo-condominio-label"
                  value={formulario.tipo}
                  label="Tipo de condomínio"
                  onChange={(event) =>
                    alterarCampo("tipo", event.target.value)
                  }
                >
                  {TIPOS_CONDOMINIO.map((x) => (
                    <MenuItem key={x.valor} value={x.valor}>
                      {x.nome}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="CNPJ"
                value={formulario.cnpj}
                onChange={(event) =>
                  alterarCampo("cnpj", mascararCnpj(event.target.value))
                }
                placeholder="00.000.000/0000-00"
                fullWidth
                required
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
              />
            </Box>
          </Box>

          <Box>
            <Typography sx={TITULO_SECAO}>Endereço</Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(12, 1fr)",
                },
                gap: 2,
              }}
            >
              <TextField
                label="CEP"
                value={cep}
                onChange={(event) => aoDigitarCep(event.target.value)}
                placeholder="00000-000"
                helperText={buscandoCep ? "Buscando endereço..." : "Preenche o endereço automaticamente"}
                slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 9 } }}
                fullWidth
                sx={{ gridColumn: { sm: "span 4" } }}
              />

              <TextField
                label="Endereço"
                value={formulario.endereco}
                onChange={(event) =>
                  alterarCampo("endereco", event.target.value)
                }
                placeholder="Rua, avenida..."
                fullWidth
                required
                sx={{ gridColumn: { sm: "span 8" } }}
              />

              <TextField
                label="Número"
                value={formulario.numero}
                onChange={(event) =>
                  alterarCampo("numero", event.target.value)
                }
                fullWidth
                required
                sx={{ gridColumn: { sm: "span 4" } }}
              />

              <TextField
                label="Cidade"
                value={formulario.cidade}
                onChange={(event) =>
                  alterarCampo("cidade", event.target.value)
                }
                fullWidth
                required
                sx={{ gridColumn: { sm: "span 8" } }}
              />

              <FormControl
                fullWidth
                required
                sx={{ gridColumn: { sm: "span 4" } }}
              >
                <InputLabel id="estado-label">Estado</InputLabel>

                <Select
                  labelId="estado-label"
                  value={formulario.estado}
                  label="Estado"
                  onChange={(event) =>
                    alterarCampo("estado", event.target.value)
                  }
                  MenuProps={{ slotProps: { paper: { sx: { maxHeight: 320 } } } }}
                >
                  {ESTADOS.map(([sigla, nome]) => (
                    <MenuItem key={sigla} value={sigla}>
                      {nome} - {sigla}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Box>
        </Box>
      </FormDialog>

      <FormDialog
        open={Boolean(modulosCondominio)}
        title={`Módulos — ${modulosCondominio?.nome ?? ""}`}
        onClose={() => !salvando && setModulosCondominio(null)}
        onSubmit={salvarModulos}
        loading={salvando}
        submitText="Salvar"
      >
        <Typography sx={{ color: "var(--c-muted)", fontSize: 14, mb: 2 }}>
          Desligue o que este condomínio não deve ver. A aba some do painel e
          do aplicativo dele; os dados continuam guardados.
        </Typography>

        {carregandoModulos && (
          <Typography sx={{ color: "var(--c-muted)" }}>Carregando...</Typography>
        )}

        {[...new Set(modulos.map((m) => m.grupo))].map((grupo) => (
          <Box key={grupo} sx={{ mb: 2 }}>
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: 0.8,
                textTransform: "uppercase",
                color: "var(--c-muted)",
                mb: 0.5,
              }}
            >
              {grupo}
            </Typography>

            {modulos
              .filter((m) => m.grupo === grupo)
              .map((m) => (
                <Box
                  key={m.chave}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    py: 0.25,
                  }}
                >
                  <Typography>{m.nome}</Typography>

                  <Switch
                    checked={m.ativo}
                    onChange={() => alternarModulo(m.chave)}
                  />
                </Box>
              ))}
          </Box>
        ))}
      </FormDialog>

      <FormDialog
        open={avaliacaoAberta}
        title="Conta de avaliação (48 horas)"
        onClose={fecharAvaliacao}
        onSubmit={salvarAvaliacao}
        loading={salvando}
        submitText="Criar conta"
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Typography sx={{ color: "var(--c-muted)", fontSize: 14 }}>
            Cria um condomínio de demonstração, com apartamentos, moradores e
            encomendas de exemplo. O acesso termina sozinho depois de 48 horas.
          </Typography>

          <TextField
            label="Nome de quem vai testar"
            value={formAvaliacao.nome}
            onChange={(e) =>
              setFormAvaliacao((a) => ({ ...a, nome: e.target.value }))
            }
            fullWidth
            required
            autoFocus
          />

          <TextField
            label="E-mail de acesso"
            type="email"
            value={formAvaliacao.email}
            onChange={(e) =>
              setFormAvaliacao((a) => ({ ...a, email: e.target.value }))
            }
            fullWidth
            required
          />
        </Box>
      </FormDialog>

      <Dialog
        open={Boolean(resultadoAvaliacao)}
        onClose={() => setResultadoAvaliacao(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Conta de avaliação criada</DialogTitle>

        <Divider />

        <DialogContent sx={{ py: 3 }}>
          {resultadoAvaliacao && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Typography sx={{ color: "var(--c-muted)", fontSize: 14 }}>
                Guarde a senha agora: ela não aparece de novo.
              </Typography>

              <Box>
                <Typography sx={TITULO_SECAO}>Site</Typography>
                <Typography><strong>E-mail:</strong> {resultadoAvaliacao.email}</Typography>
                <Typography><strong>Senha:</strong> {resultadoAvaliacao.senha}</Typography>
              </Box>

              <Box>
                <Typography sx={TITULO_SECAO}>Aplicativo do morador</Typography>
                <Typography><strong>E-mail:</strong> {resultadoAvaliacao.emailMorador}</Typography>
                <Typography><strong>Senha:</strong> {resultadoAvaliacao.senha}</Typography>
              </Box>

              <Typography>
                <strong>Válida até:</strong>{" "}
                {formatarDataHora(resultadoAvaliacao.expiraEm)}
              </Typography>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: "1px solid var(--c-border)" }}>
          <Button
            startIcon={<ContentCopyRoundedIcon />}
            onClick={copiarAcesso}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Copiar acesso
          </Button>

          <Button
            variant="contained"
            onClick={() => setResultadoAvaliacao(null)}
            sx={{ textTransform: "none", borderRadius: 2, boxShadow: "none" }}
          >
            Fechar
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={confirmacaoAberta}
        title={
          condominioStatus?.ativo
            ? "Desativar condomínio"
            : "Ativar condomínio"
        }
        message={
          condominioStatus?.ativo
            ? `Deseja realmente desativar o condomínio "${condominioStatus?.nome}"?`
            : `Deseja realmente ativar o condomínio "${condominioStatus?.nome}"?`
        }
        onClose={fecharConfirmacao}
        onConfirm={confirmarAlteracaoStatus}
        loading={salvando}
      />

      <Dialog
        open={modalVisualizacao}
        onClose={fecharModalVisualizacao}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: 3,
          },
        }}
      >
        <DialogTitle
          sx={{
            fontWeight: 700,
            color: "var(--c-text)",
          }}
        >
          Detalhes do condomínio
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ py: 3 }}>
          {condominioSelecionado && (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              <Typography>
                <strong>Nome:</strong>{" "}
                {condominioSelecionado.nome}
              </Typography>

              <Typography>
                <strong>Tipo:</strong>{" "}
                {nomeTipoCondominio(condominioSelecionado.tipo)}
              </Typography>

              <Typography>
                <strong>CNPJ:</strong>{" "}
                {condominioSelecionado.cnpj}
              </Typography>

              <Typography>
                <strong>Endereço:</strong>{" "}
                {condominioSelecionado.endereco},{" "}
                {condominioSelecionado.numero}
              </Typography>

              <Typography>
                <strong>Cidade:</strong>{" "}
                {condominioSelecionado.cidade}
              </Typography>

              <Typography>
                <strong>Estado:</strong>{" "}
                {condominioSelecionado.estado}
              </Typography>

              <Typography>
                <strong>Status:</strong>{" "}
                {condominioSelecionado.ativo
                  ? "Ativo"
                  : "Inativo"}
              </Typography>
            </Box>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            borderTop: "1px solid var(--c-border)",
          }}
        >
          <Button
            onClick={fecharModalVisualizacao}
            variant="outlined"
            sx={{
              textTransform: "none",
              borderRadius: 2,
              color: "#2563EB",
              borderColor: "#2563EB",

              "&:hover": {
                borderColor: "#1D4ED8",
                backgroundColor: "var(--c-soft)",
              },
            }}
          >
            Fechar
          </Button>
        </DialogActions>
      </Dialog>

      <AppSnackbar
        open={snackbar.open}
        message={snackbar.message}
        severity={snackbar.severity}
        onClose={() =>
          setSnackbar((atual) => ({
            ...atual,
            open: false,
          }))
        }
      />
    </>
  );
}