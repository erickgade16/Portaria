import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { entrar } from "../api";
import { Botao, cores, estilos } from "../ui";

export default function Login({ aoEntrar }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviar() {
    setErro("");

    if (!email.trim() || !senha) {
      setErro("Informe e-mail e senha.");
      return;
    }

    try {
      setCarregando(true);
      const sessao = await entrar(email.trim(), senha);
      await aoEntrar(sessao);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        padding: 24,
        backgroundColor: cores.fundo,
      }}
    >
      <Text style={{ fontSize: 26, fontWeight: "800", color: cores.texto }}>
        Portaria
      </Text>
      <Text style={{ color: cores.suave, marginBottom: 24 }}>
        Acesso do morador
      </Text>

      <TextInput
        style={estilos.input}
        placeholder="E-mail"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={estilos.input}
        placeholder="Senha"
        secureTextEntry
        value={senha}
        onChangeText={setSenha}
        onSubmitEditing={enviar}
      />

      {!!erro && (
        <Text style={{ color: cores.erro, marginBottom: 12 }}>{erro}</Text>
      )}

      <Botao titulo="Entrar" onPress={enviar} carregando={carregando} />
    </View>
  );
}
