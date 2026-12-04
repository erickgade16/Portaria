import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { buscarAnexoAviso, buscarAvisos } from "../api";
import {
  Botao,
  Falha,
  IconeRedondo,
  Linha,
  Vazio,
  cores,
  estilos,
  formatarData,
  formatarDataCompleta,
} from "../ui";

const TIPOS = {
  Motoboy: { texto: "Motoboy", icone: "bicycle" },
  IFood: { texto: "iFood", icone: "fast-food" },
  Visita: { texto: "Visita", icone: "people" },
  Outro: { texto: "Aviso", icone: "notifications" },
  Comunicado: { texto: "Comunicado", icone: "megaphone" },
  Encomenda: { texto: "Encomenda", icone: "cube" },
};

function base64ParaBytes(base64) {
  const binario = globalThis.atob(base64);
  const bytes = new Uint8Array(binario.length);

  for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i);

  return bytes;
}

function tipoDe(item) {
  return TIPOS[item.tipo] || { texto: item.tipo, icone: "notifications" };
}

export default function Avisos() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [aberto, setAberto] = useState(null);
  const [abrindoAnexo, setAbrindoAnexo] = useState(null); // id do anexo
  const [foto, setFoto] = useState(null); // { nome, uri }

  const carregar = useCallback(async () => {
    try {
      setErro("");
      setItens(await buscarAvisos());
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Foto abre na tela; PDF é salvo e aberto pelo leitor do aparelho.
  async function abrirAnexo(anexo) {
    try {
      setAbrindoAnexo(anexo.id);

      const dados = await buscarAnexoAviso(anexo.id);

      if (dados.tipo === "application/pdf") {
        const arquivo = new File(Paths.cache, `${Date.now()}-${anexo.id}.pdf`);

        arquivo.create({ overwrite: true });
        arquivo.write(base64ParaBytes(dados.base64));

        if (!(await Sharing.isAvailableAsync())) {
          Alert.alert("PDF", "Este aparelho não consegue abrir o PDF.");
          return;
        }

        await Sharing.shareAsync(arquivo.uri, {
          mimeType: "application/pdf",
          dialogTitle: dados.nome,
        });
      } else {
        setFoto({ nome: dados.nome, uri: `data:${dados.tipo};base64,${dados.base64}` });
      }
    } catch (e) {
      Alert.alert("Anexo", e.message || "Não foi possível abrir o anexo.");
    } finally {
      setAbrindoAnexo(null);
    }
  }

  const t = aberto ? tipoDe(aberto) : null;
  const texto = aberto ? aberto.mensagem || aberto.descricao : "";

  return (
    <>
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        data={itens}
        keyExtractor={(i) => String(i.id)}
        refreshControl={
          <RefreshControl refreshing={carregando} onRefresh={carregar} />
        }
        ListHeaderComponent={<Falha texto={erro} aoTentar={carregar} />}
        ListEmptyComponent={
          carregando || erro ? null : (
            <Vazio icone="notifications-off-outline" texto="Nenhum aviso recebido." />
          )
        }
        renderItem={({ item }) => {
          const tipo = tipoDe(item);

          return (
            <Pressable
              onPress={() => setAberto(item)}
              style={({ pressed }) => [estilos.card, pressed && { opacity: 0.8 }]}
            >
              <View style={estilos.linha}>
                <IconeRedondo
                  nome={tipo.icone}
                  cor={cores.primaria}
                  fundo={cores.primariaClara}
                />
                <View style={{ flex: 1 }}>
                  <Text style={estilos.titulo}>{tipo.texto}</Text>
                  <Text style={estilos.suave}>{formatarData(item.dataEnvio)}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={cores.suave} />
              </View>
              {item.anexos?.length > 0 && (
                <View style={{ flexDirection: "row", alignItems: "center", marginTop: 10 }}>
                  <Ionicons name="attach" size={16} color={cores.suave} />
                  <Text style={[estilos.suave, { marginLeft: 4 }]}>
                    {item.anexos.length} anexo(s)
                  </Text>
                </View>
              )}
              {!!item.descricao && (
                <Text
                  numberOfLines={3}
                  style={{ marginTop: 12, color: cores.texto, lineHeight: 20 }}
                >
                  {item.descricao}
                </Text>
              )}
            </Pressable>
          );
        }}
      />

      <Modal
        visible={!!aberto}
        transparent
        animationType="slide"
        onRequestClose={() => setAberto(null)}
      >
        <Pressable
          onPress={() => setAberto(null)}
          style={{
            flex: 1,
            backgroundColor: "rgba(15,23,42,0.5)",
            justifyContent: "flex-end",
          }}
        >
          {aberto && (
            <Pressable
              onPress={() => {}}
              style={{
                backgroundColor: cores.card,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 20,
                paddingBottom: 28,
                maxHeight: "85%",
                width: "100%",
                maxWidth: 720,
                alignSelf: "center",
              }}
            >
              <View style={[estilos.linha, { marginBottom: 16 }]}>
                <IconeRedondo
                  nome={t.icone}
                  cor={cores.primaria}
                  fundo={cores.primariaClara}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: "700", color: cores.texto }}>
                    {t.texto}
                  </Text>
                  <Text style={estilos.suave}>{formatarData(aberto.dataEnvio)}</Text>
                </View>
              </View>

              <ScrollView style={{ flexGrow: 0, marginBottom: 12 }}>
                <Text style={{ color: cores.texto, fontSize: 15, lineHeight: 22 }}>
                  {texto || "Sem mensagem adicional."}
                </Text>
              </ScrollView>

              {aberto.anexos?.length > 0 && (
                <View style={{ marginBottom: 12, gap: 8 }}>
                  {aberto.anexos.map((a) => (
                    <Pressable
                      key={a.id}
                      onPress={() => abrirAnexo(a)}
                      disabled={abrindoAnexo === a.id}
                      style={({ pressed }) => ({
                        flexDirection: "row",
                        alignItems: "center",
                        padding: 12,
                        borderRadius: 10,
                        backgroundColor: cores.neutroClaro,
                        opacity: pressed || abrindoAnexo === a.id ? 0.6 : 1,
                      })}
                    >
                      <Ionicons
                        name={a.tipo === "application/pdf" ? "document-text-outline" : "image-outline"}
                        size={22}
                        color={cores.primaria}
                      />
                      <Text
                        numberOfLines={1}
                        style={{ flex: 1, marginLeft: 10, color: cores.primaria, fontWeight: "600" }}
                      >
                        {abrindoAnexo === a.id ? "Abrindo..." : a.nome}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <Linha rotulo="Recebido em" valor={formatarDataCompleta(aberto.dataEnvio)} />
              <Linha
                rotulo="Enviado por"
                valor={
                  aberto.nomeEnviadoPor
                    ? `${aberto.nomeEnviadoPor} (portaria)`
                    : "Portaria"
                }
              />

              <View style={{ marginTop: 20 }}>
                <Botao titulo="Fechar" secundario onPress={() => setAberto(null)} />
              </View>
            </Pressable>
          )}
        </Pressable>

        <Modal
          visible={!!foto}
          transparent
          animationType="fade"
          onRequestClose={() => setFoto(null)}
        >
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.92)", justifyContent: "center" }}>
            <Pressable
              onPress={() => setFoto(null)}
              hitSlop={12}
              style={{ position: "absolute", top: 44, right: 20, zIndex: 2 }}
            >
              <Ionicons name="close" size={30} color="#fff" />
            </Pressable>

            {!!foto && (
              <Image
                source={{ uri: foto.uri }}
                resizeMode="contain"
                style={{ width: "100%", height: "80%" }}
              />
            )}
          </View>
        </Modal>
      </Modal>
    </>
  );
}
