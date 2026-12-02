import { useCallback, useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
  Paper,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";

import AppSnackbar from "../../components/AppSnackbar";
import ConfirmDialog from "../../components/ConfirmDialog";

import {
  alterarStatusCondominio,
  alterarStatusUsuario,
  buscarCondominio,
  buscarCondominios,
  buscarConfiguracaoCondominio,
  buscarResumoCondominio,
  buscarUsuarios,
  editarCondominio,
  salvarConfiguracaoCondominio,
} from "../../services/api";
import {
  PERFIL,
  formatarDataHora,
  formatarTelefone,
  obterNomePerfil,
} from "../../utils/perfis";
import {
  MENSAGEM_LEMBRETE_PADRAO,
  VARIAVEIS_LEMBRETE,
  adicionarRodape,
  preencherMensagem,
} from "../../utils/configuracao";

import { TIPOS_CONDOMINIO } from "../../utils/unidades";
import { buscarCep, formatarCep } from "../../utils/cep";

const ABAS = ["Resumo", "Dados", "Equipe", "Regras", "Mensagens"];

const cartao = {
  p: 3,
  border: "1px solid var(--c-border)",
  borderRadius: 3,
};

function Indicador({ titulo, valor, detalhe, cor = "var(--c-text)" }) {
  return (
    <Paper
      elevation={0}
      sx={{ flex: 1, minWidth: 180, ...cartao, p: 2.5 }}
    >
      <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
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

function Secao({ titulo, descricao, children, acoes }) {
  return (
    <Paper elevation={0} sx={cartao}>
      <Typography sx={{ fontSize: 18, fontWeight: 700, color: "var(--c-text)" }}>
        {titulo}
      </Typography>

      {descricao && (
        <Typography sx={{ color: "var(--c-muted)", fontSize: 14, mb: 3 }}>
          {descricao}
        </Typography>
      )}

      {children}

      {acoes && (
        <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 3 }}>
          {acoes}
        </Box>
      )}
    </Paper>
  );
}

const dadosVazios = {
  nome: "",
  cnpj: "",
  endereco: "",
  numero: "",
  cidade: "",
  estado: "",
  tipo: 1,
};

export default function Configuracoes({ onNavegar }) {
  const [condominios, setCondominios] = useState([]);
  const [condominioId, setCondominioId] = useState("");
  const [aba, setAba] = useState(0);

  const [carregandoLista, setCarregandoLista] = useState(true);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const [dados, setDados] = useState(dadosVazios);
  const [ativo, setAtivo] = useState(true);
  const [resumo, setResumo] = useState(null);
  const [equipe, setEquipe] = useState([]);
  const [regras, setRegras] = useState(null);
  const [mensagens, setMensagens] = useState(null);
  const [personalizada, setPersonalizada] = useState(false);

  const [confirmarStatus, setConfirmarStatus] = useState(false);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const [cep, setCep] = useState("");
  const [buscandoCep, setBuscandoCep] = useState(false);

  function mostrarMensagem(message, severity = "success") {
    setSnackbar({ open: true, message, severity });
  }

  // Lista de condomínios para o seletor do topo.
  useEffect(() => {
    async function carregarLista() {
      try {
        const lista = await buscarCondominios();
        const itens = Array.isArray(lista) ? lista : [];

        setCondominios(itens);

        const primeiro = itens.find((c) => c.ativo) ?? itens[0];
        if (primeiro) setCondominioId(primeiro.id);
      } catch (error) {
        console.error(error);
        setErro(error?.message || "Erro ao carregar os condomínios.");
      } finally {
        setCarregandoLista(false);
      }
    }

    carregarLista();
  }, []);

  const carregarCondominio = useCallback(async (id) => {
    if (!id) return;

    try {
      setCarregando(true);
      setErro("");

      const [condominio, configuracao, resumoApi, usuarios] =
        await Promise.all([
          buscarCondominio(id),
          buscarConfiguracaoCondominio(id),
          buscarResumoCondominio(id),
          buscarUsuarios({ condominioId: id }),
        ]);

      setCep("");
      setDados({
        nome: condominio.nome ?? "",
        cnpj: condominio.cnpj ?? "",
        endereco: condominio.endereco ?? "",
        numero: condominio.numero ?? "",
        cidade: condominio.cidade ?? "",
        estado: condominio.estado ?? "",
        tipo: condominio.tipo ?? 1,
      });
      setAtivo(Boolean(condominio.ativo));

      setResumo(resumoApi);

      setEquipe(
        (Array.isArray(usuarios) ? usuarios : []).filter(
          (u) =>
            Number(u.perfil) === PERFIL.ADMINISTRADOR ||
            Number(u.perfil) === PERFIL.PORTEIRO
        )
      );

      setRegras({
        diasParada: configuracao.diasParada,
        diasCritica: configuracao.diasCritica,
        horarioAbertura: configuracao.horarioAbertura,
        horarioFechamento: configuracao.horarioFechamento,
      });

      setMensagens({
        mensagemLembrete: configuracao.mensagemLembrete ?? "",
        mensagemRodape: configuracao.mensagemRodape ?? "",
      });

      setPersonalizada(Boolean(configuracao.personalizada));
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Erro ao carregar o condomínio.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarCondominio(condominioId);
  }, [condominioId, carregarCondominio]);

  // As regras e as mensagens são salvas juntas (um registro só na API).
  async function salvarConfiguracao(sucesso) {
    if (Number(regras.diasParada) < 1 || Number(regras.diasParada) > 60) {
      mostrarMensagem("Os dias de encomenda parada vão de 1 a 60.", "error");
      return;
    }

    if (
      Number(regras.diasCritica) <= Number(regras.diasParada) ||
      Number(regras.diasCritica) > 90
    ) {
      mostrarMensagem(
        "Os dias de encomenda crítica devem ser maiores que os de parada (até 90).",
        "error"
      );
      return;
    }

    if (
      !regras.horarioAbertura ||
      !regras.horarioFechamento ||
      regras.horarioAbertura >= regras.horarioFechamento
    ) {
      mostrarMensagem(
        "O horário de abertura deve ser antes do fechamento.",
        "error"
      );
      return;
    }

    try {
      setSalvando(true);

      const salva = await salvarConfiguracaoCondominio(condominioId, {
        ...regras,
        ...mensagens,
      });

      setMensagens({
        mensagemLembrete: salva.mensagemLembrete ?? "",
        mensagemRodape: salva.mensagemRodape ?? "",
      });
      setPersonalizada(true);

      // O resumo depende dos dias de "parada".
      setResumo(await buscarResumoCondominio(condominioId));

      mostrarMensagem(sucesso);
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Não foi possível salvar as configurações.",
        "error"
      );
    } finally {
      setSalvando(false);
    }
  }

  async function salvarDados() {
    const obrigatorios = [
      ["nome", "Informe o nome do condomínio."],
      ["cnpj", "Informe o CNPJ."],
      ["endereco", "Informe o endereço."],
      ["numero", "Informe o número."],
      ["cidade", "Informe a cidade."],
      ["estado", "Informe o estado (UF)."],
    ];

    for (const [campo, mensagem] of obrigatorios) {
      if (!String(dados[campo]).trim()) {
        mostrarMensagem(mensagem, "error");
        return;
      }
    }

    if (dados.estado.trim().length !== 2) {
      mostrarMensagem("O estado deve ter 2 letras (ex.: SP).", "error");
      return;
    }

    try {
      setSalvando(true);

      await editarCondominio(condominioId, {
        ...dados,
        estado: dados.estado.trim().toUpperCase(),
      });

      setCondominios((lista) =>
        lista.map((c) =>
          c.id === condominioId ? { ...c, nome: dados.nome.trim() } : c
        )
      );

      mostrarMensagem("Dados do condomínio atualizados.");
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Não foi possível salvar os dados.",
        "error"
      );
    } finally {
      setSalvando(false);
    }
  }

  async function confirmarAlteracaoStatus() {
    try {
      setSalvando(true);

      await alterarStatusCondominio(condominioId);

      setAtivo((atual) => !atual);
      setCondominios((lista) =>
        lista.map((c) =>
          c.id === condominioId ? { ...c, ativo: !c.ativo } : c
        )
      );

      mostrarMensagem(
        `Condomínio ${condominioAtual?.nome ?? ""} ${
          ativo ? "desativado" : "ativado"
        }.`.replace("  ", " ")
      );
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Não foi possível alterar o status.",
        "error"
      );
    } finally {
      setSalvando(false);
      setConfirmarStatus(false);
    }
  }

  async function alternarUsuario(usuario) {
    try {
      await alterarStatusUsuario(usuario.id);

      setEquipe((lista) =>
        lista.map((u) =>
          u.id === usuario.id ? { ...u, ativo: !u.ativo } : u
        )
      );

      mostrarMensagem(
        usuario.ativo
          ? `${usuario.nome} foi desativado e não consegue mais entrar.`
          : `${usuario.nome} foi ativado e já pode entrar.`
      );
    } catch (error) {
      console.error(error);
      mostrarMensagem(
        error?.message || "Não foi possível alterar o usuário.",
        "error"
      );
    }
  }

  function alterarRegra(campo, valor) {
    setRegras((atual) => ({ ...atual, [campo]: valor }));
  }

  function alterarMensagem(campo, valor) {
    setMensagens((atual) => ({ ...atual, [campo]: valor }));
  }

  function alterarDado(campo, valor) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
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

      setDados((atual) => ({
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

  const condominioAtual = condominios.find((c) => c.id === condominioId);

  // Prévia do lembrete com dados de exemplo.
  const previa =
    mensagens &&
    regras &&
    adicionarRodape(
      preencherMensagem(mensagens.mensagemLembrete, {
        nome: "Maria",
        origem: " (Correios)",
        tempo: `há ${regras.diasParada} dias`,
        condominio: dados.nome || "condomínio",
        horario: `${regras.horarioAbertura} às ${regras.horarioFechamento}`,
      }),
      mensagens.mensagemRodape
    );

  if (carregandoLista) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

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
          <Typography sx={{ fontSize: 28, fontWeight: 700, color: "var(--c-text)" }}>
            Configurações do condomínio
          </Typography>

          <Typography sx={{ color: "var(--c-muted)" }}>
            Dados, equipe, regras de encomenda e mensagens de cada
            condomínio.
          </Typography>
        </Box>

        <TextField
          select
          size="small"
          label="Condomínio"
          value={condominioId}
          onChange={(event) => setCondominioId(event.target.value)}
          sx={{ minWidth: 280, backgroundColor: "var(--c-surface)" }}
          disabled={condominios.length === 0}
        >
          {condominios.map((c) => (
            <MenuItem key={c.id} value={c.id}>
              {c.nome}
              {c.ativo ? "" : " (inativo)"}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {erro && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {erro}
        </Alert>
      )}

      {condominios.length === 0 && !erro && (
        <Alert severity="info">
          Nenhum condomínio cadastrado. Cadastre um na aba Condomínios.
        </Alert>
      )}

      {condominioAtual && (
        <>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              mb: 1,
            }}
          >
            <Chip
              size="small"
              label={ativo ? "Ativo" : "Inativo"}
              sx={{
                fontWeight: 600,
                backgroundColor: ativo ? "#DCFCE7" : "#FEE2E2",
                color: ativo ? "#166534" : "#991B1B",
              }}
            />

            {!personalizada && (
              <Chip
                size="small"
                variant="outlined"
                label="Usando regras e mensagens padrão"
              />
            )}
          </Box>

          <Tabs
            value={aba}
            onChange={(_, novo) => setAba(novo)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ mb: 3, borderBottom: "1px solid var(--c-border)" }}
          >
            {ABAS.map((nome) => (
              <Tab
                key={nome}
                label={nome}
                sx={{ textTransform: "none", fontWeight: 600 }}
              />
            ))}
          </Tabs>

          {carregando ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              {aba === 0 && resumo && (
                <Box>
                  <Box
                    sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}
                  >
                    <Indicador
                      titulo="Aguardando retirada"
                      valor={resumo.encomendasAguardando}
                      cor="#B45309"
                    />
                    <Indicador
                      titulo={`Paradas há ${regras?.diasParada ?? 3}+ dias`}
                      valor={resumo.encomendasParadas}
                      cor={
                        resumo.encomendasParadas > 0 ? "#DC2626" : "#16A34A"
                      }
                    />
                    <Indicador
                      titulo="Retiradas (30 dias)"
                      valor={resumo.encomendasRetiradasUltimos30Dias}
                      cor="#16A34A"
                    />
                    <Indicador
                      titulo="Total de encomendas"
                      valor={resumo.encomendasTotal}
                      detalhe={
                        resumo.ultimaEncomenda
                          ? `Última: ${formatarDataHora(
                              resumo.ultimaEncomenda
                            )}`
                          : "Nenhuma ainda"
                      }
                    />
                  </Box>

                  <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
                    <Indicador
                      titulo="Unidades"
                      valor={resumo.apartamentosAtivos}
                      detalhe={`${resumo.totalApartamentos} cadastrados`}
                    />
                    <Indicador
                      titulo="Moradores ativos"
                      valor={resumo.moradores}
                    />
                    <Indicador
                      titulo="Administradores"
                      valor={resumo.administradores}
                    />
                    <Indicador titulo="Porteiros" valor={resumo.porteiros} />
                  </Box>
                </Box>
              )}

              {aba === 1 && (
                <Secao
                  titulo="Dados do condomínio"
                  descricao="Informações cadastrais e situação do condomínio."
                  acoes={
                    <Button
                      variant="contained"
                      onClick={salvarDados}
                      disabled={salvando}
                    >
                      Salvar dados
                    </Button>
                  }
                >
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr",
                        md: "1fr 1fr",
                      },
                      gap: 2,
                    }}
                  >
                    <TextField
                      label="Nome"
                      value={dados.nome}
                      onChange={(e) => alterarDado("nome", e.target.value)}
                      required
                      sx={{ gridColumn: { md: "1 / -1" } }}
                    />
                    <TextField
                      select
                      label="Tipo de condomínio"
                      value={dados.tipo}
                      onChange={(e) => alterarDado("tipo", e.target.value)}
                      helperText="Define como as unidades aparecem: apartamento, casa, sala ou loja."
                      sx={{ gridColumn: { md: "1 / -1" } }}
                    >
                      {TIPOS_CONDOMINIO.map((x) => (
                        <MenuItem key={x.valor} value={x.valor}>
                          {x.nome}
                        </MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      label="CNPJ"
                      value={dados.cnpj}
                      onChange={(e) => alterarDado("cnpj", e.target.value)}
                      required
                    />
                    <TextField
                      label="CEP"
                      value={cep}
                      onChange={(e) => aoDigitarCep(e.target.value)}
                      placeholder="00000-000"
                      helperText={
                        buscandoCep
                          ? "Buscando endereço..."
                          : "Preenche o endereço automaticamente"
                      }
                      slotProps={{
                        htmlInput: { inputMode: "numeric", maxLength: 9 },
                      }}
                      sx={{ gridColumn: { md: "1 / -1" } }}
                    />
                    <TextField
                      label="Endereço"
                      value={dados.endereco}
                      onChange={(e) =>
                        alterarDado("endereco", e.target.value)
                      }
                      required
                    />
                    <TextField
                      label="Número"
                      value={dados.numero}
                      onChange={(e) => alterarDado("numero", e.target.value)}
                      required
                    />
                    <TextField
                      label="Cidade"
                      value={dados.cidade}
                      onChange={(e) => alterarDado("cidade", e.target.value)}
                      required
                    />
                    <TextField
                      label="Estado (UF)"
                      value={dados.estado}
                      onChange={(e) =>
                        alterarDado("estado", e.target.value.slice(0, 2))
                      }
                      required
                    />
                  </Box>

                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      mt: 3,
                      p: 2,
                      borderRadius: 2,
                      backgroundColor: "var(--c-subtle)",
                      border: "1px solid var(--c-border)",
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontWeight: 600 }}>
                        Condomínio {ativo ? "ativo" : "inativo"}
                      </Typography>

                      <Typography sx={{ color: "var(--c-muted)", fontSize: 13 }}>
                        Desativar não apaga nenhum dado.
                      </Typography>
                    </Box>

                    <Switch
                      checked={ativo}
                      disabled={salvando}
                      onChange={() => setConfirmarStatus(true)}
                    />
                  </Box>
                </Secao>
              )}

              {aba === 2 && (
                <Secao
                  titulo="Equipe do condomínio"
                  descricao="Administradores e porteiros. Para criar ou editar, use a aba Equipe."
                  acoes={
                    <Button
                      variant="outlined"
                      onClick={() => onNavegar?.("usuarios")}
                    >
                      Gerenciar equipe
                    </Button>
                  }
                >
                  {equipe.length === 0 ? (
                    <Alert severity="info">
                      Este condomínio ainda não tem administrador nem
                      porteiro.
                    </Alert>
                  ) : (
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Nome</TableCell>
                          <TableCell>Perfil</TableCell>
                          <TableCell>E-mail</TableCell>
                          <TableCell>WhatsApp</TableCell>
                          <TableCell align="right">Ativo</TableCell>
                        </TableRow>
                      </TableHead>

                      <TableBody>
                        {equipe.map((u) => (
                          <TableRow key={u.id}>
                            <TableCell>{u.nome}</TableCell>
                            <TableCell>{obterNomePerfil(u.perfil)}</TableCell>
                            <TableCell>{u.email || "—"}</TableCell>
                            <TableCell>
                              {u.whatsApp
                                ? formatarTelefone(u.whatsApp)
                                : "—"}
                            </TableCell>
                            <TableCell align="right">
                              <Switch
                                size="small"
                                checked={Boolean(u.ativo)}
                                onChange={() => alternarUsuario(u)}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </Secao>
              )}

              {aba === 3 && regras && (
                <Secao
                  titulo="Regras de encomenda"
                  descricao="Definem quando uma encomenda vira parada ou crítica (tela Paradas) e o horário de atendimento usado nas mensagens."
                  acoes={
                    <Button
                      variant="contained"
                      disabled={salvando}
                      onClick={() =>
                        salvarConfiguracao("Regras salvas com sucesso.")
                      }
                    >
                      Salvar regras
                    </Button>
                  }
                >
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                      gap: 2,
                    }}
                  >
                    <TextField
                      type="number"
                      label="Parada a partir de (dias)"
                      value={regras.diasParada}
                      onChange={(e) =>
                        alterarRegra("diasParada", e.target.value)
                      }
                      slotProps={{ htmlInput: { min: 1, max: 60 } }}
                      helperText="Entre 1 e 60 dias"
                    />
                    <TextField
                      type="number"
                      label="Crítica a partir de (dias)"
                      value={regras.diasCritica}
                      onChange={(e) =>
                        alterarRegra("diasCritica", e.target.value)
                      }
                      slotProps={{ htmlInput: { min: 2, max: 90 } }}
                      helperText="Maior que a de parada, até 90 dias"
                    />
                    <TextField
                      type="time"
                      label="Portaria abre às"
                      value={regras.horarioAbertura}
                      onChange={(e) =>
                        alterarRegra("horarioAbertura", e.target.value)
                      }
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                    <TextField
                      type="time"
                      label="Portaria fecha às"
                      value={regras.horarioFechamento}
                      onChange={(e) =>
                        alterarRegra("horarioFechamento", e.target.value)
                      }
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  </Box>
                </Secao>
              )}

              {aba === 4 && mensagens && (
                <Secao
                  titulo="Mensagens"
                  descricao="Texto do lembrete de encomenda parada e uma linha fixa no final de toda mensagem enviada pela portaria."
                  acoes={
                    <Button
                      variant="contained"
                      disabled={salvando}
                      onClick={() =>
                        salvarConfiguracao("Mensagens salvas com sucesso.")
                      }
                    >
                      Salvar mensagens
                    </Button>
                  }
                >
                  <TextField
                    label="Lembrete de encomenda parada"
                    value={mensagens.mensagemLembrete}
                    onChange={(e) =>
                      alterarMensagem("mensagemLembrete", e.target.value)
                    }
                    multiline
                    minRows={3}
                    fullWidth
                    slotProps={{ htmlInput: { maxLength: 500 } }}
                    helperText={`${mensagens.mensagemLembrete.length}/500`}
                  />

                  <Box
                    sx={{ display: "flex", gap: 1, flexWrap: "wrap", my: 1.5 }}
                  >
                    {VARIAVEIS_LEMBRETE.map((v) => (
                      <Chip
                        key={v.nome}
                        size="small"
                        variant="outlined"
                        label={`${v.nome} — ${v.descricao}`}
                      />
                    ))}
                  </Box>

                  <Button
                    size="small"
                    onClick={() =>
                      alterarMensagem(
                        "mensagemLembrete",
                        MENSAGEM_LEMBRETE_PADRAO
                      )
                    }
                  >
                    Restaurar texto padrão
                  </Button>

                  <TextField
                    label="Texto final (opcional)"
                    value={mensagens.mensagemRodape}
                    onChange={(e) =>
                      alterarMensagem("mensagemRodape", e.target.value)
                    }
                    fullWidth
                    sx={{ mt: 2 }}
                    slotProps={{ htmlInput: { maxLength: 200 } }}
                    helperText="Ex.: Portaria Residencial Aurora"
                  />

                  <Typography
                    sx={{ mt: 3, mb: 1, fontWeight: 600, fontSize: 14 }}
                  >
                    Prévia
                  </Typography>

                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      backgroundColor: "#DCF8C6",
                      whiteSpace: "pre-wrap",
                      fontFamily: (theme) => theme.typography.fontFamily,
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: "var(--c-text)",
                    }}
                  >
                    {previa}
                  </Box>
                </Secao>
              )}
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmarStatus}
        title={ativo ? "Desativar condomínio" : "Ativar condomínio"}
        message={
          ativo
            ? `Deseja desativar ${dados.nome}?`
            : `Deseja ativar ${dados.nome}?`
        }
        onClose={() => setConfirmarStatus(false)}
        onConfirm={confirmarAlteracaoStatus}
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
