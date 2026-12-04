import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { buscarEnquetes, votarEnquete } from "../api";
import { Botao, Erro, Falha, Selo, Vazio, cores, estilos } from "../ui";

function formatarPrazo(valor) {
  const d = String(valor || "").slice(0, 10);

  if (!d) return "";

  const [, mes, dia] = d.split("-");

  return `${dia}/${mes}`;
}

function Barra({ texto, votos, percentual, meu }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
        <Text style={{ color: cores.texto, fontWeight: meu ? "700" : "500", flex: 1 }}>
          {meu ? "✓ " : ""}
          {texto}
        </Text>
        <Text style={estilos.suave}>
          {votos} ({percentual}%)
        </Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: cores.neutroClaro, overflow: "hidden" }}>
        <View
          style={{
            height: "100%",
            width: `${percentual}%`,
            backgroundColor: cores.primaria,
            borderRadius: 4,
          }}
        />
      </View>
    </View>
  );
}

function Cartao({ item, aoVotar }) {
  const [escolha, setEscolha] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const aberta = item.situacao === "Aberta";
  const votou = item.meuVotoOpcaoId != null;
  const resultado = item.totalVotos != null;

  async function votar() {
    if (escolha == null) {
      setErro("Escolha uma opção para votar.");
      return;
    }

    try {
      setErro("");
      setEnviando(true);
      await aoVotar(item.id, escolha);
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <View style={estilos.card}>
      <View style={estilos.linha}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.titulo}>{item.titulo}</Text>
          <Text style={estilos.suave}>
            {aberta ? `Vote até ${formatarPrazo(item.prazo)}` : "Encerrada"}
          </Text>
        </View>
        <Selo
          texto={aberta ? (votou ? "Votado" : "Aberta") : "Encerrada"}
          cor={aberta ? (votou ? cores.ok : cores.aviso) : cores.suave}
          fundo={aberta ? (votou ? cores.okClaro : cores.avisoClaro) : cores.neutroClaro}
        />
      </View>

      {!!item.descricao && (
        <Text style={{ color: cores.texto, marginTop: 10 }}>{item.descricao}</Text>
      )}

      <View style={{ marginTop: 14 }}>
        <Erro texto={erro} />

        {aberta && !votou ? (
          <>
            {item.opcoes.map((o) => {
              const ativa = escolha === o.id;

              return (
                <Pressable
                  key={o.id}
                  onPress={() => setEscolha(o.id)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    padding: 12,
                    marginBottom: 8,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: ativa ? cores.primaria : cores.borda,
                    backgroundColor: ativa ? cores.primariaClara : cores.card,
                  }}
                >
                  <Ionicons
                    name={ativa ? "radio-button-on" : "radio-button-off"}
                    size={20}
                    color={ativa ? cores.primaria : cores.suave}
                  />
                  <Text style={{ color: cores.texto, marginLeft: 10, flex: 1 }}>
                    {o.texto}
                  </Text>
                </Pressable>
              );
            })}

            <Botao
              titulo="Votar"
              icone="checkmark-circle-outline"
              onPress={votar}
              carregando={enviando}
            />
            <Text style={[estilos.suave, { marginTop: 8, fontSize: 12 }]}>
              Cada unidade tem um voto.
            </Text>
          </>
        ) : resultado ? (
          <>
            {item.opcoes.map((o) => (
              <Barra
                key={o.id}
                texto={o.texto}
                votos={o.votos}
                percentual={o.percentual}
                meu={o.id === item.meuVotoOpcaoId}
              />
            ))}
            <Text style={[estilos.suave, { fontSize: 12 }]}>
              {item.totalVotos} de {item.totalUnidades} unidades votaram.
            </Text>
          </>
        ) : (
          <Text style={estilos.suave}>
            {votou
              ? "Seu voto foi registrado. O resultado não é divulgado."
              : "Esta enquete foi encerrada. O resultado não é divulgado."}
          </Text>
        )}
      </View>
    </View>
  );
}

export default function Enquetes() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      setErro("");
      setItens(await buscarEnquetes());
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function votar(id, opcaoId) {
    const atualizada = await votarEnquete(id, opcaoId);

    setItens((atual) => atual.map((x) => (x.id === atualizada.id ? atualizada : x)));
  }

  return (
    <FlatList
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      data={itens}
      keyExtractor={(i) => String(i.id)}
      refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}
      ListHeaderComponent={<Falha texto={erro} aoTentar={carregar} />}
      ListEmptyComponent={
        carregando || erro ? null : (
          <Vazio
            icone="bar-chart-outline"
            texto="Quando o condomínio abrir uma votação, ela aparece aqui."
          />
        )
      }
      renderItem={({ item }) => <Cartao item={item} aoVotar={votar} />}
    />
  );
}
