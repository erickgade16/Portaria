import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StatusBar,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { definirAoExpirar, definirToken } from "./src/api";
import { limparSessao, lerSessao, salvarSessao } from "./src/storage";
import { cores } from "./src/ui";
import Login from "./src/screens/Login";
import Encomendas from "./src/screens/Encomendas";
import Autorizacoes from "./src/screens/Autorizacoes";
import Avisos from "./src/screens/Avisos";

const ABAS = [
  { id: "encomendas", titulo: "Encomendas", icone: "cube", pagina: "Encomendas", descricao: "Acompanhe o que chegou para o seu apartamento." },
  { id: "autorizacoes", titulo: "Visitas", icone: "people", pagina: "Autorização de entrada", descricao: "Avise a portaria de quem vai chegar." },
  { id: "avisos", titulo: "Avisos", icone: "notifications", pagina: "Avisos", descricao: "Recados da portaria e comunicados do condomínio." },
];

function iniciais(nome) {
  return (nome || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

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
        <ActivityIndicator color={cores.primaria} />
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
    <View style={{ flex: 1, backgroundColor: cores.fundo }}>
      <StatusBar barStyle="light-content" />

      <View
        style={{
          backgroundColor: cores.menu,
          paddingTop: (StatusBar.currentHeight || 0) + 14,
          paddingHorizontal: 16,
          paddingBottom: 14,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              backgroundColor: cores.primaria,
              alignItems: "center",
              justifyContent: "center",
              marginRight: 12,
            }}
          >
            <Ionicons name="business" size={22} color="#fff" />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>
              Portaria
            </Text>
            <Text style={{ color: "#94A3B8", fontSize: 12 }}>
              {[sessao.nomeCondominio, apto].filter(Boolean).join(" · ")}
            </Text>
          </View>

          <Pressable
            onPress={sair}
            style={{ flexDirection: "row", alignItems: "center" }}
          >
            <Text style={{ color: "#94A3B8", marginRight: 6, fontSize: 13 }}>
              {sessao.nome.split(" ")[0]}
            </Text>
            <Ionicons name="log-out-outline" size={20} color="#94A3B8" />
          </Pressable>
        </View>
      </View>

      <View
        style={{
          width: "100%",
          maxWidth: 720,
          alignSelf: "center",
          paddingHorizontal: 16,
          paddingTop: 20,
        }}
      >
        <Text style={{ fontSize: 24, fontWeight: "700", color: cores.texto }}>
          {ABAS.find((a) => a.id === aba).pagina}
        </Text>
        <Text style={{ color: cores.suave, marginTop: 2 }}>
          {ABAS.find((a) => a.id === aba).descricao}
        </Text>
      </View>

      <View style={{ flex: 1, width: "100%", maxWidth: 720, alignSelf: "center" }}>
        {aba === "encomendas" && <Encomendas />}
        {aba === "autorizacoes" && <Autorizacoes sessao={sessao} />}
        {aba === "avisos" && <Avisos />}
      </View>

      <View style={{ backgroundColor: "#fff", paddingBottom: Platform.OS === "ios" ? 20 : 0 }}>
        <View
          style={{
            flexDirection: "row",
            paddingVertical: 8,
            borderTopWidth: 1,
            borderTopColor: cores.borda,
          }}
        >
          {ABAS.map((a) => {
            const ativa = aba === a.id;

            return (
              <Pressable
                key={a.id}
                onPress={() => setAba(a.id)}
                style={{ flex: 1, alignItems: "center", paddingVertical: 4 }}
              >
                <View
                  style={{
                    paddingHorizontal: 18,
                    paddingVertical: 5,
                    borderRadius: 8,
                    backgroundColor: ativa ? cores.primariaClara : "transparent",
                  }}
                >
                  <Ionicons
                    name={ativa ? a.icone : `${a.icone}-outline`}
                    size={22}
                    color={ativa ? cores.primaria : cores.suave}
                  />
                </View>
                <Text
                  style={{
                    fontSize: 12,
                    marginTop: 2,
                    fontWeight: ativa ? "700" : "500",
                    color: ativa ? cores.primaria : cores.suave,
                  }}
                >
                  {a.titulo}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
