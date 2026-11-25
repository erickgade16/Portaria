import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { buscarEncomendas } from "../api";
import {
  Erro,
  IconeRedondo,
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

const PADRAO = { texto: "", cor: cores.suave, fundo: cores.neutroClaro, icone: "cube" };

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

  const aguardando = itens.filter(
    (i) => i.status === "Aguardando" || i.status === "AguardandoRetirada"
  ).length;

  return (
    <FlatList
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      data={itens}
      keyExtractor={(i) => String(i.id)}
      refreshControl={
        <RefreshControl refreshing={carregando} onRefresh={carregar} />
      }
      ListHeaderComponent={
        <View>
          <Erro texto={erro} />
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
        carregando ? null : (
          <Vazio icone="cube-outline" texto="Nenhuma encomenda por aqui." />
        )
      }
      renderItem={({ item }) => {
        const s = STATUS[item.status] || { ...PADRAO, texto: item.status };

        return (
          <View style={estilos.card}>
            <View style={estilos.linha}>
              <IconeRedondo nome={s.icone} cor={s.cor} fundo={s.fundo} />
              <View style={{ flex: 1 }}>
                <Text style={estilos.titulo}>
                  {item.transportadora || "Encomenda"}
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
          </View>
        );
      }}
    />
  );
}
