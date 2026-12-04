import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { buscarEncomendas } from "../api";
import {
  Falha,
  IconeRedondo,
  Linha,
  Selo,
  Vazio,
  cores,
  estilos,
  formatarData,
} from "../ui";

const STATUS = {
  Aguardando: { texto: "Na portaria", cor: cores.aviso, fundo: cores.avisoClaro, icone: "cube" },
  AguardandoRetirada: { texto: "Na portaria", cor: cores.aviso, fundo: cores.avisoClaro, icone: "cube" },
  Retirada: { texto: "Retirada", cor: cores.ok, fundo: cores.okClaro, icone: "checkmark-circle" },
  Contestada: { texto: "Contestada", cor: cores.erro, fundo: cores.erroClaro, icone: "alert-circle" },
};

// Código de 4 dígitos que o morador diz na portaria ao retirar.
// Começa escondido; o olho mostra ou esconde.
function CodigoRetirada({ codigo, grande }) {
  const [visivel, setVisivel] = useState(false);

  return (
    <View
      style={{
        backgroundColor: cores.primariaClara,
        borderColor: cores.bordaInfo,
        borderWidth: 1,
        borderRadius: 12,
        paddingVertical: grande ? 18 : 12,
        paddingHorizontal: 14,
        alignItems: "center",
        marginTop: grande ? 16 : 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text style={{ color: cores.suave, fontSize: 12, letterSpacing: 0.4 }}>
          Código de retirada
        </Text>

        <Pressable
          onPress={() => setVisivel((v) => !v)}
          hitSlop={16}
          accessibilityLabel={visivel ? "Esconder código" : "Mostrar código"}
          style={{ marginLeft: 12, padding: 4 }}
        >
          <Ionicons
            name={visivel ? "eye-off-outline" : "eye-outline"}
            size={28}
            color={cores.suave}
          />
        </Pressable>
      </View>

      <Text
        style={{
          color: cores.texto,
          fontSize: grande ? 38 : 26,
          fontWeight: "700",
          letterSpacing: grande ? 10 : 6,
          marginTop: 4,
          // O espaçamento deixa um vazio no fim do texto; compensa.
          paddingLeft: grande ? 10 : 6,
        }}
      >
        {visivel ? codigo : "••••"}
      </Text>
    </View>
  );
}

const PADRAO = { texto: "", cor: cores.suave, fundo: cores.neutroClaro, icone: "cube" };

export default function Encomendas() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [detalhe, setDetalhe] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setErro("");
      setItens(await buscarEncomendas());
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const aguardando = itens.filter(
    (i) => i.status === "Aguardando" || i.status === "AguardandoRetirada"
  ).length;

  const sd = detalhe
    ? STATUS[detalhe.status] || { ...PADRAO, texto: detalhe.status }
    : PADRAO;

  return (
    <>
    <FlatList
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      data={itens}
      keyExtractor={(i) => String(i.id)}
      refreshControl={
        <RefreshControl refreshing={carregando} onRefresh={carregar} />
      }
      ListHeaderComponent={
        <View>
          <Falha texto={erro} aoTentar={carregar} />
          {itens.length > 0 && (
            <View
              style={[
                estilos.card,
                {
                  flexDirection: "row",
                  alignItems: "center",
                },
              ]}
            >
              <IconeRedondo
                nome={aguardando ? "cube" : "checkmark-done"}
                cor={aguardando ? cores.aviso : cores.ok}
                fundo={aguardando ? cores.avisoClaro : cores.okClaro}
              />
              <View style={{ flex: 1 }}>
                <Text style={estilos.titulo}>
                  {aguardando
                    ? aguardando === 1
                      ? "1 encomenda esperando"
                      : `${aguardando} encomendas esperando`
                    : "Tudo em dia"}
                </Text>
                <Text style={estilos.suave}>
                  {aguardando
                    ? "Retire na portaria."
                    : "Nenhuma encomenda na portaria."}
                </Text>
              </View>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        carregando || erro ? null : (
          <Vazio icone="cube-outline" texto="Nenhuma encomenda por aqui." />
        )
      }
      renderItem={({ item }) => {
        const s = STATUS[item.status] || { ...PADRAO, texto: item.status };

        return (
          <Pressable
            onPress={() => setDetalhe(item)}
            style={({ pressed }) => [estilos.card, { opacity: pressed ? 0.85 : 1 }]}
          >
            <View style={estilos.linha}>
              <IconeRedondo nome={s.icone} cor={s.cor} fundo={s.fundo} />
              <View style={{ flex: 1 }}>
                <Text style={estilos.titulo}>
                  {item.transportadora || "Encomenda"}
                </Text>
                <Text
                  style={[
                    estilos.suave,
                    { fontWeight: "700", color: cores.texto },
                  ]}
                >
                  Nº {item.numero || `#${item.id}`}
                </Text>
                <Text style={estilos.suave}>
                  Chegou em {formatarData(item.dataRecebimento)}
                </Text>
              </View>
              <Selo texto={s.texto} cor={s.cor} fundo={s.fundo} />
            </View>

            <View
              style={{
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: cores.borda,
              }}
            >
              <Text style={estilos.suave}>Para: {item.nomeMorador}</Text>
              {!!item.codigoRastreio && (
                <Text style={estilos.suave}>
                  Rastreio: {item.codigoRastreio}
                </Text>
              )}
              {!!item.dataRetirada && (
                <Text style={estilos.suave}>
                  Retirada em {formatarData(item.dataRetirada)}
                </Text>
              )}
              {!!item.observacao && (
                <Text style={estilos.suave}>{item.observacao}</Text>
              )}
            </View>

            {!!item.codigoRetirada && (
              <CodigoRetirada codigo={item.codigoRetirada} />
            )}
          </Pressable>
        );
      }}
    />

    <Modal
      visible={Boolean(detalhe)}
      transparent
      animationType="slide"
      onRequestClose={() => setDetalhe(null)}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "rgba(15,23,42,0.45)",
        }}
      >
        <Pressable style={{ flex: 1 }} onPress={() => setDetalhe(null)} />

        <View
          style={{
            backgroundColor: cores.card,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            padding: 22,
            maxHeight: "85%",
            width: "100%",
            maxWidth: 560,
            alignSelf: "center",
          }}
        >
          <View style={[estilos.linha, { marginBottom: 12 }]}>
            <IconeRedondo nome={sd.icone} cor={sd.cor} fundo={sd.fundo} />
            <View style={{ flex: 1 }}>
              <Text style={[estilos.titulo, { fontSize: 18 }]}>
                {detalhe?.transportadora || "Encomenda"}
              </Text>
              {!!detalhe && <Selo texto={sd.texto} cor={sd.cor} fundo={sd.fundo} />}
            </View>
            <Pressable onPress={() => setDetalhe(null)}>
              <Ionicons name="close" size={24} color={cores.suave} />
            </Pressable>
          </View>

          {!!detalhe && (
            <ScrollView>
              <Linha rotulo="Para" valor={detalhe.nomeMorador} />
              <Linha rotulo="Número" valor={detalhe.numero || `#${detalhe.id}`} />
              <Linha rotulo="Código de rastreio" valor={detalhe.codigoRastreio} />
              <Linha
                rotulo="Chegou em"
                valor={formatarData(detalhe.dataRecebimento)}
              />
              <Linha
                rotulo="Retirada em"
                valor={detalhe.dataRetirada ? formatarData(detalhe.dataRetirada) : ""}
              />
              <Linha rotulo="Observação" valor={detalhe.observacao} />

              {!!detalhe.codigoRetirada && (
                <CodigoRetirada codigo={detalhe.codigoRetirada} grande />
              )}

              {sd.texto === "Na portaria" && (
                <Text style={[estilos.suave, { marginTop: 14 }]}>
                  {detalhe.codigoRetirada
                    ? "Diga este código ao porteiro na hora de retirar. Ele funciona como a sua assinatura."
                    : "Retire na portaria com um documento."}
                </Text>
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
    </>
  );
}
