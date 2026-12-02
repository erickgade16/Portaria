import React, { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { buscarCondominio, solicitarCadastro } from "../api";
import { Botao, Erro, cores, estilos, mascararTelefone, CampoSenha } from "../ui";
import { tipoUnidade } from "../unidade";
import { buscarCep, formatarCep } from "../cep";
import AcessoCard, { Rotulo } from "./AcessoCard";

export default function Cadastro({ voltar }) {
  const [cep, setCep] = useState("");
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [enderecoCond, setEnderecoCond] = useState("");
  const [numeroCond, setNumeroCond] = useState("");
  const [cidadeCond, setCidadeCond] = useState("");
  const [condominioNome, setCondominioNome] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [nome, setNome] = useState("");
  const [whatsApp, setWhatsApp] = useState("");
  const [email, setEmail] = useState("");
  const [bloco, setBloco] = useState("");
  const [apto, setApto] = useState("");
  const [tipo, setTipo] = useState(1);
  const [andar, setAndar] = useState("");
  const [lote, setLote] = useState("");
  const [ocupante, setOcupante] = useState("");
  const [nomeLoja, setNomeLoja] = useState("");
  const unidade = tipoUnidade(tipo);
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  // Mudou o endereço: precisa conferir o condomínio de novo.
  function alterarEndereco(setter) {
    return (valor) => {
      setter(valor);
      setCondominioNome("");
    };
  }

  // Digitou o CEP: preenche rua e cidade; falta só o número.
  async function aoDigitarCep(valor) {
    const formatado = formatarCep(valor);
    setCep(formatado);

    if (formatado.replace(/\D/g, "").length !== 8) return;

    setErro("");
    setBuscandoCep(true);

    try {
      const achado = await buscarCep(formatado);

      if (!achado) {
        setErro("CEP não encontrado.");
        return;
      }

      if (achado.endereco) setEnderecoCond(achado.endereco);
      if (achado.cidade) setCidadeCond(achado.cidade);
      setCondominioNome("");
    } catch {
      setErro("Não foi possível buscar o CEP. Preencha o endereço manualmente.");
    } finally {
      setBuscandoCep(false);
    }
  }

  async function procurarCondominio() {
    setErro("");

    if (!enderecoCond.trim() || !numeroCond.trim() || !cidadeCond.trim()) {
      setErro("Informe o endereço, o número e a cidade do condomínio.");
      return;
    }

    try {
      setBuscando(true);
      const achado = await buscarCondominio({
        endereco: enderecoCond.trim(),
        numero: numeroCond.trim(),
        cidade: cidadeCond.trim(),
      });
      setCondominioNome(achado.nome);
      setTipo(achado.tipoUnidade ?? 1);
    } catch (e) {
      setCondominioNome("");
      setErro(e.message);
    } finally {
      setBuscando(false);
    }
  }

  async function enviar() {
    setErro("");

    if (!condominioNome) return setErro("Confira o endereço do condomínio primeiro.");
    if (nome.trim().length < 3) return setErro("Informe seu nome completo.");
    if (mascararTelefone(whatsApp).replace(/\D/g, "").length < 10)
      return setErro("Informe um WhatsApp válido, com DDD.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setErro("Informe um e-mail válido.");
    if (!apto.trim()) return setErro(`Informe o número ${Number(tipo) === 1 ? "do apartamento" : Number(tipo) === 2 ? "da casa" : Number(tipo) === 3 ? "da sala" : "da loja"}.`);
    if (senha.length < 6)
      return setErro("A senha deve ter pelo menos 6 caracteres.");
    if (senha !== confirmar) return setErro("As senhas não conferem.");

    try {
      setCarregando(true);
      await solicitarCadastro({
        enderecoCondominio: enderecoCond.trim(),
        numeroCondominio: numeroCond.trim(),
        cidadeCondominio: cidadeCond.trim(),
        nome: nome.trim(),
        whatsApp,
        email: email.trim(),
        bloco: bloco.trim() || null,
        numeroApartamento: apto.trim(),
        andar: andar.trim() || null,
        lote: lote.trim() || null,
        ocupante: ocupante.trim() || null,
        nomeLoja: nomeLoja.trim() || null,
        senha,
      });
      setEnviado(true);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  if (enviado) {
    return (
      <AcessoCard titulo="Solicitação enviada" subtitulo="Falta pouco!">
        <View style={{ alignItems: "center", marginBottom: 20 }}>
          <Ionicons name="time" size={56} color={cores.aviso} />
          <Text style={{ color: cores.texto, marginTop: 12, textAlign: "center" }}>
            A portaria vai conferir o seu cadastro. Depois da aprovação você
            já pode entrar com o seu e-mail e a senha que escolheu.
          </Text>
        </View>
        <Botao titulo="Voltar ao login" onPress={voltar} />
      </AcessoCard>
    );
  }

  return (
    <AcessoCard
      titulo="Criar conta"
      subtitulo="Seu cadastro será conferido pela portaria antes de liberar o acesso."
    >
      <Erro texto={erro} />

      <Rotulo texto={buscandoCep ? "CEP (buscando endereço...)" : "CEP do condomínio"} />
      <TextInput
        style={estilos.input}
        keyboardType="numeric"
        placeholder="00000-000"
        placeholderTextColor={cores.suave}
        maxLength={9}
        value={cep}
        onChangeText={aoDigitarCep}
      />

      <Rotulo texto="Endereço do condomínio" />
      <TextInput
        style={estilos.input}
        placeholder="Rua, avenida..."
        placeholderTextColor={cores.suave}
        value={enderecoCond}
        onChangeText={alterarEndereco(setEnderecoCond)}
      />

      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Rotulo texto="Número" />
          <TextInput
            style={estilos.input}
            value={numeroCond}
            onChangeText={alterarEndereco(setNumeroCond)}
          />
        </View>
        <View style={{ flex: 2 }}>
          <Rotulo texto="Cidade" />
          <TextInput
            style={estilos.input}
            value={cidadeCond}
            onChangeText={alterarEndereco(setCidadeCond)}
          />
        </View>
      </View>

      {condominioNome ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: cores.okClaro,
            borderWidth: 1,
            borderColor: cores.bordaOk,
            borderRadius: 8,
            padding: 12,
            marginBottom: 16,
          }}
        >
          <Ionicons name="checkmark-circle" size={20} color={cores.ok} />
          <Text style={{ color: cores.ok, fontWeight: "600", marginLeft: 8, flex: 1 }}>
            Condomínio encontrado: {condominioNome}
          </Text>
        </View>
      ) : (
        <View style={{ marginBottom: 16 }}>
          <Botao
            titulo="Conferir endereço"
            icone="search"
            secundario
            onPress={procurarCondominio}
            carregando={buscando}
          />
        </View>
      )}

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

      <Rotulo texto="E-mail" />
      <TextInput
        style={estilos.input}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Rotulo texto={`${unidade.bloco} (opcional)`} />
          <TextInput style={estilos.input} value={bloco} onChangeText={setBloco} />
        </View>
        <View style={{ flex: 1 }}>
          <Rotulo texto={unidade.nome} />
          <TextInput style={estilos.input} value={apto} onChangeText={setApto} />
        </View>
      </View>

      {(Number(tipo) === 1 || Number(tipo) === 3) && (
        <>
          <Rotulo texto="Andar (opcional)" />
          <TextInput style={estilos.input} value={andar} onChangeText={setAndar} />
        </>
      )}

      {Number(tipo) === 2 && (
        <>
          <Rotulo texto="Lote (opcional)" />
          <TextInput style={estilos.input} value={lote} onChangeText={setLote} />
        </>
      )}

      {Number(tipo) === 3 && (
        <>
          <Rotulo texto="Empresa (opcional)" />
          <TextInput style={estilos.input} value={ocupante} onChangeText={setOcupante} />
        </>
      )}

      {Number(tipo) === 4 && (
        <>
          <Rotulo texto="Nome da loja (opcional)" />
          <TextInput style={estilos.input} value={nomeLoja} onChangeText={setNomeLoja} />
        </>
      )}

      <Rotulo texto="Senha" />
      <CampoSenha
        value={senha}
        onChangeText={setSenha}
      />

      <Rotulo texto="Confirmar senha" />
      <CampoSenha
        value={confirmar}
        onChangeText={setConfirmar}
      />

      <View style={{ marginTop: 4, gap: 10 }}>
        <Botao titulo="Enviar solicitação" onPress={enviar} carregando={carregando} />
        <Botao titulo="Voltar" secundario onPress={voltar} />
      </View>
    </AcessoCard>
  );
}
