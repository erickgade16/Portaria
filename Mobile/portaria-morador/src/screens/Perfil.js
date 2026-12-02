import React, { useEffect, useState } from "react";
import { tipoUnidade } from "../unidade";
import { ScrollView, Switch, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { alterarEmail, alterarSenha, atualizarDados, buscarPerfil } from "../api";
import {
  Botao,
  Erro,
  Linha,
  cores,
  estilos,
  formatarHora,
  formatarTelefone,
  mascararTelefone,
} from "../ui";
import { Rotulo } from "./AcessoCard";

function iniciais(nome) {
  return (nome || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export default function Perfil({ sessao, sair, tema, alternarTema }) {
  const [perfil, setPerfil] = useState(null);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  // null | "dados" | "senha" | "email"
  const [modo, setModo] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const [nome, setNome] = useState("");
  const [whatsApp, setWhatsApp] = useState("");

  const [novoEmail, setNovoEmail] = useState("");
  const [senhaEmail, setSenhaEmail] = useState("");

  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");

  useEffect(() => {
    buscarPerfil()
      .then(setPerfil)
      .catch((e) => setErro(e.message));
  }, []);

  function abrir(novoModo) {
    setErro("");
    setSucesso("");

    if (novoModo === "dados") {
      setNome(perfil?.nome || sessao.nome || "");
      setWhatsApp(mascararTelefone(perfil?.whatsApp));
    } else if (novoModo === "email") {
      setNovoEmail("");
      setSenhaEmail("");
    } else {
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmar("");
    }

    setModo(novoModo);
  }

  function cancelar() {
    setErro("");
    setModo(null);
  }

  async function salvarDados() {
    setErro("");

    if (nome.trim().length < 3) return setErro("Informe seu nome completo.");
    if (whatsApp.replace(/\D/g, "").length < 10)
      return setErro("Informe um WhatsApp válido, com DDD.");

    try {
      setSalvando(true);
      const atualizado = await atualizarDados({
        nome: nome.trim(),
        whatsApp,
      });
      setPerfil(atualizado);
      setModo(null);
      setSucesso("Dados atualizados.");
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function salvarEmail() {
    setErro("");

    const email = novoEmail.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return setErro("Informe um e-mail válido.");
    if (email === (perfil?.email || "").toLowerCase())
      return setErro("O novo e-mail é igual ao atual.");
    if (!senhaEmail) return setErro("Informe a senha atual para confirmar.");

    try {
      setSalvando(true);
      const atualizado = await alterarEmail({
        novoEmail: email,
        senhaAtual: senhaEmail,
      });
      setPerfil(atualizado);
      setModo(null);
      setSucesso("E-mail de login alterado. Use o novo e-mail na próxima vez que entrar.");
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function salvarSenha() {
    setErro("");

    if (!senhaAtual) return setErro("Informe a senha atual.");
    if (novaSenha.length < 6)
      return setErro("A nova senha deve ter pelo menos 6 caracteres.");
    if (novaSenha !== confirmar) return setErro("As senhas não conferem.");
    if (novaSenha === senhaAtual)
      return setErro("A nova senha deve ser diferente da atual.");

    try {
      setSalvando(true);
      await alterarSenha({ senhaAtual, novaSenha });
      setModo(null);
      setSucesso("Senha alterada.");
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  const horario =
    perfil?.horarioAbertura && perfil?.horarioFechamento
      ? `${formatarHora(perfil.horarioAbertura)} às ${formatarHora(perfil.horarioFechamento)}`
      : "";

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      keyboardShouldPersistTaps="handled"
    >
      {modo === null && <Erro texto={erro} />}

      {!!sucesso && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: cores.okClaro,
            borderWidth: 1,
            borderColor: cores.bordaOk,
            borderRadius: 8,
            padding: 12,
            marginBottom: 12,
          }}
        >
          <Ionicons name="checkmark-circle" size={20} color={cores.ok} />
          <Text style={{ color: cores.ok, fontWeight: "600", marginLeft: 8 }}>
            {sucesso}
          </Text>
        </View>
      )}

      <View style={[estilos.card, { alignItems: "center" }]}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 16,
            backgroundColor: cores.primaria,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 12,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 26, fontWeight: "700" }}>
            {iniciais(perfil?.nome || sessao.nome)}
          </Text>
        </View>
        <Text style={[estilos.titulo, { fontSize: 20 }]}>
          {perfil?.nome || sessao.nome}
        </Text>
        <Text style={estilos.suave}>Morador</Text>
      </View>

      {modo === "dados" ? (
        <View style={estilos.card}>
          <Text style={[estilos.titulo, { marginBottom: 12 }]}>Editar dados</Text>

          <Rotulo texto="Nome completo" />
          <TextInput style={estilos.input} value={nome} onChangeText={setNome} />

          <Rotulo texto="WhatsApp" />
          <TextInput
            style={estilos.input}
            keyboardType="phone-pad"
            placeholder="(11) 91234-5678"
            placeholderTextColor={cores.suave}
            value={whatsApp}
            onChangeText={(v) => setWhatsApp(mascararTelefone(v))}
          />

          <Text style={[estilos.suave, { marginBottom: 12 }]}>
            O condomínio e o apartamento só a portaria pode alterar.
          </Text>

          <Erro texto={erro} />

          <View style={{ gap: 10 }}>
            <Botao titulo="Salvar" onPress={salvarDados} carregando={salvando} />
            <Botao titulo="Cancelar" secundario onPress={cancelar} />
          </View>
        </View>
      ) : (
        <View style={estilos.card}>
          <Text style={[estilos.titulo, { marginBottom: 4 }]}>Meus dados</Text>
          <Linha rotulo="E-mail de login" valor={perfil?.email} />
          <Linha rotulo="WhatsApp" valor={formatarTelefone(perfil?.whatsApp)} />
          <Linha rotulo="Condomínio" valor={perfil?.nomeCondominio} />
          <Linha rotulo={tipoUnidade(perfil?.tipoUnidade).bloco} valor={perfil?.bloco} />
          <Linha
            rotulo={tipoUnidade(perfil?.tipoUnidade).nome}
            valor={perfil?.numeroApartamento}
          />

          {modo === null && !!perfil && (
            <View style={{ marginTop: 12 }}>
              <Botao
                titulo="Editar dados"
                icone="create-outline"
                secundario
                onPress={() => abrir("dados")}
              />
            </View>
          )}
        </View>
      )}

      {modo === "email" && (
        <View style={estilos.card}>
          <Text style={[estilos.titulo, { marginBottom: 12 }]}>
            Alterar e-mail de login
          </Text>

          <Rotulo texto="Novo e-mail" />
          <TextInput
            style={estilos.input}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="seu@email.com"
            placeholderTextColor={cores.suave}
            value={novoEmail}
            onChangeText={setNovoEmail}
          />

          <Rotulo texto="Senha atual" />
          <TextInput
            style={estilos.input}
            secureTextEntry
            value={senhaEmail}
            onChangeText={setSenhaEmail}
          />

          <Erro texto={erro} />

          <View style={{ gap: 10, marginTop: 4 }}>
            <Botao titulo="Salvar e-mail" onPress={salvarEmail} carregando={salvando} />
            <Botao titulo="Cancelar" secundario onPress={cancelar} />
          </View>
        </View>
      )}

      {modo === "senha" && (
        <View style={estilos.card}>
          <Text style={[estilos.titulo, { marginBottom: 12 }]}>Alterar senha</Text>

          <Rotulo texto="Senha atual" />
          <TextInput
            style={estilos.input}
            secureTextEntry
            value={senhaAtual}
            onChangeText={setSenhaAtual}
          />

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
          />

          <Erro texto={erro} />

          <View style={{ gap: 10, marginTop: 4 }}>
            <Botao titulo="Salvar senha" onPress={salvarSenha} carregando={salvando} />
            <Botao titulo="Cancelar" secundario onPress={cancelar} />
          </View>
        </View>
      )}

      <View
        style={[estilos.card, { flexDirection: "row", alignItems: "center" }]}
      >
        <Ionicons
          name={tema === "escuro" ? "moon" : "moon-outline"}
          size={20}
          color={cores.suave}
          style={{ marginRight: 12 }}
        />
        <Text style={[estilos.titulo, { flex: 1 }]}>Modo escuro</Text>
        <Switch
          value={tema === "escuro"}
          onValueChange={alternarTema}
          trackColor={{ true: cores.primaria }}
        />
      </View>

      {!!horario && (
        <View style={estilos.card}>
          <Text style={[estilos.titulo, { marginBottom: 4 }]}>Portaria</Text>
          <Linha rotulo="Funcionamento" valor={horario} />
        </View>
      )}

      <View style={{ gap: 10 }}>
        {modo === null && (
          <Botao
            titulo="Alterar e-mail de login"
            icone="mail-outline"
            secundario
            onPress={() => abrir("email")}
          />
        )}
        {modo === null && (
          <Botao
            titulo="Alterar senha"
            icone="lock-closed-outline"
            secundario
            onPress={() => abrir("senha")}
          />
        )}
        <Botao titulo="Sair" icone="log-out-outline" secundario perigo onPress={sair} />
      </View>
    </ScrollView>
  );
}
