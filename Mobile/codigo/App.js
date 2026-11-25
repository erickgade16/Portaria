import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StatusBar,
  Text,
  View,
} from "react-native";
import { definirAoExpirar, definirToken } from "./src/api";
import { limparSessao, lerSessao, salvarSessao } from "./src/storage";
import { cores } from "./src/ui";
import Login from "./src/screens/Login";
import Encomendas from "./src/screens/Encomendas";
import Autorizacoes from "./src/screens/Autorizacoes";
import Avisos from "./src/screens/Avisos";

const ABAS = [
  { id: "encomendas", titulo: "Encomendas" },
  { id: "autorizacoes", titulo: "Visitas" },
  { id: "avisos", titulo: "Avisos" },
];

export default function App() {
  const [sessao, setSessao] = useState(null);
  const [iniciando, setIniciando] = useState(true);
  const [aba, setAba] = useState("encomendas");

  async function sair() {
    definirToken(null);
    await limparSessao();
    setSessao(null);
  }

  useEffect(() => {
    definirAoExpirar(sair);

    (async () => {
      const salva = await lerSessao();

      if (salva?.token) {
        definirToken(salva.token);
        setSessao(salva);
      }

      setIniciando(false);
    })();
  }, []);

  async function aoEntrar(nova) {
    definirToken(nova.token);
    await salvarSessao(nova);
    setAba("encomendas");
    setSessao(nova);
  }

  if (iniciando) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!sessao) {
    return <Login aoEntrar={aoEntrar} />;
  }

  const apto = [
    sessao.bloco ? `Bloco ${sessao.bloco}` : null,
    sessao.numeroApartamento ? `Apto ${sessao.numeroApartamento}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: cores.fundo,
        paddingTop: StatusBar.currentHeight || 0,
      }}
    >
      <View
        style={{
          backgroundColor: cores.primaria,
          padding: 16,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <View>
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 17 }}>
            Olá, {sessao.nome}
          </Text>
          <Text style={{ color: "#DBEAFE", fontSize: 13 }}>
            {[sessao.nomeCondominio, apto].filter(Boolean).join(" · ")}
          </Text>
        </View>
        <Pressable onPress={sair}>
          <Text style={{ color: "#fff", fontWeight: "600" }}>Sair</Text>
        </Pressable>
      </View>

      <View style={{ flex: 1 }}>
        {aba === "encomendas" && <Encomendas />}
        {aba === "autorizacoes" && <Autorizacoes sessao={sessao} />}
        {aba === "avisos" && <Avisos />}
      </View>

      <View
        style={{
          flexDirection: "row",
          backgroundColor: "#fff",
          borderTopWidth: 1,
          borderTopColor: cores.borda,
        }}
      >
        {ABAS.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => setAba(a.id)}
            style={{ flex: 1, alignItems: "center", paddingVertical: 14 }}
          >
            <Text
              style={{
                fontWeight: aba === a.id ? "700" : "400",
                color: aba === a.id ? cores.primaria : cores.suave,
              }}
            >
              {a.titulo}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}
