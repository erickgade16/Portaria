// Consulta de endereço pelo CEP (ViaCEP).

export function formatarCep(valor) {
  const digitos = String(valor ?? "").replace(/\D/g, "").slice(0, 8);

  return digitos.length > 5
    ? `${digitos.slice(0, 5)}-${digitos.slice(5)}`
    : digitos;
}

// Devolve { endereco, bairro, cidade, estado } ou null se o CEP não existir.
export async function buscarCep(cep) {
  const digitos = String(cep ?? "").replace(/\D/g, "");

  if (digitos.length !== 8) return null;

  const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`);

  if (!resposta.ok) throw new Error("Falha ao consultar o CEP.");

  const dados = await resposta.json();

  if (dados.erro) return null;

  return {
    endereco: dados.logradouro ?? "",
    bairro: dados.bairro ?? "",
    cidade: dados.localidade ?? "",
    estado: dados.uf ?? "",
  };
}
