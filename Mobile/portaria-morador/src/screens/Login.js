import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { entrar } from "../api";
import { Botao, Erro, cores, estilos } from "../ui";
import AcessoCard, { Rotulo } from "./AcessoCard";
import Cadastro from "./Cadastro";
import EsqueciSenha from "./EsqueciSenha";

export default function Login({ aoEntrar, aviso }) {
  const [tela, setTela] = useState("login");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  if (tela === "cadastro") {
    return <Cadastro voltar={() => setTela("login")} />;
  }

  if (tela === "esqueci") {
    return (
      <EsqueciSenha
        emailInicial={email}
        voltar={() => setTela("login")}
      />
    );
  }

  async function enviar() {
    setErro("");

    if (!email.trim() || !senha) {
      setErro("Informe e-mail e senha.");
      return;
    }

    try {
      setCarregando(true);
      const sessao = await entrar(email.trim(), senha);
      await aoEntrar(sessao, senha);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <AcessoCard
      titulo="GadePort App"
      subtitulo="Entre com seus dados para continuar."
    >
      {!!aviso && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: cores.avisoClaro,
            borderWidth: 1,
            borderColor: cores.bordaAviso,
            borderRadius: 8,
            padding: 12,
            marginBottom: 12,
          }}
        >
          <Ionicons name="time-outline" size={20} color={cores.aviso} />
          <Text
            style={{
              color: cores.aviso,
              fontWeight: "600",
              marginLeft: 8,
              flex: 1,
            }}
          >
            {aviso}
          </Text>
        </View>
      )}

      <Erro texto={erro} />

      <Rotulo texto="E-mail" />
      <TextInput
        style={estilos.input}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <Rotulo texto="Senha" />
      <TextInput
        style={estilos.input}
        secureTextEntry
        value={senha}
        onChangeText={setSenha}
        onSubmitEditing={enviar}
      />

      <Pressable onPress={() => setTela("esqueci")} style={{ marginBottom: 16 }}>
        <Text style={{ color: cores.primaria, fontWeight: "600" }}>
          Esqueci minha senha
        </Text>
      </Pressable>

      <Botao titulo="Entrar" onPress={enviar} carregando={carregando} />

      <View
        style={{
          marginTop: 22,
          paddingTop: 18,
          borderTopWidth: 1,
          borderTopColor: cores.borda,
          alignItems: "center",
        }}
      >
        <Text style={{ color: cores.suave, marginBottom: 10 }}>
          Ainda não tem cadastro?
        </Text>
        <Botao titulo="Criar conta" secundario onPress={() => setTela("cadastro")} />
      </View>
    </AcessoCard>
  );
}
