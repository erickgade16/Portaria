import { useEffect, useMemo, useState } from "react";

import {
  Autocomplete,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";

import WhatsAppIcon from "@mui/icons-material/WhatsApp";

import PageTable from "../../components/PageTable";
import { filtrosLocalizacao } from "../../utils/filtrosLocalizacao";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  buscarApartamentos,
  buscarAvisos,
  buscarMoradoresDoApartamento,
  criarAviso,
} from "../../services/api";
import {
  formatarApartamento,
  formatarDataHora,
  formatarTelefone,
  somenteDigitos,
} from "../../utils/perfis";
import { montarLinkWhatsApp } from "../../utils/whatsapp";
import { OPCOES_PERIODO } from "../../utils/periodo";
import { adicionarRodape, useConfiguracao } from "../../utils/configuracao";

// Mesmos valores do enum TipoAviso da API.
const TIPOS = [
  { valor: 1, nome: "Motoboy" },
  { valor: 2, nome: "iFood" },
  { valor: 3, nome: "Visita" },
  { valor: 4, nome: "Outro" },
];

const TIPO_OUTRO = 4;

// "Água  Azul" -> "agua azul": a busca ignora acento e maiúscula.
function normalizar(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function nomeDoTipo(tipo) {
  // Enviado pela tela de Comunicados.
  if (Number(tipo) === 5) return "Comunicado";

  return TIPOS.find((t) => t.valor === Number(tipo))?.nome ?? "—";
}

function montarMensagem({ tipo, nomeMorador, descricao }) {
  const nome = (nomeMorador ?? "").split(" ")[0];
  const saudacao = `Olá${nome ? `, ${nome}` : ""}!`;
  const detalhe = descricao ? ` (${descricao})` : "";

  switch (Number(tipo)) {
    case 1:
      return `${saudacao} Há um motoboy na portaria${detalhe}. Você está esperando uma entrega?`;

    case 2:
      return `${saudacao} Há um entregador do iFood na portaria${detalhe}. Você está esperando um pedido?`;

    case 3:
      return `${saudacao} Há uma visita na portaria para você${detalhe}. Posso liberar a entrada?`;

    default:
      return `${saudacao} Aviso da portaria: ${descricao}`;
  }
}

const formularioInicial = {
  apartamentoId: "",
  moradorId: "",
  tipo: 1,
  descricao: "",
};

export default function Avisos() {
  const { isSuperAdmin } = useAuth();
  const config = useConfiguracao();

  const [apartamentos, setApartamentos] = useState([]);
  const [moradores, setMoradores] = useState([]);
  const [avisos, setAvisos] = useState([]);

  const [form, setForm] = useState(formularioInicial);
  const [loading, setLoading] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [carregandoMoradores, setCarregandoMoradores] = useState(false);
  const [erro, setErro] = useState("");

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  function mostrarMensagem(message, severity = "success") {
    setSnackbar({ open: true, message, severity });
  }

  async function carregarAvisos() {
    try {
      setLoading(true);

      const data = await buscarAvisos();

      setAvisos(
        (Array.isArray(data) ? data : []).map((a) => ({
          ...a,
          apartamento: formatarApartamento(a.bloco, a.numeroApartamento, a.tipoUnidade),
          tipoNome: nomeDoTipo(a.tipo),
        }))
      );
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Erro ao carregar os avisos.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function carregarApartamentos() {
      try {
        const data = await buscarApartamentos();
        setApartamentos(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
      }
    }

    carregarApartamentos();
    carregarAvisos();
  }, []);

  const apartamentosAtivos = useMemo(
    () => apartamentos.filter((a) => a.ativo),
    [apartamentos]
  );

  function alterarCampo(campo, valor) {
    setForm((anterior) => ({ ...anterior, [campo]: valor }));
  }

  async function alterarApartamento(apartamentoId) {
    setForm((anterior) => ({ ...anterior, apartamentoId, moradorId: "" }));
    setMoradores([]);
    setErro("");

    if (!apartamentoId) return;

    try {
      setCarregandoMoradores(true);

      const data = await buscarMoradoresDoApartamento(apartamentoId);
      const lista = Array.isArray(data) ? data : [];

      setMoradores(lista);

      // Só um morador no apartamento: já deixa selecionado.
      if (lista.length === 1) {
        setForm((anterior) => ({ ...anterior, moradorId: lista[0].id }));
      }
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Erro ao carregar moradores.");
    } finally {
      setCarregandoMoradores(false);
    }
  }

  async function enviar() {
    setErro("");

    const morador = moradores.find((m) => m.id === form.moradorId);

    if (!form.apartamentoId || !morador) {
      setErro("Selecione o apartamento e o morador.");
      return;
    }

    const descricao = form.descricao.trim();

    if (Number(form.tipo) === TIPO_OUTRO && !descricao) {
      setErro("Descreva o aviso.");
      return;
    }

    const telefone = somenteDigitos(morador.whatsApp);

    if (!telefone) {
      setErro("Este morador não tem WhatsApp cadastrado.");
      return;
    }

    // Abre o WhatsApp com a mensagem pronta; a portaria só envia.
    // (Antes de qualquer espera, para o navegador não bloquear a aba.)
    window.open(
      montarLinkWhatsApp(
        telefone,
        adicionarRodape(
          montarMensagem({
            tipo: form.tipo,
            nomeMorador: morador.nome,
            descricao,
          }),
          config.mensagemRodape
        )
      ),
      "_blank",
      "noopener,noreferrer"
    );

    try {
      setEnviando(true);

      await criarAviso({ ...form, descricao });

      mostrarMensagem(
        `Aviso enviado a ${morador.nome} e registrado no histórico.`
      );
      setForm((anterior) => ({ ...anterior, descricao: "" }));

      await carregarAvisos();
    } catch (error) {
      console.error(error);
      setErro(
        error?.message ||
          "O WhatsApp abriu, mas não foi possível registrar o aviso."
      );
    } finally {
      setEnviando(false);
    }
  }

  const columns = [
    {
      field: "dataEnvio",
      label: "Enviado em",
      render: (row) => formatarDataHora(row.dataEnvio),
    },
    { field: "apartamento", label: "Unidade" },
    { field: "nomeMorador", label: "Morador" },
    { field: "tipoNome", label: "Tipo" },
    {
      field: "descricao",
      label: "Descrição",
      render: (row) => row.descricao || "—",
    },
    { field: "nomeEnviadoPor", label: "Enviado por" },
  ];

  return (
    <Box>
      <Paper
        elevation={0}
        sx={{
          border: "1px solid #E2E8F0",
          borderRadius: 3,
          p: 3,
          mb: 3,
        }}
      >
        <Typography variant="h5" sx={{ fontWeight: 700, color: "#0F172A" }}>
          Avisar morador
        </Typography>

        <Typography sx={{ color: "#64748B", mb: 2.5 }}>
          Escolha o apartamento e o tipo de aviso. O WhatsApp abre com a
          mensagem pronta para enviar.
        </Typography>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            <Autocomplete
              sx={{ flex: 1, minWidth: 220 }}
              options={apartamentosAtivos}
              value={
                apartamentosAtivos.find((a) => a.id === form.apartamentoId) ??
                null
              }
              onChange={(_, apartamento) =>
                alterarApartamento(apartamento?.id ?? "")
              }
              getOptionLabel={(a) =>
                `${formatarApartamento(a.bloco, a.numero, a.tipo)}${
                  isSuperAdmin && a.nomeCondominio
                    ? ` — ${a.nomeCondominio}`
                    : ""
                }`
              }
              isOptionEqualToValue={(a, valor) => a.id === valor.id}
              // Digitar "B 12", "bloco b" ou o condomínio já filtra a lista.
              filterOptions={(opcoes, { inputValue }) => {
                const palavras = normalizar(inputValue)
                  .split(/\s+/)
                  .filter(Boolean);

                if (palavras.length === 0) return opcoes;

                return opcoes.filter((a) => {
                  const texto = normalizar(
                    `${formatarApartamento(a.bloco, a.numero, a.tipo)} ${a.bloco ?? ""} ${
                      a.numero ?? ""
                    } ${a.nomeCondominio ?? ""}`
                  );

                  return palavras.every((palavra) => texto.includes(palavra));
                });
              }}
              noOptionsText={
                apartamentosAtivos.length === 0
                  ? "Nenhum apartamento cadastrado"
                  : "Nenhum apartamento encontrado"
              }
              clearText="Limpar"
              openText="Abrir"
              closeText="Fechar"
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Apartamento"
                  placeholder="Digite o bloco ou o número..."
                />
              )}
            />

            <FormControl
              sx={{ flex: 1, minWidth: 220 }}
              disabled={!form.apartamentoId || carregandoMoradores}
            >
              <InputLabel>Morador</InputLabel>

              <Select
                value={
                  moradores.some((m) => m.id === form.moradorId)
                    ? form.moradorId
                    : ""
                }
                label="Morador"
                onChange={(e) => alterarCampo("moradorId", e.target.value)}
              >
                {moradores.length === 0 && (
                  <MenuItem value="" disabled>
                    {carregandoMoradores
                      ? "Carregando..."
                      : "Nenhum morador ativo neste apartamento"}
                  </MenuItem>
                )}

                {moradores.map((m) => (
                  <MenuItem key={m.id} value={m.id}>
                    {m.nome}
                    {m.whatsApp ? ` — ${formatarTelefone(m.whatsApp)}` : ""}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <ToggleButtonGroup
            exclusive
            value={Number(form.tipo)}
            onChange={(_, valor) => valor && alterarCampo("tipo", valor)}
            sx={{ flexWrap: "wrap" }}
          >
            {TIPOS.map((tipo) => (
              <ToggleButton
                key={tipo.valor}
                value={tipo.valor}
                sx={{ textTransform: "none", px: 3, fontWeight: 600 }}
              >
                {tipo.nome}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <TextField
            label={
              Number(form.tipo) === TIPO_OUTRO
                ? "Descrição do aviso"
                : "Detalhe (opcional)"
            }
            required={Number(form.tipo) === TIPO_OUTRO}
            fullWidth
            placeholder={
              Number(form.tipo) === TIPO_OUTRO
                ? "Ex.: técnico da internet chegou"
                : "Ex.: nome do visitante, número do pedido..."
            }
            inputProps={{ maxLength: 200 }}
            value={form.descricao}
            onChange={(e) => alterarCampo("descricao", e.target.value)}
          />

          {erro && (
            <Typography sx={{ color: "#DC2626", fontSize: 14 }}>
              {erro}
            </Typography>
          )}

          <Box>
            <Button
              variant="contained"
              startIcon={<WhatsAppIcon />}
              onClick={enviar}
              disabled={enviando}
              sx={{
                textTransform: "none",
                fontWeight: 600,
                borderRadius: 2,
                px: 3,
                py: 1.2,
                boxShadow: "none",
                backgroundColor: "#16A34A",
                "&:hover": {
                  backgroundColor: "#15803D",
                  boxShadow: "none",
                },
              }}
            >
              {enviando ? "Registrando..." : "Avisar no WhatsApp"}
            </Button>
          </Box>
        </Box>
      </Paper>

      <PageTable
        titulo="Avisos enviados"
        descricao="Últimos avisos feitos aos moradores."
        columns={columns}
        rows={avisos}
        loading={loading}
        emptyMessage="Nenhum aviso enviado ainda."
        search={{
          enabled: true,
          placeholder: "Buscar por morador, apartamento ou tipo...",
          fields: ["nomeMorador", "apartamento", "tipoNome", "descricao"],
        }}
        filters={[
          ...filtrosLocalizacao(avisos, { superAdmin: isSuperAdmin, condominio: "nomeCondominio" }),
          {
            field: "tipoNome",
            label: "Tipo",
            options: [
              { value: "todos", label: "Todos" },
              ...TIPOS.map((t) => ({ value: t.nome, label: t.nome })),
            ],
          },
          {
            field: "dataEnvio",
            label: "Enviado",
            options: OPCOES_PERIODO,
          },
        ]}
        sortOptions={[
          { field: "dataEnvio", label: "Data" },
          { field: "nomeMorador", label: "Morador" },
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
