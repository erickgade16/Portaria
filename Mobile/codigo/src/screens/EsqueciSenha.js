import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { redefinirSenha } from "../api";
import { Botao, Erro, cores, estilos, mascararTelefone } from "../ui";
import AcessoCard, { Rotulo } from "./AcessoCard";

export default function EsqueciSenha({ emailInicial, voltar }) {
  const [email, setEmail] = useState(emailInicial || "");
  const [whatsApp, setWhatsApp] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [feito, setFeito] = useState(false);

  async function enviar() {
    setErro("");

    if (!email.trim() || !whatsApp) {
      setErro("Informe o e-mail e o WhatsApp do seu cadastro.");
      return;
    }

    if (senha.length < 6) {
      setErro("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (senha !== confirmar) {
      setErro("As senhas não conferem.");
      return;
    }

    try {
      setCarregando(true);
      await redefinirSenha({
        email: email.trim(),
        whatsApp,
        novaSenha: senha,
      });
      setFeito(true);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  if (feito) {
    return (
      <AcessoCard titulo="Senha alterada" subtitulo="Tudo certo!">
        <View style={{ alignItems: "center", marginBottom: 20 }}>
          <Ionicons name="checkmark-circle" size={56} color="#16A34A" />
          <Text style={{ color: cores.texto, marginTop: 12, textAlign: "center" }}>
            Sua senha foi redefinida. Entre com a nova senha.
          </Text>
        </View>
        <Botao titulo="Ir para o login" onPress={voltar} />
      </AcessoCard>
    );
  }

  return (
    <AcessoCard
      titulo="Esqueci minha senha"
      subtitulo="Confirme seus dados e escolha uma nova senha."
    >
      <Erro texto={erro} />

      <Rotulo texto="E-mail do cadastro" />
      <TextInput
        style={estilos.input}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <Rotulo texto="WhatsApp do cadastro" />
      <TextInput
        style={estilos.input}
        keyboardType="phone-pad"
        placeholder="(11) 91234-5678"
        placeholderTextColor={cores.suave}
        value={whatsApp}
        onChangeText={(v) => setWhatsApp(mascararTelefone(v))}
      />

      <Rotulo texto="Nova senha" />
      <TextInput
        style={estilos.input}
        secureTextEntry
        value={senha}
        onChangeText={setSenha}
      />

      <Rotulo texto="Confirmar nova senha" />
      <TextInput
        style={estilos.input}
        secureTextEntry
        value={confirmar}
        onChangeText={setConfirmar}
        onSubmitEditing={enviar}
      />

      <View style={{ marginTop: 4, gap: 10 }}>
        <Botao titulo="Redefinir senha" onPress={enviar} carregando={carregando} />
        <Botao titulo="Voltar" secundario onPress={voltar} />
      </View>
    </AcessoCard>
  );
}
