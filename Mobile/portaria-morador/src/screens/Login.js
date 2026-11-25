import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { entrar } from "../api";
import { Botao, Erro, cores, estilos } from "../ui";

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
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: cores.fundo }}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 16,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            width: "100%",
            maxWidth: 400,
            alignSelf: "center",
            backgroundColor: "#fff",
            borderWidth: 1,
            borderColor: cores.borda,
            borderRadius: 12,
            padding: 28,
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 8,
              backgroundColor: cores.primaria,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>
              P
            </Text>
          </View>

          <Text style={{ fontSize: 24, fontWeight: "700", color: cores.texto }}>
            Portaria
          </Text>
          <Text style={{ color: cores.suave, marginTop: 6, marginBottom: 22 }}>
            Entre com seus dados para continuar.
          </Text>

          <Erro texto={erro} />

          <Text style={{ color: "#475569", fontSize: 13, marginBottom: 6 }}>
            E-mail
          </Text>
          <TextInput
            style={estilos.input}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={{ color: "#475569", fontSize: 13, marginBottom: 6 }}>
            Senha
          </Text>
          <TextInput
            style={estilos.input}
            secureTextEntry
            value={senha}
            onChangeText={setSenha}
            onSubmitEditing={enviar}
          />

          <View style={{ marginTop: 4 }}>
            <Botao titulo="Entrar" onPress={enviar} carregando={carregando} />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
