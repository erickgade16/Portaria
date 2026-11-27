import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { buscarAvisos } from "../api";
import { Erro, IconeRedondo, Vazio, cores, estilos, formatarData } from "../ui";

const TIPOS = {
  Motoboy: { texto: "Motoboy", icone: "bicycle" },
  IFood: { texto: "iFood", icone: "fast-food" },
  Visita: { texto: "Visita", icone: "people" },
  Outro: { texto: "Aviso", icone: "notifications" },
  Comunicado: { texto: "Comunicado", icone: "megaphone" },
  Encomenda: { texto: "Encomenda", icone: "cube" },
};

export default function Avisos() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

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

  return (
    <FlatList
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      data={itens}
      keyExtractor={(i) => String(i.id)}
      refreshControl={
        <RefreshControl refreshing={carregando} onRefresh={carregar} />
      }
      ListHeaderComponent={<Erro texto={erro} />}
      ListEmptyComponent={
        carregando ? null : (
          <Vazio icone="notifications-off-outline" texto="Nenhum aviso recebido." />
        )
      }
      renderItem={({ item }) => {
        const t = TIPOS[item.tipo] || { texto: item.tipo, icone: "notifications" };

        return (
          <View style={estilos.card}>
            <View style={estilos.linha}>
              <IconeRedondo
                nome={t.icone}
                cor={cores.primaria}
                fundo={cores.primariaClara}
              />
              <View style={{ flex: 1 }}>
                <Text style={estilos.titulo}>{t.texto}</Text>
                <Text style={estilos.suave}>{formatarData(item.dataEnvio)}</Text>
              </View>
            </View>
            {!!item.descricao && (
              <Text style={{ marginTop: 12, color: cores.texto, lineHeight: 20 }}>
                {item.descricao}
              </Text>
            )}
          </View>
        );
      }}
    />
  );
}
