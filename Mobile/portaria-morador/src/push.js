import { Platform } from "react-native";
import Constants from "expo-constants";
import { registrarPush, removerPush } from "./api";

// Notificações push (Expo). Tudo aqui é "melhor esforço": se o aparelho não
// suportar (navegador, emulador, Expo Go no Android), o app segue normal e
// os avisos continuam aparecendo na aba Avisos.
let Notificacoes = null;
let tokenAtual = null;

function carregar() {
  if (Notificacoes || Platform.OS === "web") return Notificacoes;

  try {
    Notificacoes = require("expo-notifications");

    // Com o app aberto, mostra o aviso em vez de ignorar.
    Notificacoes.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    Notificacoes = null;
  }

  return Notificacoes;
}

export async function ativarPush() {
  const N = carregar();

  if (!N) return;

  try {
    if (Platform.OS === "android") {
      await N.setNotificationChannelAsync("default", {
        name: "Avisos da portaria",
        importance: N.AndroidImportance.MAX,
      });
    }

    let { status } = await N.getPermissionsAsync();

    if (status !== "granted") {
      ({ status } = await N.requestPermissionsAsync());
    }

    if (status !== "granted") return;

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    const resposta = await N.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );

    tokenAtual = resposta.data;

    await registrarPush(tokenAtual);
  } catch (e) {
    console.log("Notificações indisponíveis neste aparelho:", e?.message);
  }
}

export async function desativarPush() {
  if (!tokenAtual) return;

  try {
    await removerPush(tokenAtual);
  } catch {
    // Sem rede ou sessão vencida: o token passa para a próxima conta que entrar.
  }

  tokenAtual = null;
}

// Toque na notificação -> abre a aba indicada em "data.aba".
export function ouvirToque(abrirAba) {
  const N = carregar();

  if (!N) return undefined;

  const abrir = (resposta) => {
    const aba = resposta?.notification?.request?.content?.data?.aba;

    if (aba) abrirAba(aba);
  };

  const inscricao = N.addNotificationResponseReceivedListener(abrir);

  // App que estava fechado e foi aberto pela notificação.
  Promise.resolve(N.getLastNotificationResponseAsync?.())
    .then(abrir)
    .catch(() => {});

  return () => inscricao.remove();
}
