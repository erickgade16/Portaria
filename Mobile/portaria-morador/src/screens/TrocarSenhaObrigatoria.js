import React, { useState } from "react";
import { Pressable, Text, TextInput } from "react-native";
import { alterarSenha } from "../api";
import { Botao, Erro, cores, estilos } from "../ui";
import AcessoCard, { Rotulo } from "./AcessoCard";

// Primeiro acesso: a portaria definiu a senha do morador, então ele cria a
// própria senha antes de usar o aplicativo.
export default function TrocarSenhaObrigatoria({
  senhaProvisoria,
  aoConcluir,
  sair,
}) {
  // Sem a senha provisória em memória (app reaberto), pede de novo.
  const [senhaAtual, setSenhaAtual] = useState(senhaProvisoria || "");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    setErro("");

    if (!senhaAtual) return setErro("Informe a senha provisória.");
    if (novaSenha.length < 6)
      return setErro("A nova senha deve ter pelo menos 6 caracteres.");
    if (novaSenha !== confirmar) return setErro("As senhas não conferem.");
    if (novaSenha === senhaAtual)
      return setErro("Escolha uma senha diferente da senha provisória.");

    try {
      setSalvando(true);
      await alterarSenha({ senhaAtual, novaSenha });
      await aoConcluir();
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <AcessoCard
      titulo="Crie sua senha"
      subtitulo="A portaria definiu uma senha provisória para você. Escolha uma senha só sua para continuar."
    >
      <Erro texto={erro} />

      {!senhaProvisoria && (
        <>
          <Rotulo texto="Senha provisória" />
          <TextInput
            style={estilos.input}
            secureTextEntry
            value={senhaAtual}
            onChangeText={setSenhaAtual}
          />
        </>
      )}

      <Rotulo texto="Nova senha" />
      <TextInput
        style={estilos.input}
        secureTextEntry
        value={novaSenha}
        onChangeText={setNovaSenha}
      />

      <Rotulo texto="Confirmar nova senha" />
      <TextInput
        style={estilos.input}
        secureTextEntry
        value={confirmar}
        onChangeText={setConfirmar}
        onSubmitEditing={salvar}
      />

      <Botao titulo="Salvar e continuar" onPress={salvar} carregando={salvando} />

      <Pressable onPress={sair} style={{ marginTop: 16, alignItems: "center" }}>
        <Text style={{ color: cores.suave, fontWeight: "600" }}>Sair</Text>
      </Pressable>
    </AcessoCard>
  );
}
