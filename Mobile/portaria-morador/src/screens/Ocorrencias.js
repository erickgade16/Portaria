import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import {
  buscarFotoOcorrencia,
  buscarOcorrencias,
  criarOcorrencia,
} from "../api";
import {
  Botao,
  Erro,
  Falha,
  IconeRedondo,
  Selo,
  Vazio,
  cores,
  estilos,
  formatarData,
} from "../ui";

const SITUACAO = {
  Aberta: { cor: cores.erro, fundo: cores.erroClaro, icone: "alert-circle" },
  "Em andamento": { cor: cores.aviso, fundo: cores.avisoClaro, icone: "construct" },
  Resolvida: { cor: cores.ok, fundo: cores.okClaro, icone: "checkmark-circle" },
};

function Cartao({ item }) {
  const s = SITUACAO[item.situacao] || SITUACAO.Aberta;
  const [foto, setFoto] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function alternarFoto() {
    if (foto) return setFoto(null);

    try {
      setErro("");
      setCarregando(true);

      const f = await buscarFotoOcorrencia(item.id);

      setFoto(`data:${f.tipo};base64,${f.base64}`);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <View style={estilos.card}>
      <View style={estilos.linha}>
        <IconeRedondo nome={s.icone} cor={s.cor} fundo={s.fundo} />
        <View style={{ flex: 1 }}>
          <Text style={estilos.titulo}>{item.titulo}</Text>
          <Text style={estilos.suave}>{formatarData(item.dataRegistro)}</Text>
        </View>
        <Selo texto={item.situacao} cor={s.cor} fundo={s.fundo} />
      </View>

      <Text style={{ color: cores.texto, marginTop: 10 }}>{item.descricao}</Text>

      {!!item.resposta && (
        <View
          style={{
            marginTop: 10,
            padding: 10,
            borderRadius: 8,
            backgroundColor: cores.primariaClara,
          }}
        >
          <Text style={{ color: cores.primaria, fontWeight: "700", fontSize: 12 }}>
            Resposta da portaria
          </Text>
          <Text style={{ color: cores.texto, marginTop: 2 }}>{item.resposta}</Text>
        </View>
      )}

      {item.temFoto && (
        <View style={{ marginTop: 10 }}>
          <Pressable onPress={alternarFoto} style={{ flexDirection: "row", alignItems: "center" }}>
            <Ionicons name="image-outline" size={18} color={cores.primaria} />
            <Text style={{ color: cores.primaria, fontWeight: "600", marginLeft: 6 }}>
              {carregando ? "Carregando..." : foto ? "Ocultar foto" : "Ver foto"}
            </Text>
          </Pressable>

          {!!erro && <Text style={{ color: cores.erro, marginTop: 4 }}>{erro}</Text>}

          {!!foto && (
            <Image
              source={{ uri: foto }}
              resizeMode="cover"
              style={{ width: "100%", height: 220, borderRadius: 8, marginTop: 8 }}
            />
          )}
        </View>
      )}
    </View>
  );
}

export default function Ocorrencias() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [aberto, setAberto] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [foto, setFoto] = useState(null); // { uri, base64 }
  const [erroForm, setErroForm] = useState("");
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setErro("");
      setItens(await buscarOcorrencias());
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function abrir() {
    setTitulo("");
    setDescricao("");
    setFoto(null);
    setErroForm("");
    setAberto(true);
  }

  async function escolherFoto(camera) {
    try {
      const permissao = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissao.granted) {
        Alert.alert(
          "Permissão necessária",
          camera
            ? "Permita o uso da câmera para tirar a foto."
            : "Permita o acesso às fotos para escolher uma imagem."
        );
        return;
      }

      const opcoes = {
        mediaTypes: ["images"],
        quality: 0.4,
        base64: true,
      };

      const resultado = camera
        ? await ImagePicker.launchCameraAsync(opcoes)
        : await ImagePicker.launchImageLibraryAsync(opcoes);

      if (resultado.canceled) return;

      const a = resultado.assets[0];

      setFoto({ uri: a.uri, base64: a.base64 });
    } catch (e) {
      setErroForm("Não foi possível abrir a foto.");
    }
  }

  async function salvar() {
    setErroForm("");

    if (titulo.trim().length < 3) return setErroForm("Informe um título.");
    if (descricao.trim().length < 5) return setErroForm("Descreva o problema.");

    try {
      setSalvando(true);
      await criarOcorrencia({
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        fotoBase64: foto?.base64 || null,
      });
      setAberto(false);
      await carregar();
    } catch (e) {
      setErroForm(e.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        data={itens}
        keyExtractor={(i) => String(i.id)}
        refreshControl={
          <RefreshControl refreshing={carregando} onRefresh={carregar} />
        }
        ListHeaderComponent={<Falha texto={erro} aoTentar={carregar} />}
        ListEmptyComponent={
          carregando || erro ? null : (
            <Vazio
              icone="construct-outline"
              texto="Viu uma lâmpada queimada, vazamento ou outro problema? Registre aqui com uma foto."
            />
          )
        }
        renderItem={({ item }) => <Cartao item={item} />}
      />

      <Pressable
        onPress={abrir}
        style={({ pressed }) => ({
          position: "absolute",
          right: 20,
          bottom: 20,
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: cores.primaria,
          paddingHorizontal: 20,
          paddingVertical: 15,
          borderRadius: 8,
          opacity: pressed ? 0.85 : 1,
          elevation: 4,
        })}
      >
        <Ionicons name="add" size={22} color="#fff" />
        <Text style={{ color: "#fff", fontWeight: "700", marginLeft: 6 }}>
          Registrar problema
        </Text>
      </Pressable>

      <Modal
        visible={aberto}
        transparent
        animationType="slide"
        onRequestClose={() => setAberto(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "rgba(15,23,42,0.45)",
          }}
        >
          <Pressable style={{ flex: 1 }} onPress={() => setAberto(false)} />

          <View
            style={{
              backgroundColor: cores.card,
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              padding: 22,
              maxHeight: "92%",
              width: "100%",
              maxWidth: 560,
              alignSelf: "center",
            }}
          >
            <View style={[estilos.linha, { marginBottom: 16 }]}>
              <Text style={[estilos.titulo, { flex: 1, fontSize: 20 }]}>
                Registrar problema
              </Text>
              <Pressable onPress={() => setAberto(false)}>
                <Ionicons name="close" size={24} color={cores.suave} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <Erro texto={erroForm} />

              <TextInput
                style={estilos.input}
                placeholder="Título (ex.: Lâmpada queimada no corredor)"
                placeholderTextColor={cores.suave}
                value={titulo}
                onChangeText={setTitulo}
                maxLength={100}
              />

              <TextInput
                style={[estilos.input, { minHeight: 90, textAlignVertical: "top" }]}
                placeholder="Descreva o problema e onde ele está"
                placeholderTextColor={cores.suave}
                value={descricao}
                onChangeText={setDescricao}
                multiline
                maxLength={1000}
              />

              {foto ? (
                <View style={{ marginBottom: 12 }}>
                  <Image
                    source={{ uri: foto.uri }}
                    resizeMode="cover"
                    style={{ width: "100%", height: 200, borderRadius: 8 }}
                  />
                  <Pressable
                    onPress={() => setFoto(null)}
                    style={{ marginTop: 8, alignSelf: "flex-start" }}
                  >
                    <Text style={{ color: cores.erro, fontWeight: "600" }}>
                      Remover foto
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Botao
                      titulo="Tirar foto"
                      icone="camera-outline"
                      secundario
                      onPress={() => escolherFoto(true)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Botao
                      titulo="Galeria"
                      icone="images-outline"
                      secundario
                      onPress={() => escolherFoto(false)}
                    />
                  </View>
                </View>
              )}

              <Botao
                titulo="Enviar para a portaria"
                icone="send"
                onPress={salvar}
                carregando={salvando}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
