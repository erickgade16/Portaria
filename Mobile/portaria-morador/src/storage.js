import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

// Web: localStorage. Celular: armazenamento seguro do aparelho.
const CHAVE = "portaria_morador";

export async function salvarSessao(sessao) {
  const texto = JSON.stringify(sessao);

  if (Platform.OS === "web") {
    localStorage.setItem(CHAVE, texto);
    return;
  }

  await SecureStore.setItemAsync(CHAVE, texto);
}

export async function lerSessao() {
  try {
    const texto =
      Platform.OS === "web"
        ? localStorage.getItem(CHAVE)
        : await SecureStore.getItemAsync(CHAVE);

    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

export async function limparSessao() {
  if (Platform.OS === "web") {
    localStorage.removeItem(CHAVE);
    return;
  }

  await SecureStore.deleteItemAsync(CHAVE);
}

// Tema escolhido pelo morador ("claro" ou "escuro").
const CHAVE_TEMA = "portaria_tema";

export async function salvarTema(tema) {
  try {
    if (Platform.OS === "web") {
      localStorage.setItem(CHAVE_TEMA, tema);
      return;
    }

    await SecureStore.setItemAsync(CHAVE_TEMA, tema);
  } catch {
    // sem armazenamento: o tema vale só até fechar o app
  }
}

export async function lerTema() {
  try {
    const valor =
      Platform.OS === "web"
        ? localStorage.getItem(CHAVE_TEMA)
        : await SecureStore.getItemAsync(CHAVE_TEMA);

    return valor === "escuro" ? "escuro" : "claro";
  } catch {
    return "claro";
  }
}
