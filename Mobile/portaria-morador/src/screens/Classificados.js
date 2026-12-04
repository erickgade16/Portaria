import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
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
  buscarAnuncios,
  buscarFotoAnuncio,
  buscarMeusAnuncios,
  buscarPerfil,
  criarAnuncio,
  editarAnuncio,
  marcarAnuncioVendido,
  removerAnuncio,
} from "../api";
import {
  Botao,
  Erro,
  Falha,
  Selo,
  Vazio,
  cores,
  estilos,
  mascararTelefone,
} from "../ui";

const SITUACAO = {
  Aprovado: { texto: "Publicado", cor: cores.ok, fundo: cores.okClaro },
  Vendido: { texto: "Vendido", cor: cores.suave, fundo: cores.neutroClaro },
};

const normalizar = (t) =>
  String(t || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

function formatarPreco(valor) {
  if (valor == null) return "A combinar";

  const [inteiro, centavos] = Number(valor).toFixed(2).split(".");

  return `R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${centavos}`;
}

// Máscara de dinheiro: digita 9000 e vira "90,00".
function mascararPreco(texto) {
  const digitos = String(texto || "").replace(/\D/g, "").replace(/^0+/, "");

  if (!digitos) return "";

  const cent = digitos.padStart(3, "0");
  const inteiro = cent.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return `${inteiro},${cent.slice(-2)}`;
}

// "1.250,50" -> 1250.5 ; vazio -> null ; inválido -> NaN
function lerPreco(texto) {
  const limpo = String(texto || "").trim();

  if (!limpo) return null;

  return Number(limpo.replace(/\./g, "").replace(",", "."));
}

// Guarda as fotos já baixadas para não buscar de novo ao rolar a lista.
const cacheFotos = new Map();

const chipFoto = {
  flexDirection: "row",
  alignItems: "center",
  gap: 8,
  paddingVertical: 7,
  paddingHorizontal: 12,
  borderRadius: 16,
  backgroundColor: cores.neutroClaro,
};

const chipFotoTexto = { color: cores.primaria, fontWeight: "600" };

const MAXIMO_FOTOS = 5;

// Botões "Foto 1, Foto 2...": a foto só é baixada quando o morador toca nela.
function BotoesFotos({ ids, aoVer }) {
  if (!ids || ids.length === 0) return null;

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
      {ids.map((id, i) => (
        <Pressable
          key={id}
          onPress={() => aoVer(id, i + 1)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingVertical: 7,
            paddingHorizontal: 12,
            borderRadius: 16,
            backgroundColor: cores.neutroClaro,
          }}
        >
          <Ionicons name="image-outline" size={16} color={cores.primaria} />
          <Text style={{ color: cores.primaria, fontWeight: "600", marginLeft: 6 }}>
            Foto {i + 1}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// Abre o WhatsApp do vendedor já com a mensagem escrita; quem compra só envia.
async function chamarNoWhatsApp(anuncio) {
  const digitos = String(anuncio.contato || "").replace(/\D/g, "");
  const numero = digitos.length <= 11 ? `55${digitos}` : digitos;
  const mensagem = `Olá! Vi seu anúncio "${anuncio.titulo}" no GadePort e tenho interesse.`;

  try {
    await Linking.openURL(
      `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`
    );
  } catch {
    Alert.alert("WhatsApp", "Não foi possível abrir o WhatsApp.");
  }
}

function Cartao({ item, aoMudar, aoEditar, aoVerFoto }) {
  const s = SITUACAO[item.situacao] || SITUACAO.Vendido;
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function executar(acao) {
    try {
      setErro("");
      setOcupado(true);
      await acao(item.id);
      await aoMudar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  function confirmarRemover() {
    Alert.alert("Remover anúncio", "Remover este anúncio?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Remover", style: "destructive", onPress: () => executar(removerAnuncio) },
    ]);
  }

  return (
    <View style={estilos.card}>
      <BotoesFotos ids={item.fotoIds} aoVer={aoVerFoto} />

      <View style={estilos.linha}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.titulo}>{item.titulo}</Text>
          <Text style={{ color: cores.primaria, fontWeight: "700", fontSize: 16, marginTop: 2 }}>
            {formatarPreco(item.preco)}
          </Text>
        </View>
        {item.meu && <Selo texto={s.texto} cor={s.cor} fundo={s.fundo} />}
      </View>

      {!!item.descricao && (
        <Text style={{ color: cores.texto, marginTop: 8 }}>{item.descricao}</Text>
      )}

      {!item.meu && (
        <Text style={[estilos.suave, { marginTop: 8 }]}>
          {item.nomeMorador.split(" ")[0]} · {item.numeroApartamento}
        </Text>
      )}

      {item.meu && !!item.motivo && (
        <Text style={{ color: cores.erro, marginTop: 8 }}>Motivo: {item.motivo}</Text>
      )}

      <Erro texto={erro} />

      {!item.meu && item.status === 2 && (
        <View style={{ marginTop: 12 }}>
          <Botao
            titulo="Chamar no WhatsApp"
            icone="logo-whatsapp"
            onPress={() => chamarNoWhatsApp(item)}
          />
        </View>
      )}

      {item.meu && (
        <View style={{ marginTop: 12, gap: 8 }}>
          {item.status === 2 && (
            <Botao
              titulo="Editar anúncio"
              icone="create-outline"
              secundario
              onPress={() => aoEditar(item)}
            />
          )}
          {item.status === 2 && (
            <Botao
              titulo="Marcar como vendido"
              icone="checkmark-done-outline"
              secundario
              carregando={ocupado}
              onPress={() => executar(marcarAnuncioVendido)}
            />
          )}
          <Botao
            titulo="Remover anúncio"
            icone="trash-outline"
            secundario
            perigo
            carregando={ocupado}
            onPress={confirmarRemover}
          />
        </View>
      )}
    </View>
  );
}

function Aba({ texto, ativa, aoTocar }) {
  return (
    <Pressable
      onPress={aoTocar}
      style={{
        flex: 1,
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: "center",
        backgroundColor: ativa ? cores.primaria : "transparent",
      }}
    >
      <Text style={{ color: ativa ? "#fff" : cores.texto, fontWeight: "600" }}>{texto}</Text>
    </Pressable>
  );
}

export default function Classificados() {
  const [aba, setAba] = useState("todos");
  const [todos, setTodos] = useState([]);
  const [meus, setMeus] = useState([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState(null); // anúncio em edição
  const [removerIds, setRemoverIds] = useState([]); // fotos atuais a tirar
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [preco, setPreco] = useState("");
  const [contato, setContato] = useState("");
  const [fotos, setFotos] = useState([]); // fotos novas: { uri, base64 }
  // Foto aberta em tela cheia: { titulo, uri } (uri nulo = carregando).
  const [visualizador, setVisualizador] = useState(null);
  const [erroForm, setErroForm] = useState("");
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setErro("");

      const [a, m] = await Promise.all([buscarAnuncios(), buscarMeusAnuncios()]);

      setTodos(a);
      setMeus(m);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function verFotoRemota(id, numero) {
    const titulo = `Foto ${numero}`;
    const guardada = cacheFotos.get(id);

    setVisualizador({ titulo, uri: guardada || null });

    if (guardada) return;

    try {
      const f = await buscarFotoAnuncio(id);
      const uri = `data:${f.tipo};base64,${f.base64}`;

      cacheFotos.set(id, uri);
      setVisualizador((atual) => (atual?.titulo === titulo ? { titulo, uri } : atual));
    } catch (e) {
      setVisualizador(null);
      Alert.alert("Foto", e.message || "Não foi possível carregar a foto.");
    }
  }

  async function abrir(anuncio) {
    setEditando(anuncio || null);
    setRemoverIds([]);
    setFotos([]);
    setErroForm("");
    setAberto(true);

    if (anuncio) {
      setTitulo(anuncio.titulo);
      setDescricao(anuncio.descricao || "");
      setPreco(
        anuncio.preco == null
          ? ""
          : mascararPreco(Number(anuncio.preco).toFixed(2))
      );
      setContato(mascararTelefone(anuncio.contato));
      return;
    }

    setTitulo("");
    setDescricao("");
    setPreco("");

    try {
      const perfil = await buscarPerfil();

      setContato(mascararTelefone(perfil?.whatsApp));
    } catch {
      setContato("");
    }
  }

  const fotosAtuais = (editando?.fotoIds || []).filter((id) => !removerIds.includes(id));
  const totalFotos = fotosAtuais.length + fotos.length;

  async function escolherFoto(camera) {
    const vagas = MAXIMO_FOTOS - totalFotos;

    if (vagas <= 0) {
      setErroForm(`Cada anúncio pode ter no máximo ${MAXIMO_FOTOS} fotos.`);
      return;
    }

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
        ...(camera ? {} : { allowsMultipleSelection: true, selectionLimit: vagas }),
      };

      const resultado = camera
        ? await ImagePicker.launchCameraAsync(opcoes)
        : await ImagePicker.launchImageLibraryAsync(opcoes);

      if (resultado.canceled) return;

      setErroForm("");
      setFotos((atual) =>
        [
          ...atual,
          ...resultado.assets.map((a) => ({ uri: a.uri, base64: a.base64 })),
        ].slice(0, MAXIMO_FOTOS - fotosAtuais.length)
      );
    } catch {
      setErroForm("Não foi possível abrir a foto.");
    }
  }

  async function salvar() {
    setErroForm("");

    if (titulo.trim().length < 3) return setErroForm("Informe o título do anúncio.");

    const valor = lerPreco(preco);

    if (Number.isNaN(valor) || (valor != null && valor < 0))
      return setErroForm("Preço inválido. Use algo como 150,00 ou deixe vazio.");

    if (contato.replace(/\D/g, "").length < 10)
      return setErroForm("Informe seu WhatsApp com DDD.");

    try {
      setSalvando(true);
      const dados = {
        titulo: titulo.trim(),
        descricao: descricao.trim() || null,
        preco: valor,
        contato,
        fotosBase64: fotos.map((x) => x.base64),
      };

      if (editando) {
        await editarAnuncio(editando.id, { ...dados, removerFotoIds: removerIds });
      } else {
        await criarAnuncio(dados);
        setAba("meus");
      }

      setAberto(false);
      await carregar();
    } catch (e) {
      setErroForm(e.message);
    } finally {
      setSalvando(false);
    }
  }

  // Com o formulário aberto, o visualizador fica dentro dele (iOS não abre
  // dois Modals irmãos ao mesmo tempo).
  const visualizadorFoto = (
    <Modal
      visible={Boolean(visualizador)}
      transparent
      animationType="fade"
      onRequestClose={() => setVisualizador(null)}
    >
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.92)", justifyContent: "center" }}>
        <Pressable
          onPress={() => setVisualizador(null)}
          hitSlop={12}
          style={{ position: "absolute", top: 44, right: 20, zIndex: 2 }}
        >
          <Ionicons name="close" size={30} color="#fff" />
        </Pressable>

        {visualizador?.uri ? (
          <Image
            source={{ uri: visualizador.uri }}
            resizeMode="contain"
            style={{ width: "100%", height: "80%" }}
          />
        ) : (
          <Text style={{ color: "#fff", textAlign: "center" }}>Carregando foto...</Text>
        )}
      </View>
    </Modal>
  );

  const termo = normalizar(busca.trim());
  const lista = (aba === "todos" ? todos : meus).filter(
    (a) => !termo || normalizar(`${a.titulo} ${a.descricao || ""}`).includes(termo)
  );

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        data={lista}
        keyExtractor={(i) => String(i.id)}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}
        ListHeaderComponent={
          <View>
            <Falha texto={erro} aoTentar={carregar} />

            <View
              style={{
                flexDirection: "row",
                backgroundColor: cores.neutroClaro,
                borderRadius: 10,
                padding: 4,
                marginBottom: 12,
              }}
            >
              <Aba texto="Anúncios" ativa={aba === "todos"} aoTocar={() => setAba("todos")} />
              <Aba
                texto={`Meus anúncios${meus.length ? ` (${meus.length})` : ""}`}
                ativa={aba === "meus"}
                aoTocar={() => setAba("meus")}
              />
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: cores.card,
                borderWidth: 1,
                borderColor: cores.borda,
                borderRadius: 10,
                paddingHorizontal: 12,
                marginBottom: 16,
              }}
            >
              <Ionicons name="search" size={18} color={cores.suave} />
              <TextInput
                style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 8, color: cores.texto }}
                placeholder="Pesquisar anúncio"
                placeholderTextColor={cores.suave}
                value={busca}
                onChangeText={setBusca}
                autoCorrect={false}
              />
              {!!busca && (
                <Pressable onPress={() => setBusca("")} hitSlop={10}>
                  <Ionicons name="close-circle" size={18} color={cores.suave} />
                </Pressable>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          carregando || erro ? null : (
            <Vazio
              icone="storefront-outline"
              texto={
                busca
                  ? "Nenhum anúncio encontrado."
                  : aba === "todos"
                    ? "Ainda não há anúncios. Seja o primeiro a anunciar!"
                    : "Você ainda não anunciou nada."
              }
            />
          )
        }
        renderItem={({ item }) => (
          <Cartao item={item} aoMudar={carregar} aoEditar={abrir} aoVerFoto={verFotoRemota} />
        )}
      />

      <Pressable
        onPress={() => abrir()}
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
        <Text style={{ color: "#fff", fontWeight: "700", marginLeft: 6 }}>Anunciar</Text>
      </Pressable>

      <Modal
        visible={aberto}
        transparent
        animationType="slide"
        onRequestClose={() => setAberto(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15,23,42,0.45)" }}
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
                {editando ? "Editar anúncio" : "Novo anúncio"}
              </Text>
              <Pressable onPress={() => setAberto(false)}>
                <Ionicons name="close" size={24} color={cores.suave} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <Erro texto={erroForm} />

              <TextInput
                style={estilos.input}
                placeholder="O que você está vendendo?"
                placeholderTextColor={cores.suave}
                value={titulo}
                onChangeText={setTitulo}
                maxLength={100}
              />

              <TextInput
                style={[estilos.input, { minHeight: 80, textAlignVertical: "top" }]}
                placeholder="Descrição (estado, tamanho, retirada...)"
                placeholderTextColor={cores.suave}
                value={descricao}
                onChangeText={setDescricao}
                multiline
                maxLength={1000}
              />

              <TextInput
                style={estilos.input}
                placeholder="Preço: R$ 0,00 (vazio = a combinar)"
                placeholderTextColor={cores.suave}
                value={preco ? `R$ ${preco}` : ""}
                onChangeText={(t) => setPreco(mascararPreco(t))}
                keyboardType="number-pad"
                maxLength={17}
              />

              <TextInput
                style={estilos.input}
                placeholder="Seu WhatsApp com DDD"
                placeholderTextColor={cores.suave}
                value={contato}
                onChangeText={(t) => setContato(mascararTelefone(t))}
                keyboardType="phone-pad"
              />

              {totalFotos > 0 && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                  {fotosAtuais.map((id) => (
                    <View key={id} style={chipFoto}>
                      <Pressable
                        onPress={() =>
                          verFotoRemota(id, (editando?.fotoIds || []).indexOf(id) + 1)
                        }
                      >
                        <Text style={chipFotoTexto}>
                          Foto {(editando?.fotoIds || []).indexOf(id) + 1}
                        </Text>
                      </Pressable>
                      <Pressable
                        hitSlop={8}
                        onPress={() => setRemoverIds((a) => [...a, id])}
                      >
                        <Ionicons name="close-circle" size={18} color={cores.erro} />
                      </Pressable>
                    </View>
                  ))}

                  {fotos.map((x, i) => (
                    <View key={x.uri} style={chipFoto}>
                      <Pressable
                        onPress={() =>
                          setVisualizador({ titulo: `Nova foto ${i + 1}`, uri: x.uri })
                        }
                      >
                        <Text style={chipFotoTexto}>Nova foto {i + 1}</Text>
                      </Pressable>
                      <Pressable
                        hitSlop={8}
                        onPress={() => setFotos((a) => a.filter((_, j) => j !== i))}
                      >
                        <Ionicons name="close-circle" size={18} color={cores.erro} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              <View style={{ flexDirection: "row", gap: 10, marginBottom: 6 }}>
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

              <Text style={[estilos.suave, { marginBottom: 12, fontSize: 12 }]}>
                Fotos: {totalFotos}/{MAXIMO_FOTOS}. Toque em uma para ver.
              </Text>

              <Text style={[estilos.suave, { marginBottom: 12, fontSize: 12 }]}>
                O anúncio aparece na hora para os vizinhos, que chamam você pelo WhatsApp.
              </Text>

              <Botao titulo={editando ? "Salvar alterações" : "Publicar anúncio"} icone="send" onPress={salvar} carregando={salvando} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
        {aberto && visualizadorFoto}
      </Modal>

      {!aberto && visualizadorFoto}
    </View>
  );
}
