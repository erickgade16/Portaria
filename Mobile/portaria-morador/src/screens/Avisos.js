import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { buscarAvisos } from "../api";
import { Selo, Vazio, cores, estilos, formatarData } from "../ui";

const TIPOS = {
  Motoboy: "Motoboy",
  IFood: "iFood",
  Visita: "Visita",
  Outro: "Aviso",
  Comunicado: "Comunicado",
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
      contentContainerStyle={{ padding: 16 }}
      data={itens}
      keyExtractor={(i) => String(i.id)}
      refreshControl={
        <RefreshControl refreshing={carregando} onRefresh={carregar} />
      }
      ListHeaderComponent={
        erro ? <Text style={{ color: cores.erro }}>{erro}</Text> : null
      }
      ListEmptyComponent={
        carregando ? null : <Vazio texto="Nenhum aviso recebido." />
      }
      renderItem={({ item }) => (
        <View style={estilos.card}>
          <View style={estilos.linha}>
            <Selo texto={TIPOS[item.tipo] || item.tipo} cor={cores.primaria} />
            <Text style={estilos.suave}>{formatarData(item.dataEnvio)}</Text>
          </View>
          {!!item.descricao && (
            <Text style={{ marginTop: 8, color: cores.texto }}>
              {item.descricao}
            </Text>
          )}
        </View>
      )}
    />
  );
}
