import React, { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { buscarAutorizacoes, buscarAvisos, buscarEncomendas } from "../api";
import { Botao, Falha, IconeRedondo, cores, estilos, formatarData } from "../ui";

function ehHoje(a) {
  if (a.situacao !== "Aguardando") return false;

  const inicioDia = new Date();
  inicioDia.setHours(0, 0, 0, 0);

  const fimDia = new Date();
  fimDia.setHours(23, 59, 59, 999);

  return new Date(a.validaDe) <= fimDia && new Date(a.validaAte) >= inicioDia;
}

function Indicador({ icone, cor, fundo, valor, titulo, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        estilos.card,
        { flex: 1, minWidth: 150, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <IconeRedondo nome={icone} cor={cor} fundo={fundo} />
      <Text
        style={{
          fontSize: 28,
          fontWeight: "700",
          color: cores.texto,
          marginTop: 12,
        }}
      >
        {valor}
      </Text>
      <Text style={estilos.suave}>{titulo}</Text>
    </Pressable>
  );
}

export default function Inicio({ sessao, irPara, modulos }) {
  // Abas ligadas no condomínio; sem a lista, mostra tudo.
  const tem = (id) => !modulos || modulos.includes(id);

  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      setErro("");

      const [encomendas, autorizacoes, avisos] = await Promise.all([
        buscarEncomendas(),
        buscarAutorizacoes(),
        buscarAvisos(),
      ]);

      setDados({
        naPortaria: encomendas.filter(
          (e) => e.status === "Aguardando" || e.status === "AguardandoRetirada"
        ).length,
        visitasHoje: autorizacoes.filter(ehHoje).length,
        ultimoAviso: [...avisos].sort(
          (a, b) => new Date(b.dataEnvio) - new Date(a.dataEnvio)
        )[0],
      });
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const saudacao = (() => {
    const h = new Date().getHours();
    return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  })();

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      refreshControl={
        <RefreshControl refreshing={carregando} onRefresh={carregar} />
      }
    >
      <Falha texto={erro} aoTentar={carregar} />

      <Text style={[estilos.titulo, { fontSize: 18, marginBottom: 12 }]}>
        {saudacao}, {sessao.nome.split(" ")[0]}!
      </Text>

      {dados && (
        <>
          <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
            {tem("encomendas") && (
            <Indicador
              icone="cube"
              cor={cores.aviso}
              fundo={cores.avisoClaro}
              valor={dados.naPortaria}
              titulo={
                dados.naPortaria === 1
                  ? "encomenda na portaria"
                  : "encomendas na portaria"
              }
              onPress={() => irPara("encomendas")}
            />
            )}
            {tem("autorizacoes") && (
            <Indicador
              icone="people"
              cor={cores.primaria}
              fundo={cores.primariaClara}
              valor={dados.visitasHoje}
              titulo={
                dados.visitasHoje === 1
                  ? "visita autorizada hoje"
                  : "visitas autorizadas hoje"
              }
              onPress={() => irPara("autorizacoes")}
            />
            )}
          </View>

          {tem("avisos") && (
          <>
          <Text style={[estilos.suave, { marginTop: 8, marginBottom: 8 }]}>
            Último aviso
          </Text>

          <Pressable
            onPress={() => irPara("avisos")}
            style={({ pressed }) => [estilos.card, { opacity: pressed ? 0.8 : 1 }]}
          >
            {dados.ultimoAviso ? (
              <>
                <View style={estilos.linha}>
                  <IconeRedondo
                    nome="notifications"
                    cor={cores.primaria}
                    fundo={cores.primariaClara}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.titulo}>{dados.ultimoAviso.tipo}</Text>
                    <Text style={estilos.suave}>
                      {formatarData(dados.ultimoAviso.dataEnvio)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={cores.suave} />
                </View>
                {!!dados.ultimoAviso.descricao && (
                  <Text
                    numberOfLines={3}
                    style={{ marginTop: 10, color: cores.texto, lineHeight: 20 }}
                  >
                    {dados.ultimoAviso.descricao}
                  </Text>
                )}
              </>
            ) : (
              <Text style={{ color: cores.suave }}>Nenhum aviso recebido.</Text>
            )}
          </Pressable>
          </>
          )}

          {tem("autorizacoes") && (
          <View style={{ marginTop: 8 }}>
            <Botao
              titulo="Autorizar entrada"
              icone="person-add"
              onPress={() => irPara("autorizacoes")}
            />
          </View>
          )}
        </>
      )}
    </ScrollView>
  );
}
