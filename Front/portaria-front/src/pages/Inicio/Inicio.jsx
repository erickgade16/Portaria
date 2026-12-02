import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Typography,
} from "@mui/material";

import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";

import { useAuth } from "../../context/AuthContext";
import { buscarEncomendas } from "../../services/api";
import {
  STATUS_ENCOMENDA,
  formatarApartamento,
  formatarDataHora,
} from "../../utils/perfis";

const DIAS_ALERTA = 3;
const LIMITE_LISTA = 8;
const MS_DIA = 24 * 60 * 60 * 1000;

// A API devolve datas em UTC sem o "Z" no final.
function lerData(valor) {
  if (!valor) return null;

  const texto = String(valor);
  const temFuso = /Z$|[+-]\d{2}:?\d{2}$/.test(texto);
  const data = new Date(temFuso ? texto : `${texto}Z`);

  return Number.isNaN(data.getTime()) ? null : data;
}

function mesmoDia(data) {
  return data && data.toDateString() === new Date().toDateString();
}

function diasEspera(data) {
  if (!data) return 0;

  return Math.max(0, Math.floor((Date.now() - data.getTime()) / MS_DIA));
}

function textoEspera(dias) {
  if (dias === 0) return "hoje";
  if (dias === 1) return "há 1 dia";

  return `há ${dias} dias`;
}

function saudacao() {
  const hora = new Date().getHours();

  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";

  return "Boa noite";
}

function Indicador({ titulo, valor, cor, detalhe }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 200,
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
        <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>
          {detalhe}
        </Typography>
      )}
    </Paper>
  );
}

export default function Inicio({ onNavegar }) {
  const { usuario, isSuperAdmin } = useAuth();

  const [encomendas, setEncomendas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregar() {
      try {
        const data = await buscarEncomendas();
        setEncomendas(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        setErro(error?.message || "Erro ao carregar o painel.");
      } finally {
        setLoading(false);
      }
    }

    carregar();
  }, []);

  const resumo = useMemo(() => {
    const aguardando = encomendas
      .filter((e) => e.status === STATUS_ENCOMENDA.AGUARDANDO_RETIRADA)
      .map((e) => ({ ...e, recebidaEm: lerData(e.dataRecebimento) }))
      .sort(
        (a, b) =>
          (a.recebidaEm?.getTime() ?? 0) - (b.recebidaEm?.getTime() ?? 0)
      );

    const retiradasHoje = encomendas.filter(
      (e) =>
        e.status === STATUS_ENCOMENDA.RETIRADA &&
        mesmoDia(lerData(e.dataRetirada))
    ).length;

    const recebidasHoje = encomendas.filter((e) =>
      mesmoDia(lerData(e.dataRecebimento))
    ).length;

    const paradas = aguardando.filter(
      (e) => diasEspera(e.recebidaEm) >= DIAS_ALERTA
    ).length;

    return {
      aguardando,
      retiradasHoje,
      recebidasHoje,
      paradas,
      maisAntiga: aguardando[0] ? diasEspera(aguardando[0].recebidaEm) : 0,
    };
  }, [encomendas]);

  const primeiroNome = usuario?.nome?.split(" ")[0] ?? "";

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 2,
          flexWrap: "wrap",
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            {saudacao()}
            {primeiroNome ? `, ${primeiroNome}` : ""}
          </Typography>

          <Typography sx={{ color: "var(--c-muted)" }}>
            {usuario?.nomeCondominio
              ? `Resumo da portaria — ${usuario.nomeCondominio}`
              : "Resumo geral das portarias"}
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Inventory2RoundedIcon />}
          onClick={() => onNavegar?.("encomendas")}
          sx={{ textTransform: "none", fontWeight: 600 }}
        >
          Registrar encomenda
        </Button>
      </Box>

      {erro && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {erro}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
            <Indicador
              titulo="Aguardando retirada"
              valor={resumo.aguardando.length}
              cor="#B45309"
            />
            <Indicador
              titulo={`Paradas há ${DIAS_ALERTA}+ dias`}
              valor={resumo.paradas}
              cor={resumo.paradas > 0 ? "#DC2626" : "#16A34A"}
              detalhe={
                resumo.aguardando.length > 0
                  ? `A mais antiga: ${textoEspera(resumo.maisAntiga)}`
                  : undefined
              }
            />
            <Indicador
              titulo="Recebidas hoje"
              valor={resumo.recebidasHoje}
              cor="var(--c-text)"
            />
            <Indicador
              titulo="Retiradas hoje"
              valor={resumo.retiradasHoje}
              cor="#16A34A"
            />
          </Box>

          <Paper
            elevation={0}
            sx={{ border: "1px solid var(--c-border)", borderRadius: 3 }}
          >
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                p: 2.5,
                pb: 1.5,
              }}
            >
              <Box>
                <Typography sx={{ fontWeight: 700 }}>
                  Aguardando há mais tempo
                </Typography>
                <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
                  As encomendas que estão há mais tempo na portaria.
                </Typography>
              </Box>

              <Button
                onClick={() => onNavegar?.("encomendas")}
                sx={{ textTransform: "none" }}
              >
                Ver todas
              </Button>
            </Box>

            {resumo.aguardando.length === 0 ? (
              <Typography sx={{ color: "var(--c-muted)", p: 2.5, pt: 1 }}>
                Nenhuma encomenda aguardando retirada.
              </Typography>
            ) : (
              resumo.aguardando.slice(0, LIMITE_LISTA).map((e) => {
                const dias = diasEspera(e.recebidaEm);
                const atrasada = dias >= DIAS_ALERTA;

                return (
                  <Box
                    key={e.id}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 2,
                      px: 2.5,
                      py: 1.5,
                      borderTop: "1px solid var(--c-border)",
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 600 }} noWrap>
                        {formatarApartamento(e.bloco, e.numeroApartamento, e.tipoUnidade)} —{" "}
                        {e.nomeMorador || "Sem morador"}
                      </Typography>

                      <Typography
                        sx={{ color: "var(--c-muted)", fontSize: 13 }}
                        noWrap
                      >
                        {[
                          e.transportadora,
                          isSuperAdmin ? e.nomeCondominio : null,
                          `recebida em ${formatarDataHora(e.dataRecebimento)}`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </Typography>
                    </Box>

                    <Typography
                      sx={{
                        flexShrink: 0,
                        fontSize: 13,
                        fontWeight: 600,
                        px: 1.25,
                        py: 0.5,
                        borderRadius: 2,
                        backgroundColor: atrasada ? "#FEE2E2" : "#FEF3C7",
                        color: atrasada ? "#991B1B" : "#92400E",
                      }}
                    >
                      {textoEspera(dias)}
                    </Typography>
                  </Box>
                );
              })
            )}
          </Paper>
        </>
      )}
    </Box>
  );
}
