import { somenteDigitos } from "./perfis";

// Link que abre o WhatsApp do morador com a mensagem já escrita.
// A API guarda só DDD + número; aqui entra o 55 do Brasil.
export function montarLinkWhatsApp(telefone, mensagem) {
  let digitos = somenteDigitos(telefone);

  if (digitos.length === 10 || digitos.length === 11) {
    digitos = `55${digitos}`;
  }

  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensagem)}`;
}
