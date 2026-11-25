import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { buscarEncomendas } from "../api";
import { Selo, Vazio, cores, estilos, formatarData } from "../ui";

const STATUS = {
  Aguardando: { texto: "Aguardando retirada", cor: cores.aviso },
  AguardandoRetirada: { texto: "Aguardando retirada", cor: cores.aviso },
  Retirada: { texto: "Retirada", cor: cores.ok },
  Contestada: { texto: "Contestada", cor: cores.erro },
};

export default function Encomendas() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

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
        carregando ? null : <Vazio texto="Nenhuma encomenda por aqui." />
      }
      renderItem={({ item }) => {
        const s = STATUS[item.status] || { texto: item.status, cor: cores.suave };

        return (
          <View style={estilos.card}>
            <View style={estilos.linha}>
              <Text style={estilos.titulo}>
                {item.transportadora || "Encomenda"}
              </Text>
              <Selo texto={s.texto} cor={s.cor} />
            </View>
            {!!item.codigoRastreio && (
              <Text style={estilos.suave}>Rastreio: {item.codigoRastreio}</Text>
            )}
            <Text style={estilos.suave}>Para: {item.nomeMorador}</Text>
            <Text style={estilos.suave}>
              Chegou em {formatarData(item.dataRecebimento)}
            </Text>
            {!!item.dataRetirada && (
              <Text style={estilos.suave}>
                Retirada em {formatarData(item.dataRetirada)}
              </Text>
            )}
            {!!item.observacao && (
              <Text style={estilos.suave}>{item.observacao}</Text>
            )}
          </View>
        );
      }}
    />
  );
}
