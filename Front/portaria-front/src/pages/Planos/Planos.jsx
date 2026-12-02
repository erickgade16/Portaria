import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";

import EditRoundedIcon from "@mui/icons-material/EditRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";

import PageTable from "../../components/PageTable";
import FormDialog from "../../components/FormDialog";
import AppSnackbar from "../../components/AppSnackbar";

import {
  buscarAssinaturas,
  salvarAssinatura,
  buscarPagamentosAssinatura,
  registrarPagamentoAssinatura,
  excluirPagamentoAssinatura,
} from "../../services/api";

const SITUACOES = {
  SemPlano: { texto: "Sem plano", fundo: "#F1F5F9", cor: "var(--c-text2)" },
  Suspenso: { texto: "Suspenso", fundo: "#E2E8F0", cor: "var(--c-text2)" },
  EmDia: { texto: "Em dia", fundo: "#DCFCE7", cor: "#166534" },
  AVencer: { texto: "A vencer", fundo: "#FEF3C7", cor: "#92400E" },
  Atrasado: { texto: "Atrasado", fundo: "#FEE2E2", cor: "#991B1B" },
};

const FORMAS = ["PIX", "Boleto", "Cartão", "Transferência", "Dinheiro", "Outro"];

function dinheiro(valor) {
  return Number(valor ?? 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

// A API manda datas como "2026-11-23T00:00:00": usa só a parte da data.
function soData(valor) {
  return valor ? String(valor).slice(0, 10) : "";
}

function formatarData(valor) {
  const d = soData(valor);

  if (!d) return "—";

  const [ano, mes, dia] = d.split("-");

  return `${dia}/${mes}/${ano}`;
}

function formatarCompetencia(valor) {
  const [ano, mes] = String(valor).split("-");

  return `${mes}/${ano}`;
}

function rotuloCompetencia(valor, anual) {
  if (!anual) return formatarCompetencia(valor);

  const [ano, mes] = String(valor).split("-");

  return `Anual ${mes}/${ano} a ${mes}/${Number(ano) + 1}`;
}

function hojeIso() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");

  return `${agora.getFullYear()}-${mes}-${dia}`;
}

function ChipSituacao({ situacao, diasAtraso }) {
  const s = SITUACOES[situacao] ?? SITUACOES.SemPlano;

  return (
    <Chip
      size="small"
      label={
        situacao === "Atrasado" && diasAtraso > 0
          ? `Atrasado há ${diasAtraso} dia(s)`
          : s.texto
      }
      sx={{ fontWeight: 600, backgroundColor: s.fundo, color: s.cor }}
    />
  );
}

function Indicador({ titulo, valor, cor = "var(--c-text)", detalhe }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 190,
        p: 2.5,
        border: "1px solid var(--c-border)",
        borderRadius: 3,
      }}
    >
      <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>{titulo}</Typography>

      <Typography sx={{ fontSize: 26, fontWeight: 700, color: cor }}>
        {valor}
      </Typography>

      {detalhe && (
        <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>{detalhe}</Typography>
      )}
    </Paper>
  );
}

export default function Planos() {
  const [dados, setDados] = useState({ itens: [], recebidoNoMes: 0 });
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Plano
  const [planoAlvo, setPlanoAlvo] = useState(null);
  const [formPlano, setFormPlano] = useState({});

  // Pagamento
  const [pagamentoAlvo, setPagamentoAlvo] = useState(null);
  const [formPagamento, setFormPagamento] = useState({});

  // Histórico
  const [historicoAlvo, setHistoricoAlvo] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);

  function mostrarMensagem(message, severity = "success") {
    setSnackbar({ open: true, message, severity });
  }

  async function carregar() {
    try {
      setLoading(true);

      const resposta = await buscarAssinaturas();

      setDados({
        itens: resposta?.itens ?? [],
        recebidoNoMes: resposta?.recebidoNoMes ?? 0,
      });
    } catch (error) {
      console.error(error);
      mostrarMensagem(error.message || "Erro ao carregar os planos.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  // Troca o item atualizado na lista sem recarregar tudo.
  function atualizarItem(item) {
    setDados((atual) => ({
      ...atual,
      itens: atual.itens.map((x) =>
        x.condominioId === item.condominioId ? item : x
      ),
    }));
  }

  const resumo = useMemo(() => {
    const comPlano = dados.itens.filter((x) => x.temPlano);
    const ativos = comPlano.filter((x) => !x.suspensa);
    const atrasados = dados.itens.filter((x) => x.situacao === "Atrasado");

    return {
      comPlano: comPlano.length,
      total: dados.itens.length,
      previsto: ativos.reduce((s, x) => s + (x.valorMensalEquivalente ?? 0), 0),
      atrasados: atrasados.length,
      valorAtrasado: atrasados.reduce((s, x) => s + x.valorEmAtraso, 0),
      semPlano: dados.itens.filter((x) => !x.temPlano).length,
    };
  }, [dados.itens]);

  const rows = useMemo(
    () =>
      dados.itens.map((x) => ({
        ...x,
        id: x.condominioId,
        planoTexto: x.temPlano ? x.periodicidade : "—",
      })),
    [dados.itens]
  );

  // ----- Plano -----

  function abrirPlano(item) {
    setPlanoAlvo(item);
    setFormPlano({
      periodicidade: item.periodicidade || "Mensal",
      valor: item.temPlano ? String(item.valor).replace(".", ",") : "",
      diaVencimento: String(item.temPlano ? item.diaVencimento : 10),
      dataInicio: item.temPlano ? soData(item.dataInicio) : hojeIso(),
      suspensa: Boolean(item.suspensa),
      observacao: item.observacao ?? "",
    });
  }

  // Ao trocar mensal <-> anual de um contrato que já existe, o início passa
  // a ser a data da próxima cobrança (mensal -> anual) ou hoje.
  function trocarPeriodicidade(nova) {
    setFormPlano((f) => {
      const mudou = planoAlvo?.temPlano && nova !== planoAlvo.periodicidade;

      return {
        ...f,
        periodicidade: nova,
        dataInicio: mudou
          ? nova === "Anual" && planoAlvo.proximoVencimento
            ? soData(planoAlvo.proximoVencimento)
            : hojeIso()
          : planoAlvo?.temPlano
          ? soData(planoAlvo.dataInicio)
          : f.dataInicio,
      };
    });
  }

  async function salvarPlano() {
    try {
      setSalvando(true);

      const item = await salvarAssinatura(planoAlvo.condominioId, {
        ...formPlano,
        valor: String(formPlano.valor).replace(",", "."),
      });

      atualizarItem(item);
      setPlanoAlvo(null);
      const tipo = item.periodicidade === "Anual" ? "anual" : "mensal";
      const nome = item.condominioNome || planoAlvo.condominioNome;
      let texto = `Plano ${tipo} de ${dinheiro(item.valor)} salvo para ${nome}.`;

      if (item.suspensa) {
        texto += " Contrato suspenso: não gera cobrança.";
      } else if (item.proximoVencimento) {
        texto += ` Próximo vencimento: ${formatarData(item.proximoVencimento)}.`;
      }

      mostrarMensagem(texto);
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao salvar o plano.", "error");
    } finally {
      setSalvando(false);
    }
  }

  // ----- Pagamento -----

  function abrirPagamento(item) {
    setPagamentoAlvo(item);
    setFormPagamento({
      competencia: item.competenciasEmAberto?.[0] ?? "",
      valor: String(item.valor),
      dataPagamento: hojeIso(),
      forma: "PIX",
      observacao: "",
    });
  }

  async function salvarPagamento() {
    try {
      setSalvando(true);

      const item = await registrarPagamentoAssinatura(
        pagamentoAlvo.condominioId,
        {
          ...formPagamento,
          valor: String(formPagamento.valor).replace(",", "."),
        }
      );

      atualizarItem(item);
      setPagamentoAlvo(null);
      const nome = item.condominioNome || pagamentoAlvo.condominioNome;
      const periodo = rotuloCompetencia(
        formPagamento.competencia,
        item.periodicidade === "Anual"
      );
      let texto = `Pagamento de ${dinheiro(
        Number(String(formPagamento.valor).replace(",", "."))
      )} (${periodo}) registrado para ${nome}.`;

      if (item.proximoVencimento) {
        texto += ` Próximo vencimento: ${formatarData(item.proximoVencimento)}.`;
      }

      mostrarMensagem(texto);

      // Atualiza o "recebido no mês" dos cards.
      carregar();
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao registrar o pagamento.", "error");
    } finally {
      setSalvando(false);
    }
  }

  // ----- Histórico -----

  async function abrirHistorico(item) {
    setHistoricoAlvo(item);
    setHistorico([]);

    try {
      setCarregandoHistorico(true);

      setHistorico((await buscarPagamentosAssinatura(item.condominioId)) ?? []);
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao buscar o histórico.", "error");
    } finally {
      setCarregandoHistorico(false);
    }
  }

  async function excluirPagamento(pagamento) {
    const ok = window.confirm(
      `Excluir o pagamento de ${formatarCompetencia(pagamento.competencia)}? O mês volta a ficar em aberto.`
    );

    if (!ok) return;

    try {
      await excluirPagamentoAssinatura(pagamento.id);

      setHistorico((atual) => atual.filter((x) => x.id !== pagamento.id));
      mostrarMensagem("Pagamento excluído.");

      carregar();
    } catch (error) {
      mostrarMensagem(error.message || "Erro ao excluir o pagamento.", "error");
    }
  }

  const columns = [
    { field: "condominioNome", label: "Condomínio" },
    { field: "planoTexto", label: "Plano" },
    {
      field: "valor",
      label: "Valor",
      render: (row) =>
        row.temPlano
          ? `${dinheiro(row.valor)} / ${row.periodicidade === "Anual" ? "ano" : "mês"}`
          : "—",
    },
    {
      field: "diaVencimento",
      label: "Vence dia",
      render: (row) =>
        row.temPlano && row.periodicidade !== "Anual" ? row.diaVencimento : "—",
    },
    {
      field: "proximoVencimento",
      label: "Próximo vencimento",
      render: (row) =>
        row.temPlano && !row.suspensa ? formatarData(row.proximoVencimento) : "—",
    },
    {
      field: "ultimoPagamento",
      label: "Último pagamento",
      render: (row) => formatarData(row.ultimoPagamento),
    },
    {
      field: "situacao",
      label: "Situação",
      render: (row) => (
        <ChipSituacao situacao={row.situacao} diasAtraso={row.diasAtraso} />
      ),
    },
    {
      field: "acoes",
      label: "Ações",
      render: (row) => (
        <Box sx={{ display: "flex", gap: 0.5 }}>
          <Tooltip title={row.temPlano ? "Editar plano" : "Definir plano"}>
            <IconButton size="small" onClick={() => abrirPlano(row)}>
              <EditRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Registrar pagamento">
            <span>
              <IconButton
                size="small"
                disabled={!row.temPlano}
                onClick={() => abrirPagamento(row)}
              >
                <PaymentsRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Histórico de pagamentos">
            <span>
              <IconButton
                size="small"
                disabled={!row.temPlano}
                onClick={() => abrirHistorico(row)}
              >
                <HistoryRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Indicador
          titulo="Receita mensal prevista"
          valor={dinheiro(resumo.previsto)}
          detalhe={`${resumo.comPlano} de ${resumo.total} condomínio(s) com plano`}
        />
        <Indicador
          titulo="Recebido neste mês"
          valor={dinheiro(dados.recebidoNoMes)}
          cor="#16A34A"
        />
        <Indicador
          titulo="Em atraso"
          valor={dinheiro(resumo.valorAtrasado)}
          cor={resumo.atrasados > 0 ? "#DC2626" : "var(--c-text)"}
          detalhe={`${resumo.atrasados} condomínio(s) atrasado(s)`}
        />
      </Box>

      {resumo.semPlano > 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {resumo.semPlano} condomínio(s) ainda sem plano definido. Use o lápis
          na linha para definir o plano e o vencimento.
        </Alert>
      )}

      <PageTable
        titulo="Planos e cobrança"
        descricao="Controle da cobrança de cada condomínio: plano mensal ou anual, vencimento e pagamentos."
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage="Nenhum condomínio cadastrado."
        search={{
          enabled: true,
          placeholder: "Buscar condomínio...",
          fields: ["condominioNome", "planoTexto"],
        }}
        filters={[
          {
            field: "situacao",
            label: "Situação",
            options: [
              { value: "todos", label: "Todas" },
              { value: "Atrasado", label: "Atrasados" },
              { value: "AVencer", label: "A vencer" },
              { value: "EmDia", label: "Em dia" },
              { value: "Suspenso", label: "Suspensos" },
              { value: "SemPlano", label: "Sem plano" },
            ],
          },
        ]}
        sortOptions={[
          { field: "condominioNome", label: "Condomínio" },
          { field: "valor", label: "Valor" },
        ]}
        rowsPerPage={10}
      />

      {/* PLANO */}
      <FormDialog
        open={Boolean(planoAlvo)}
        title={`Plano — ${planoAlvo?.condominioNome ?? ""}`}
        onClose={() => setPlanoAlvo(null)}
        onSubmit={salvarPlano}
        loading={salvando}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <ToggleButtonGroup
            exclusive
            fullWidth
            color="primary"
            value={formPlano.periodicidade ?? "Mensal"}
            onChange={(_, v) => v && trocarPeriodicidade(v)}
          >
            <ToggleButton value="Mensal" sx={{ textTransform: "none" }}>
              Mensal
            </ToggleButton>
            <ToggleButton value="Anual" sx={{ textTransform: "none" }}>
              Anual
            </ToggleButton>
          </ToggleButtonGroup>

          {planoAlvo?.temPlano &&
            formPlano.periodicidade !== planoAlvo.periodicidade && (
              <Alert severity="info">
                {formPlano.periodicidade === "Anual"
                  ? "O plano anual começa na data de início abaixo (por padrão, a próxima cobrança mensal) e é cobrado uma vez a cada 12 meses."
                  : "O plano mensal passa a valer a partir da data de início abaixo."}{" "}
                Os pagamentos já registrados continuam no histórico.
                {planoAlvo.situacao === "Atrasado" &&
                  " Há cobranças em atraso: registre-as antes de trocar, senão deixam de aparecer."}
              </Alert>
            )}

          <Box sx={{ display: "flex", gap: 2 }}>
            <TextField
              fullWidth
              label={
                formPlano.periodicidade === "Anual"
                  ? "Valor por ano (R$)"
                  : "Valor por mês (R$)"
              }
              value={formPlano.valor ?? ""}
              onChange={(e) =>
                setFormPlano((f) => ({ ...f, valor: e.target.value }))
              }
              placeholder="Ex.: 199,90"
            />

            {formPlano.periodicidade !== "Anual" && (
              <TextField
                select
                fullWidth
                label="Vence todo dia"
                value={formPlano.diaVencimento ?? "10"}
                onChange={(e) =>
                  setFormPlano((f) => ({ ...f, diaVencimento: e.target.value }))
                }
              >
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                  <MenuItem key={d} value={String(d)}>
                    {d}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Box>

          <TextField
            fullWidth
            type="date"
            label={
              formPlano.periodicidade === "Anual"
                ? "Início do plano (1º vencimento)"
                : "Início do contrato"
            }
            value={formPlano.dataInicio ?? ""}
            onChange={(e) =>
              setFormPlano((f) => ({ ...f, dataInicio: e.target.value }))
            }
            slotProps={{ inputLabel: { shrink: true } }}
          />

          <TextField
            fullWidth
            multiline
            minRows={2}
            label="Observação (opcional)"
            value={formPlano.observacao ?? ""}
            onChange={(e) =>
              setFormPlano((f) => ({ ...f, observacao: e.target.value }))
            }
            slotProps={{ htmlInput: { maxLength: 300 } }}
          />

          <FormControlLabel
            control={
              <Switch
                checked={Boolean(formPlano.suspensa)}
                onChange={(e) =>
                  setFormPlano((f) => ({ ...f, suspensa: e.target.checked }))
                }
              />
            }
            label="Contrato suspenso (não gera cobrança nem atraso)"
          />
        </Box>
      </FormDialog>

      {/* PAGAMENTO */}
      <FormDialog
        open={Boolean(pagamentoAlvo)}
        title={`Registrar pagamento — ${pagamentoAlvo?.condominioNome ?? ""}`}
        onClose={() => setPagamentoAlvo(null)}
        onSubmit={salvarPagamento}
        loading={salvando}
        submitText="Registrar"
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <TextField
            select
            fullWidth
            label="Mês que está sendo pago"
            value={formPagamento.competencia ?? ""}
            onChange={(e) =>
              setFormPagamento((f) => ({ ...f, competencia: e.target.value }))
            }
          >
            {(pagamentoAlvo?.competenciasEmAberto ?? []).map((c) => (
              <MenuItem key={c} value={c}>
                {rotuloCompetencia(c, pagamentoAlvo?.periodicidade === "Anual")}
              </MenuItem>
            ))}
          </TextField>

          <Box sx={{ display: "flex", gap: 2 }}>
            <TextField
              fullWidth
              label="Valor pago (R$)"
              value={formPagamento.valor ?? ""}
              onChange={(e) =>
                setFormPagamento((f) => ({ ...f, valor: e.target.value }))
              }
            />

            <TextField
              fullWidth
              type="date"
              label="Data do pagamento"
              value={formPagamento.dataPagamento ?? ""}
              onChange={(e) =>
                setFormPagamento((f) => ({
                  ...f,
                  dataPagamento: e.target.value,
                }))
              }
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Box>

          <TextField
            select
            fullWidth
            label="Forma de pagamento"
            value={formPagamento.forma ?? "PIX"}
            onChange={(e) =>
              setFormPagamento((f) => ({ ...f, forma: e.target.value }))
            }
          >
            {FORMAS.map((f) => (
              <MenuItem key={f} value={f}>
                {f}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            label="Observação (opcional)"
            value={formPagamento.observacao ?? ""}
            onChange={(e) =>
              setFormPagamento((f) => ({ ...f, observacao: e.target.value }))
            }
            slotProps={{ htmlInput: { maxLength: 300 } }}
          />
        </Box>
      </FormDialog>

      {/* HISTÓRICO */}
      <Dialog
        open={Boolean(historicoAlvo)}
        onClose={() => setHistoricoAlvo(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Pagamentos — {historicoAlvo?.condominioNome}
        </DialogTitle>

        <DialogContent dividers>
          {carregandoHistorico ? (
            <Typography sx={{ color: "var(--c-muted)" }}>Carregando...</Typography>
          ) : historico.length === 0 ? (
            <Typography sx={{ color: "var(--c-muted)" }}>
              Nenhum pagamento registrado ainda.
            </Typography>
          ) : (
            historico.map((p) => (
              <Box
                key={p.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  py: 1,
                  borderBottom: "1px solid var(--c-border)",
                }}
              >
                <Box>
                  <Typography sx={{ fontWeight: 600 }}>
                    {formatarCompetencia(p.competencia)} — {dinheiro(p.valor)}
                  </Typography>

                  <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
                    Pago em {formatarData(p.dataPagamento)}
                    {p.forma ? ` · ${p.forma}` : ""}
                    {p.observacao ? ` · ${p.observacao}` : ""}
                  </Typography>
                </Box>

                <Tooltip title="Excluir pagamento">
                  <IconButton size="small" onClick={() => excluirPagamento(p)}>
                    <DeleteOutlineRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            ))
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setHistoricoAlvo(null)} sx={{ textTransform: "none" }}>
            Fechar
          </Button>
        </DialogActions>
      </Dialog>

      <AppSnackbar
        open={snackbar.open}
        message={snackbar.message}
        severity={snackbar.severity}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      />
    </Box>
  );
}
