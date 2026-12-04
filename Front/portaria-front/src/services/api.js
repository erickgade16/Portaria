// Em desenvolvimento pode apontar para o proxy do Vite (VITE_API_URL=/api).
const API_URL = import.meta.env.VITE_API_URL ?? "https://localhost:7232/api";

function obterHeaders() {
  const token = sessionStorage.getItem("token");

  return {
    "Content-Type": "application/json",
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {}),
  };
}

async function obterJson(response) {
  const texto = await response.text();

  if (!texto) {
    return null;
  }

  return JSON.parse(texto);
}

async function tratarErroResponse(response, mensagemPadrao) {
  if (response.status === 403) {
    // A API devolve { message } quando a regra de perfil barra a ação;
    // sem corpo, é o [Authorize(Roles)] barrando.
    const texto = await response.text();

    try {
      const erro = JSON.parse(texto);

      if (erro?.message) {
        throw new Error(erro.message);
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error;
      }
    }

    throw new Error("Você não tem permissão para esta ação.");
  }

  const texto = await response.text();

  if (!texto) {
    throw new Error(mensagemPadrao);
  }

  try {
    const erro = JSON.parse(texto);

    if (erro?.errors) {
      const mensagens = Object.values(erro.errors).flat();

      if (mensagens.length > 0) {
        throw new Error(mensagens[0]);
      }
    }

    if (typeof erro === "string") {
      throw new Error(erro);
    }

    if (erro?.message) {
      throw new Error(erro.message);
    }

    if (erro?.title) {
      throw new Error(erro.title);
    }
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(texto);
    }

    throw error;
  }

  throw new Error(mensagemPadrao);
}

/**
 * Faz a requisição, trata erros e devolve o JSON (ou null).
 * Se o token expirou (401), desloga e volta para o login.
 */
async function requisicao(
  caminho,
  { method = "GET", body, mensagemErro = "Erro na requisição." } = {}
) {
  let response;

  try {
    response = await fetch(`${API_URL}${caminho}`, {
      method,
      headers: obterHeaders(),
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    console.error(error);

    throw new Error(
      "Não foi possível conectar ao servidor. Verifique sua internet e se a API está em execução."
    );
  }

  if (response.status === 401 && caminho !== "/Auth/login") {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("usuario");
    window.location.reload();

    throw new Error("Sua sessão expirou. Entre novamente.");
  }

  if (!response.ok) {
    await tratarErroResponse(response, mensagemErro);
  }

  return obterJson(response);
}

function montarQuery(parametros = {}) {
  const query = new URLSearchParams();

  Object.entries(parametros).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "") {
      query.append(chave, valor);
    }
  });

  const texto = query.toString();

  return texto ? `?${texto}` : "";
}

function textoOuNull(valor) {
  const texto = String(valor ?? "").trim();

  return texto ? texto : null;
}

function numeroOuNull(valor) {
  if (valor === "" || valor === null || valor === undefined) {
    return null;
  }

  return Number(valor);
}

// ---------------------------------------------------------------
// Auth
// ---------------------------------------------------------------

export async function fazerLogin(email, senha) {
  return requisicao("/Auth/login", {
    method: "POST",
    body: { email, senha },
    mensagemErro: "E-mail ou senha inválidos.",
  });
}

export async function redefinirSenha(email, novaSenha) {
  await requisicao("/Auth/redefinir-senha", {
    method: "POST",
    body: { email, novaSenha },
    mensagemErro: "Não foi possível redefinir a senha.",
  });

  return true;
}

export async function buscarMeuPerfil() {
  return requisicao("/Auth/me", {
    mensagemErro: "Não foi possível carregar o perfil.",
  });
}

export async function atualizarMeuPerfil(dados) {
  return requisicao("/Auth/me", {
    method: "PUT",
    body: {
      nome: dados.nome?.trim(),
      email: dados.email?.trim(),
      whatsApp: textoOuNull(dados.whatsApp),
    },
    mensagemErro: "Não foi possível salvar seus dados.",
  });
}

export async function buscarMinhaAtividade() {
  return requisicao("/Auth/me/atividade", {
    mensagemErro: "Não foi possível carregar sua atividade.",
  });
}

export async function alterarMinhaSenha(senhaAtual, novaSenha) {
  await requisicao("/Auth/senha", {
    method: "PUT",
    body: { senhaAtual, novaSenha },
    mensagemErro: "Não foi possível alterar a senha.",
  });

  return true;
}

// ---------------------------------------------------------------
// Usuários (inclui administradores)
// ---------------------------------------------------------------

export async function buscarUsuarios(filtros = {}) {
  return requisicao(`/Usuarios${montarQuery(filtros)}`, {
    mensagemErro: "Não foi possível buscar os usuários.",
  });
}

export async function buscarUsuarioPorId(id) {
  return requisicao(`/Usuarios/${id}`, {
    mensagemErro: "Não foi possível buscar o usuário.",
  });
}

export async function criarUsuario(usuario) {
  return requisicao("/Usuarios", {
    method: "POST",
    body: {
      nome: usuario.nome?.trim(),
      email: textoOuNull(usuario.email),
      whatsApp: textoOuNull(usuario.whatsApp),
      senha: usuario.senha,
      perfil: Number(usuario.perfil),
      condominioId: numeroOuNull(usuario.condominioId),
      apartamentoId: numeroOuNull(usuario.apartamentoId),
      bloco: textoOuNull(usuario.bloco),
      numeroApartamento: textoOuNull(usuario.numeroApartamento),
      tipoUnidade: usuario.tipoUnidade ? Number(usuario.tipoUnidade) : null,
      andar: textoOuNull(usuario.andar),
      lote: textoOuNull(usuario.lote),
      ocupante: textoOuNull(usuario.ocupante),
      nomeLoja: textoOuNull(usuario.nomeLoja),
    },
    mensagemErro: "Não foi possível criar o usuário.",
  });
}

export async function editarUsuario(id, usuario) {
  await requisicao(`/Usuarios/${id}`, {
    method: "PUT",
    body: {
      nome: usuario.nome?.trim(),
      email: textoOuNull(usuario.email),
      whatsApp: textoOuNull(usuario.whatsApp),
      senha: textoOuNull(usuario.senha),
      perfil: Number(usuario.perfil),
      condominioId: numeroOuNull(usuario.condominioId),
      apartamentoId: numeroOuNull(usuario.apartamentoId),
      bloco: textoOuNull(usuario.bloco),
      numeroApartamento: textoOuNull(usuario.numeroApartamento),
      tipoUnidade: usuario.tipoUnidade ? Number(usuario.tipoUnidade) : null,
      andar: textoOuNull(usuario.andar),
      lote: textoOuNull(usuario.lote),
      ocupante: textoOuNull(usuario.ocupante),
      nomeLoja: textoOuNull(usuario.nomeLoja),
    },
    mensagemErro: "Não foi possível editar o usuário.",
  });

  return true;
}

export async function alterarStatusUsuario(id) {
  return requisicao(`/Usuarios/${id}/status`, {
    method: "PATCH",
    mensagemErro: "Não foi possível alterar o status do usuário.",
  });
}

export async function buscarMoradoresDoApartamento(apartamentoId) {
  return buscarUsuarios({
    perfil: 4,
    ativo: true,
    apartamentoId,
  });
}

// ---------------------------------------------------------------
// Condomínios (somente SuperAdmin)
// ---------------------------------------------------------------

export async function buscarCondominios() {
  return requisicao("/Condominios", {
    mensagemErro: "Não foi possível buscar os condomínios.",
  });
}

export async function buscarCondominio(id) {
  return requisicao(`/Condominios/${id}`, {
    mensagemErro: "Não foi possível buscar o condomínio.",
  });
}

export async function criarCondominio(condominio) {
  return requisicao("/Condominios", {
    method: "POST",
    body: condominio,
    mensagemErro: "Não foi possível criar o condomínio.",
  });
}

// Conta de avaliação de 48 horas (somente SuperAdmin).
export async function criarAvaliacao(dados) {
  return requisicao("/Avaliacoes", {
    method: "POST",
    body: dados,
    mensagemErro: "Não foi possível criar a conta de avaliação.",
  });
}

export async function editarCondominio(id, condominio) {
  return requisicao(`/Condominios/${id}`, {
    method: "PUT",
    body: condominio,
    mensagemErro: "Não foi possível editar o condomínio.",
  });
}

// Módulos (abas do painel e do app) ligados no condomínio (somente SuperAdmin).
export async function buscarModulosCondominio(id) {
  return requisicao(`/Condominios/${id}/modulos`, {
    mensagemErro: "Não foi possível carregar os módulos.",
  });
}

export async function salvarModulosCondominio(id, desativados) {
  await requisicao(`/Condominios/${id}/modulos`, {
    method: "PUT",
    body: { desativados },
    mensagemErro: "Não foi possível salvar os módulos.",
  });

  return true;
}

export async function alterarStatusCondominio(id) {
  await requisicao(`/Condominios/${id}/status`, {
    method: "PATCH",
    mensagemErro: "Não foi possível alterar o status do condomínio.",
  });

  return true;
}

// Configuração do condomínio de quem está logado (qualquer perfil da portaria).
export async function buscarConfiguracao() {
  return requisicao("/Configuracao", {
    mensagemErro: "Não foi possível buscar as configurações.",
  });
}

export async function buscarConfiguracaoCondominio(id) {
  return requisicao(`/Condominios/${id}/configuracao`, {
    mensagemErro: "Não foi possível buscar as configurações do condomínio.",
  });
}

export async function salvarConfiguracaoCondominio(id, configuracao) {
  return requisicao(`/Condominios/${id}/configuracao`, {
    method: "PUT",
    body: {
      diasParada: Number(configuracao.diasParada),
      diasCritica: Number(configuracao.diasCritica),
      horarioAbertura: configuracao.horarioAbertura,
      horarioFechamento: configuracao.horarioFechamento,
      mensagemLembrete: textoOuNull(configuracao.mensagemLembrete),
      mensagemRodape: textoOuNull(configuracao.mensagemRodape),
    },
    mensagemErro: "Não foi possível salvar as configurações.",
  });
}

export async function buscarResumoCondominio(id) {
  return requisicao(`/Condominios/${id}/resumo`, {
    mensagemErro: "Não foi possível buscar o resumo do condomínio.",
  });
}

// ---------------------------------------------------------------
// Apartamentos
// ---------------------------------------------------------------

export async function buscarApartamentos(filtros = {}) {
  return requisicao(`/Apartamentos${montarQuery(filtros)}`, {
    mensagemErro: "Não foi possível buscar os apartamentos.",
  });
}

export async function criarApartamento(apartamento) {
  return requisicao("/Apartamentos", {
    method: "POST",
    body: {
      condominioId: numeroOuNull(apartamento.condominioId),
      bloco: textoOuNull(apartamento.bloco),
      numero: apartamento.numero?.trim(),
      tipo: Number(apartamento.tipo) || 1,
      andar: textoOuNull(apartamento.andar),
      lote: textoOuNull(apartamento.lote),
      ocupante: textoOuNull(apartamento.ocupante),
      nomeLoja: textoOuNull(apartamento.nomeLoja),
    },
    mensagemErro: "Não foi possível criar o apartamento.",
  });
}

export async function editarApartamento(id, apartamento) {
  await requisicao(`/Apartamentos/${id}`, {
    method: "PUT",
    body: {
      condominioId: numeroOuNull(apartamento.condominioId),
      bloco: textoOuNull(apartamento.bloco),
      numero: apartamento.numero?.trim(),
      tipo: Number(apartamento.tipo) || 1,
      andar: textoOuNull(apartamento.andar),
      lote: textoOuNull(apartamento.lote),
      ocupante: textoOuNull(apartamento.ocupante),
      nomeLoja: textoOuNull(apartamento.nomeLoja),
    },
    mensagemErro: "Não foi possível editar o apartamento.",
  });

  return true;
}

export async function alterarStatusApartamento(id) {
  await requisicao(`/Apartamentos/${id}/status`, {
    method: "PATCH",
    mensagemErro: "Não foi possível alterar o status do apartamento.",
  });

  return true;
}

// ---------------------------------------------------------------
// Relatórios (SuperAdmin e Administrador)
// ---------------------------------------------------------------

// inicio e fim: instantes ISO (fim exclusivo); fusoMinutos: fuso de quem pede.
export async function buscarRelatorioEncomendas(filtros) {
  return requisicao(`/Relatorios/encomendas${montarQuery(filtros)}`, {
    mensagemErro: "Não foi possível gerar o relatório.",
  });
}

// ---------------------------------------------------------------
// Histórico de avisos
// ---------------------------------------------------------------

export async function buscarHistoricoAvisos(dias = 90, condominioId) {
  return requisicao(
    `/HistoricoAvisos${montarQuery({ dias, condominioId })}`,
    { mensagemErro: "Não foi possível buscar o histórico de avisos." }
  );
}

// ---------------------------------------------------------------
// Encomendas
// ---------------------------------------------------------------

export async function buscarEncomendas(filtros = {}) {
  return requisicao(`/Encomendas${montarQuery(filtros)}`, {
    mensagemErro: "Não foi possível buscar as encomendas.",
  });
}

export async function criarEncomenda(encomenda) {
  return requisicao("/Encomendas", {
    method: "POST",
    body: {
      apartamentoId: Number(encomenda.apartamentoId),
      moradorId: Number(encomenda.moradorId),
      transportadora: textoOuNull(encomenda.transportadora),
      codigoRastreio: textoOuNull(encomenda.codigoRastreio),
      observacao: textoOuNull(encomenda.observacao),
    },
    mensagemErro: "Não foi possível registrar a encomenda.",
  });
}

export async function editarEncomenda(id, encomenda) {
  await requisicao(`/Encomendas/${id}`, {
    method: "PUT",
    body: {
      apartamentoId: Number(encomenda.apartamentoId),
      moradorId: Number(encomenda.moradorId),
      transportadora: textoOuNull(encomenda.transportadora),
      codigoRastreio: textoOuNull(encomenda.codigoRastreio),
      observacao: textoOuNull(encomenda.observacao),
    },
    mensagemErro: "Não foi possível editar a encomenda.",
  });

  return true;
}

export async function buscarAvisos() {
  return requisicao("/Avisos", {
    mensagemErro: "Não foi possível buscar os avisos.",
  });
}

// Envia o comunicado pelo WhatsApp (pelo backend) para vários moradores.
// ---------------------------------------------------------------
// Autorização de entrada
// ---------------------------------------------------------------

export async function buscarAutorizacoes() {
  return requisicao("/Autorizacoes", {
    mensagemErro: "Não foi possível buscar as autorizações.",
  });
}

export async function criarAutorizacao(dados) {
  return requisicao("/Autorizacoes", {
    method: "POST",
    body: {
      moradorId: Number(dados.moradorId),
      nomeVisitante: String(dados.nomeVisitante ?? "").trim(),
      documento: textoOuNull(dados.documento),
      tipo: Number(dados.tipo),
      validaDe: textoOuNull(dados.validaDe),
      validaAte: textoOuNull(dados.validaAte),
      observacao: textoOuNull(dados.observacao),
    },
    mensagemErro: "Não foi possível registrar a autorização.",
  });
}

export async function registrarEntradaAutorizacao(id) {
  return requisicao(`/Autorizacoes/${id}/entrada`, {
    method: "POST",
    mensagemErro: "Não foi possível registrar a entrada.",
  });
}

export async function cancelarAutorizacao(id) {
  return requisicao(`/Autorizacoes/${id}/cancelar`, {
    method: "POST",
    mensagemErro: "Não foi possível cancelar a autorização.",
  });
}

// ---------------------------------------------------------------
// Solicitações de cadastro de moradores (feitas pelo aplicativo)
// ---------------------------------------------------------------

export async function buscarSolicitacoesCadastro() {
  return requisicao("/SolicitacoesCadastro", {
    mensagemErro: "Não foi possível buscar as solicitações.",
  });
}

export async function aprovarSolicitacaoCadastro(id) {
  return requisicao(`/SolicitacoesCadastro/${id}/aprovar`, {
    method: "POST",
    mensagemErro: "Não foi possível aprovar a solicitação.",
  });
}

export async function recusarSolicitacaoCadastro(id, motivo) {
  return requisicao(`/SolicitacoesCadastro/${id}/recusar`, {
    method: "POST",
    body: { motivo: motivo || null },
    mensagemErro: "Não foi possível recusar a solicitação.",
  });
}

// ---------------------------------------------------------------
// Planos e cobrança (somente SuperAdmin)
// ---------------------------------------------------------------

export async function buscarAssinaturas() {
  return requisicao("/Assinaturas", {
    mensagemErro: "Não foi possível buscar os planos.",
  });
}

export async function salvarAssinatura(condominioId, dados) {
  return requisicao(`/Assinaturas/${condominioId}`, {
    method: "PUT",
    body: {
      periodicidade: dados.periodicidade === "Anual" ? 2 : 1,
      valor: Number(dados.valor),
      diaVencimento: Number(dados.diaVencimento) || 10,
      dataInicio: textoOuNull(dados.dataInicio),
      suspensa: Boolean(dados.suspensa),
      observacao: textoOuNull(dados.observacao),
    },
    mensagemErro: "Não foi possível salvar o plano.",
  });
}

export async function buscarPagamentosAssinatura(condominioId) {
  return requisicao(`/Assinaturas/${condominioId}/pagamentos`, {
    mensagemErro: "Não foi possível buscar os pagamentos.",
  });
}

export async function registrarPagamentoAssinatura(condominioId, dados) {
  return requisicao(`/Assinaturas/${condominioId}/pagamentos`, {
    method: "POST",
    body: {
      competencia: dados.competencia,
      valor: numeroOuNull(dados.valor),
      dataPagamento: textoOuNull(dados.dataPagamento),
      forma: textoOuNull(dados.forma),
      observacao: textoOuNull(dados.observacao),
    },
    mensagemErro: "Não foi possível registrar o pagamento.",
  });
}

export async function excluirPagamentoAssinatura(pagamentoId) {
  return requisicao(`/Assinaturas/pagamentos/${pagamentoId}`, {
    method: "DELETE",
    mensagemErro: "Não foi possível excluir o pagamento.",
  });
}

export async function buscarComunicados() {
  return requisicao("/Comunicados", {
    mensagemErro: "Não foi possível carregar o histórico.",
  });
}

export async function buscarAnexoComunicado(id) {
  return requisicao(`/Comunicados/anexos/${id}`, {
    mensagemErro: "Não foi possível abrir o anexo.",
  });
}

export async function enviarComunicado({ moradorIds, mensagem, anexos = [] }) {
  return requisicao("/Comunicados", {
    method: "POST",
    body: {
      moradorIds: moradorIds.map(Number),
      mensagem,
      anexos: anexos.map((a) => ({ nome: a.nome, base64: a.base64 })),
    },
    mensagemErro: "Não foi possível enviar o comunicado.",
  });
}

export async function criarAviso(aviso) {
  return requisicao("/Avisos", {
    method: "POST",
    body: {
      apartamentoId: Number(aviso.apartamentoId),
      moradorId: Number(aviso.moradorId),
      tipo: Number(aviso.tipo),
      descricao: textoOuNull(aviso.descricao),
    },
    mensagemErro: "Não foi possível registrar o aviso.",
  });
}

export async function buscarNotificacoesEncomenda(id) {
  return requisicao(`/Encomendas/${id}/notificacoes`, {
    mensagemErro: "Não foi possível buscar o histórico da encomenda.",
  });
}

export async function registrarAvisoEncomenda(id) {
  return requisicao(`/Encomendas/${id}/avisos`, {
    method: "POST",
    mensagemErro: "Não foi possível registrar o aviso.",
  });
}

export async function registrarAvisoChegadaEncomenda(id) {
  return requisicao(`/Encomendas/${id}/aviso-chegada`, {
    method: "POST",
    mensagemErro: "Não foi possível registrar o aviso.",
  });
}

export async function registrarRetiradaEncomenda(id, codigo) {
  return requisicao(`/Encomendas/${id}/retirada`, {
    method: "PATCH",
    body: { codigo: String(codigo ?? "").trim() || null },
    mensagemErro: "Não foi possível registrar a retirada.",
  });
}

// ---------------------------------------------------------------
// Auditoria (SuperAdmin)
// ---------------------------------------------------------------

// filtros: inicio/fim (instantes ISO, fim exclusivo), usuario, acao,
// entidade, condominioId, busca, pagina e tamanhoPagina.
export async function buscarAuditoria(filtros = {}) {
  return requisicao(`/Auditoria${montarQuery(filtros)}`, {
    mensagemErro: "Não foi possível buscar a auditoria.",
  });
}

export async function buscarOpcoesAuditoria() {
  return requisicao("/Auditoria/opcoes", {
    mensagemErro: "Não foi possível buscar as opções da auditoria.",
  });
}

// ---------------------------------------------------------------
// Reservas de áreas comuns
// ---------------------------------------------------------------

export async function buscarReservas() {
  return requisicao("/Reservas", {
    mensagemErro: "Não foi possível buscar as reservas.",
  });
}

export async function buscarEspacos() {
  return requisicao("/Reservas/espacos", {
    mensagemErro: "Não foi possível buscar os espaços.",
  });
}

function corpoEspaco(d) {
  return {
    condominioId: numeroOuNull(d.condominioId),
    nome: String(d.nome ?? "").trim(),
    capacidade: numeroOuNull(d.capacidade),
    regras: textoOuNull(d.regras),
    horaAbertura: d.horaAbertura,
    horaFechamento: d.horaFechamento,
    antecedenciaMinimaHoras: Number(d.antecedenciaMinimaHoras) || 0,
    ativo: Boolean(d.ativo),
  };
}

export async function criarEspaco(dados) {
  return requisicao("/Reservas/espacos", {
    method: "POST",
    body: corpoEspaco(dados),
    mensagemErro: "Não foi possível salvar o espaço.",
  });
}

export async function atualizarEspaco(id, dados) {
  return requisicao(`/Reservas/espacos/${id}`, {
    method: "PUT",
    body: corpoEspaco(dados),
    mensagemErro: "Não foi possível salvar o espaço.",
  });
}

export async function aprovarReserva(id) {
  return requisicao(`/Reservas/${id}/aprovar`, {
    method: "POST",
    mensagemErro: "Não foi possível aprovar a reserva.",
  });
}

export async function recusarReserva(id, motivo) {
  return requisicao(`/Reservas/${id}/recusar`, {
    method: "POST",
    body: { motivo: textoOuNull(motivo) },
    mensagemErro: "Não foi possível recusar a reserva.",
  });
}

export async function cancelarReservaPelaEquipe(id, motivo) {
  return requisicao(`/Reservas/${id}/cancelar`, {
    method: "POST",
    body: { motivo: textoOuNull(motivo) },
    mensagemErro: "Não foi possível cancelar a reserva.",
  });
}

// ---------------------------------------------------------------
// Ocorrências dos moradores
// ---------------------------------------------------------------

export async function buscarOcorrencias() {
  return requisicao("/Ocorrencias", {
    mensagemErro: "Não foi possível buscar as ocorrências.",
  });
}

export async function buscarFotoOcorrencia(id) {
  return requisicao(`/Ocorrencias/${id}/foto`, {
    mensagemErro: "Não foi possível carregar a foto.",
  });
}

export async function atualizarOcorrencia(id, dados) {
  return requisicao(`/Ocorrencias/${id}`, {
    method: "PUT",
    body: {
      status: Number(dados.status),
      resposta: textoOuNull(dados.resposta),
    },
    mensagemErro: "Não foi possível atualizar a ocorrência.",
  });
}

// ---------------------------------------------------------------
// Enquetes e votações
// ---------------------------------------------------------------

export async function buscarEnquetes() {
  return requisicao("/Enquetes", {
    mensagemErro: "Não foi possível buscar as enquetes.",
  });
}

export async function criarEnquete(dados) {
  return requisicao("/Enquetes", {
    method: "POST",
    body: {
      condominioId: numeroOuNull(dados.condominioId),
      titulo: String(dados.titulo ?? "").trim(),
      descricao: textoOuNull(dados.descricao),
      prazo: dados.prazo,
      resultadoVisivelMoradores: Boolean(dados.resultadoVisivelMoradores),
      opcoes: (dados.opcoes ?? [])
        .map((o) => String(o ?? "").trim())
        .filter(Boolean),
    },
    mensagemErro: "Não foi possível criar a enquete.",
  });
}

export async function encerrarEnquete(id) {
  return requisicao(`/Enquetes/${id}/encerrar`, {
    method: "POST",
    mensagemErro: "Não foi possível encerrar a enquete.",
  });
}

// ---------------------------------------------------------------
// Classificados (moderação)
// ---------------------------------------------------------------

export async function buscarAnuncios() {
  return requisicao("/Classificados", {
    mensagemErro: "Não foi possível buscar os anúncios.",
  });
}

export async function buscarFotoAnuncio(fotoId) {
  return requisicao(`/Classificados/fotos/${fotoId}`, {
    mensagemErro: "Não foi possível carregar a foto.",
  });
}

export async function removerAnuncio(id, motivo) {
  return requisicao(`/Classificados/${id}/remover`, {
    method: "POST",
    body: { motivo: textoOuNull(motivo) },
    mensagemErro: "Não foi possível cancelar o anúncio.",
  });
}

export async function criarAnuncioPelaEquipe(dados) {
  return requisicao("/Classificados", {
    method: "POST",
    body: {
      moradorId: Number(dados.moradorId),
      titulo: String(dados.titulo ?? "").trim(),
      descricao: textoOuNull(dados.descricao),
      preco: dados.preco === "" || dados.preco == null ? null : Number(dados.preco),
      contato: textoOuNull(dados.contato),
      fotosBase64: dados.fotosBase64 ?? [],
    },
    mensagemErro: "Não foi possível cadastrar o anúncio.",
  });
}
