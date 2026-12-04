import React, { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Vazio, cores, estilos } from "../ui";

// "Água" -> "agua": a busca ignora acento e maiúscula.
const normalizar = (t) =>
  String(t || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

// Tudo o que o morador pode fazer além das abas principais, em blocos.
export default function Servicos({ itens, abrir }) {
  const [busca, setBusca] = useState("");

  const termo = normalizar(busca.trim());
  const filtrados = itens.filter(
    (s) =>
      !termo ||
      normalizar(`${s.titulo} ${s.pagina} ${s.descricao}`).includes(termo)
  );

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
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
          placeholder="Pesquisar serviço"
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

      {filtrados.length === 0 ? (
        <Vazio
          icone="search-outline"
          texto={itens.length ? "Nenhum serviço encontrado." : "Nenhum serviço disponível."}
        />
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 }}>
          {filtrados.map((s) => (
            <View key={s.id} style={{ width: "50%", padding: 6 }}>
              <Pressable
                onPress={() => abrir(s.id)}
                style={({ pressed }) => [
                  estilos.card,
                  {
                    marginBottom: 0,
                    height: 176,
                    overflow: "hidden",
                    alignItems: "flex-start",
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    backgroundColor: cores.primariaClara,
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 12,
                  }}
                >
                  <Ionicons name={s.icone} size={24} color={cores.primaria} />
                </View>
                <Text style={estilos.titulo} numberOfLines={2}>
                  {s.pagina}
                </Text>
                <Text style={[estilos.suave, { marginTop: 4, fontSize: 12 }]} numberOfLines={3}>
                  {s.descricao}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
