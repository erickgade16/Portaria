import { Platform } from "react-native";

// No navegador (teste no PC) usa o mesmo endereço do front web.
// No celular, "localhost" é o próprio celular: troque pelo endereço
// que o celular consegue acessar (ex.: URL do ngrok apontando para a API).
const URL_CELULAR = "https://aside-bobtail-engine.ngrok-free.dev/api";

export const API_URL =
  Platform.OS === "web" ? "https://localhost:7232/api" : URL_CELULAR;
