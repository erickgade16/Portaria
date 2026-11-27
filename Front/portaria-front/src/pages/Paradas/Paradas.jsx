import { useEffect, useMemo, useState } from "react";

import { Box, IconButton, Paper, Tooltip, Typography } from "@mui/material";

import WhatsAppIcon from "@mui/icons-material/WhatsApp";

import PageTable from "../../components/PageTable";
import { filtrosLocalizacao } from "../../utils/filtrosLocalizacao";
import AppSnackbar from "../../components/AppSnackbar";

import { useAuth } from "../../context/AuthContext";
import {
  buscarEncomendas,
  registrarAvisoEncomenda,
} from "../../services/api";
import {
  STATUS_ENCOMENDA,
  formatarApartamento,
  formatarDataHora,
  somenteDigitos,
} from "../../utils/perfis";
import { montarLinkWhatsApp } from "../../utils/whatsapp";
import {
  adicionarRodape,
  preencherMensagem,
  textoHorario,
  useConfiguracao,
} from "../../utils/configuracao";

const MS_DIA = 24 * 60 * 60 * 1000;

// A API devolve datas em UTC sem o "Z" no final.
function lerData(valor) {
  if (!valor) return null;

  const texto = String(valor);
  const temFuso = /Z$|[+-]\d{2}:?\d{2}$/.test(texto);
  const data = new Date(temFuso ? texto : `${texto}Z`);

  return Number.isNaN(data.getTime()) ? null : data;
}

function diasParada(data) {
  if (!data) return 0;

  return Math.max(0, Math.floor((Date.now() - data.getTime()) / MS_DIA));
}

function textoEspera(dias) {
  if (dias === 0) return "hoje";
  if (dias === 1) return "há 1 dia";

  return `há ${dias} dias`;
}

function obterFaixa(dias, diasAlerta, diasCritico) {
  if (dias >= diasCritico) return "criticas";
  if (dias >= diasAlerta) return "atrasadas";

  return "recentes";
}

const CORES_FAIXA = {
  criticas: { fundo: "#FEE2E2", texto: "#991B1B" },
  atrasadas: { fundo: "#FFEDD5", texto: "#9A3412" },
  recentes: { fundo: "#FEF3C7", texto: "#92400E" },
};

// O texto vem das configurações do condomínio.
function montarMensagem(encomenda, config) {
  const nome = (encomenda.nomeMorador ?? "").split(" ")[0];

  const texto = preencherMensagem(config.mensagemLembrete, {
    nome: nome || "morador",
    origem: encomenda.transportadora ? ` (${encomenda.transportadora})` : "",
    tempo: textoEspera(encomenda.dias),
    condominio:
      encomenda.nomeCondominio || config.nomeCondominio || "condomínio",
    horario: textoHorario(config),
  });

  return adicionarRodape(texto, config.mensagemRodape);
}

function Indicador({ titulo, valor, cor, detalhe }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 180,
        p: 2.5,
        border: "1px solid #E2E8F0",
        borderRadius: 3,
      }}
    >
      <Typography sx={{ color: "#64748B", fontSize: 13 }}>
        {titulo}
      </Typography>

      <Typography sx={{ fontSize: 28, fontWeight: 700, color: cor }}>
        {valor}
      </Typography>

      {detalhe && (
        <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>
          {detalhe}
        </Typography>
      )}
    </Paper>
  );
}

export default function Paradas() {
  const { isSuperAdmin } = useAuth();
  const config = useConfiguracao();

  const DIAS_ALERTA = config.diasParada;
  const DIAS_CRITICO = config.diasCritica;

  const [encomendas, setEncomendas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [avisandoId, setAvisandoId] = useState(null);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  function mostrarMensagem(message, severity = "success") {
    setSnackbar({ open: true, message, severity });
  }

  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);

        const data = await buscarEncomendas({
          status: STATUS_ENCOMENDA.AGUARDANDO_RETIRADA,
        });

        setEncomendas(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        mostrarMensagem(
          error?.message || "Erro ao carregar as encomendas.",
          "error"
        );
      } finally {
        setLoading(false);
      }
    }

    carregar();
  }, []);

  // Só as aguardando retirada, da mais antiga para a mais recente.
  const rows = useMemo(
    () =>
      encomendas
        .filter((e) => e.status === STATUS_ENCOMENDA.AGUARDANDO_RETIRADA)
        .map((e) => {
          const dias = diasParada(lerData(e.dataRecebimento));

          return {
            ...e,
            dias,
            faixa: obterFaixa(dias, DIAS_ALERTA, DIAS_CRITICO),
            apartamento: formatarApartamento(e.bloco, e.numeroApartamento, e.tipoUnidade),
          };
        })
        .sort((a, b) => b.dias - a.dias),
    [encomendas, DIAS_ALERTA, DIAS_CRITICO]
  );

  const paradas = rows.filter((e) => e.dias >= DIAS_ALERTA).length;
  const maisAntiga = rows[0]?.dias ?? 0;

  async function avisar(encomenda) {
    const telefone = somenteDigitos(encomenda.whatsAppMorador);

    if (!telefone) return;

    // Abre o WhatsApp com a mensagem pronta; o porteiro só envia.
    window.open(
      montarLinkWhatsApp(telefone, montarMensagem(encomenda, config)),
      "_blank",
      "noopener,noreferrer"
    );

    try {
      setAvisandoId(encomenda.id);

      await registrarAvisoEncomenda(encomenda.id);

      mostrarMensagem(
        `Aviso enviado a ${encomenda.nomeMorador || "o morador"} e registrado no histórico.`
      );
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message ||
          "O WhatsApp abriu, mas não foi possível registrar o aviso.",
        "error"
      );
    } finally {
      setAvisandoId(null);
    }
  }

  const columns = [
    {
      field: "dias",
      label: "Parada há",
      render: (row) => {
        const cor = CORES_FAIXA[row.faixa];

        return (
          <Typography
            component="span"
            sx={{
              display: "inline-block",
              fontSize: 13,
              fontWeight: 600,
              px: 1.25,
              py: 0.5,
              borderRadius: 2,
              backgroundColor: cor.fundo,
              color: cor.texto,
            }}
          >
            {textoEspera(row.dias)}
          </Typography>
        );
      },
    },
    {
      field: "dataRecebimento",
      label: "Recebida em",
      render: (row) => formatarDataHora(row.dataRecebimento),
    },
    { field: "apartamento", label: "Unidade" },
    { field: "nomeMorador", label: "Morador" },
    {
      field: "transportadora",
      label: "Transportadora",
      render: (row) => row.transportadora || "—",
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
      field: "acoes",
      label: "Ações",
      render: (row) => {
        const semWhatsApp = !somenteDigitos(row.whatsAppMorador);

        return (
          <Tooltip
            title={
              semWhatsApp
                ? "Morador sem WhatsApp cadastrado"
                : "Avisar no WhatsApp"
            }
          >
            <span>
              <IconButton
                size="small"
                disabled={semWhatsApp || avisandoId === row.id}
                onClick={() => avisar(row)}
                sx={{
                  color: "#16A34A",
                  "&:hover": {
                    backgroundColor: "#DCFCE7",
                    color: "#15803D",
                  },
                }}
              >
                <WhatsAppIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        );
      },
    },
  ];

  return (
    <Box>
      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Indicador
          titulo="Aguardando retirada"
          valor={rows.length}
          cor="#B45309"
        />
        <Indicador
          titulo={`Paradas há ${DIAS_ALERTA}+ dias`}
          valor={paradas}
          cor={paradas > 0 ? "#DC2626" : "#16A34A"}
        />
        <Indicador
          titulo="A mais antiga"
          valor={rows.length > 0 ? textoEspera(maisAntiga) : "—"}
          cor="#0F172A"
        />
      </Box>

      <PageTable
        titulo="Encomendas paradas"
        descricao="Encomendas aguardando retirada, das mais antigas para as mais recentes. Avise o morador pelo WhatsApp."
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage="Nenhuma encomenda aguardando retirada."
        search={{
          enabled: true,
          placeholder: "Buscar por morador, apartamento ou transportadora...",
          fields: ["nomeMorador", "apartamento", "transportadora"],
        }}
        filters={[
          ...filtrosLocalizacao(rows, { superAdmin: isSuperAdmin }),
          {
            field: "faixa",
            label: "Tempo parada",
            options: [
              { value: "todos", label: "Todas" },
              { value: "recentes", label: `Menos de ${DIAS_ALERTA} dias` },
              {
                value: "atrasadas",
                label: `${DIAS_ALERTA} a ${DIAS_CRITICO - 1} dias`,
              },
              { value: "criticas", label: `${DIAS_CRITICO}+ dias` },
            ],
          },
        ]}
        sortOptions={[
          { field: "dias", label: "Dias parada" },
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
