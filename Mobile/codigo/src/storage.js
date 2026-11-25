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
