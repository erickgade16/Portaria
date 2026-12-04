import { API_URL } from "./config";

// Texto usado quando o servidor não responde (as telas mostram "Sem conexão").
export const MSG_SEM_CONEXAO = "Não foi possível conectar ao servidor.";

let token = null;
let aoExpirar = null;

export function definirToken(novo) {
  token = novo;
}

export function definirAoExpirar(funcao) {
  aoExpirar = funcao;
}

async function requisicao(caminho, opcoes = {}, comToken = true) {
  let resposta;

  // Sem resposta em 20 s conta como sem conexão (em vez de ficar girando).
  const controle = new AbortController();
  const prazo = setTimeout(() => controle.abort(), 20000);

  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...opcoes,
      signal: controle.signal,
      headers: {
        "Content-Type": "application/json",
        ...(comToken && token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new Error(MSG_SEM_CONEXAO);
  } finally {
    clearTimeout(prazo);
  }

  const texto = await resposta.text();
  let dados = null;

  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    dados = null;
  }

  if (resposta.status === 401 && comToken) {
    if (aoExpirar) aoExpirar();
    throw new Error("Sessão expirada. Entre novamente.");
  }

  if (!resposta.ok) {
    throw new Error(dados?.message || "Não foi possível concluir a operação.");
  }

  return dados;
}

export function entrar(email, senha) {
  return requisicao(
    "/Auth/login-morador",
    { method: "POST", body: JSON.stringify({ email, senha }) },
    false
  );
}

export const buscarPerfil = () => requisicao("/Morador/perfil");
export const buscarEncomendas = () => requisicao("/Morador/encomendas");
export const buscarAvisos = () => requisicao("/Morador/avisos");
export const buscarAutorizacoes = () => requisicao("/Morador/autorizacoes");

export const criarAutorizacao = (dados) =>
  requisicao("/Morador/autorizacoes", {
    method: "POST",
    body: JSON.stringify(dados),
  });

export const cancelarAutorizacao = (id) =>
  requisicao(`/Morador/autorizacoes/${id}/cancelar`, { method: "POST" });

export const registrarPush = (token) =>
  requisicao("/Morador/push-token", {
    method: "PUT",
    body: JSON.stringify({ token }),
  });

export const removerPush = (token) =>
  requisicao("/Morador/push-token/remover", {
    method: "POST",
    body: JSON.stringify({ token }),
  });

export const atualizarDados = (dados) =>
  requisicao("/Morador/perfil", {
    method: "PUT",
    body: JSON.stringify(dados),
  });

export const alterarEmail = (dados) =>
  requisicao("/Morador/email", {
    method: "PUT",
    body: JSON.stringify(dados),
  });

export const alterarSenha = (dados) =>
  requisicao("/Morador/senha", {
    method: "PUT",
    body: JSON.stringify(dados),
  });

// ----- Rotas abertas (sem login): cadastro novo e esqueci a senha -----

export const buscarCondominio = (dados) =>
  requisicao(
    "/AcessoMorador/buscar-condominio",
    { method: "POST", body: JSON.stringify(dados) },
    false
  );

export const solicitarCadastro = (dados) =>
  requisicao(
    "/AcessoMorador/solicitar-cadastro",
    { method: "POST", body: JSON.stringify(dados) },
    false
  );

export const redefinirSenha = (dados) =>
  requisicao(
    "/AcessoMorador/redefinir-senha",
    { method: "POST", body: JSON.stringify(dados) },
    false
  );

// ----- Reservas de áreas comuns -----

export const buscarEspacos = () => requisicao("/Morador/espacos");
export const buscarDisponibilidade = (id, data) =>
  requisicao(`/Morador/espacos/${id}/disponibilidade?data=${data}`);
export const buscarReservas = () => requisicao("/Morador/reservas");

export const criarReserva = (dados) =>
  requisicao("/Morador/reservas", {
    method: "POST",
    body: JSON.stringify(dados),
  });

export const cancelarReserva = (id) =>
  requisicao(`/Morador/reservas/${id}/cancelar`, { method: "POST" });

// ----- Ocorrências -----

export const buscarOcorrencias = () => requisicao("/Morador/ocorrencias");
export const buscarFotoOcorrencia = (id) =>
  requisicao(`/Morador/ocorrencias/${id}/foto`);

export const criarOcorrencia = (dados) =>
  requisicao("/Morador/ocorrencias", {
    method: "POST",
    body: JSON.stringify(dados),
  });

// ----- Enquetes -----

export const buscarEnquetes = () => requisicao("/Morador/enquetes");

export const votarEnquete = (id, opcaoId) =>
  requisicao(`/Morador/enquetes/${id}/votar`, {
    method: "POST",
    body: JSON.stringify({ opcaoId }),
  });

// ----- Anexos de comunicados -----

export const buscarAnexoAviso = (id) =>
  requisicao(`/Morador/avisos/anexos/${id}`);

// ----- Classificados -----

export const buscarAnuncios = () => requisicao("/Morador/classificados");
export const buscarMeusAnuncios = () => requisicao("/Morador/classificados/meus");
export const buscarFotoAnuncio = (fotoId) =>
  requisicao(`/Morador/classificados/fotos/${fotoId}`);

export const criarAnuncio = (dados) =>
  requisicao("/Morador/classificados", {
    method: "POST",
    body: JSON.stringify(dados),
  });

export const editarAnuncio = (id, dados) =>
  requisicao(`/Morador/classificados/${id}`, {
    method: "PUT",
    body: JSON.stringify(dados),
  });

export const marcarAnuncioVendido = (id) =>
  requisicao(`/Morador/classificados/${id}/vendido`, { method: "POST" });

export const removerAnuncio = (id) =>
  requisicao(`/Morador/classificados/${id}/remover`, { method: "POST" });
