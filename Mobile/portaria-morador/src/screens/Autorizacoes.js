import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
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
import {
  buscarAutorizacoes,
  cancelarAutorizacao,
  criarAutorizacao,
} from "../api";
import {
  Botao,
  Erro,
  Falha,
  IconeRedondo,
  Selo,
  Vazio,
  cores,
  estilos,
  formatarDia,
} from "../ui";

const TIPOS = [
  { valor: 1, texto: "Visita", icone: "person" },
  { valor: 2, texto: "Prestador", icone: "construct" },
  { valor: 3, texto: "Entregador", icone: "bicycle" },
  { valor: 4, texto: "Outro", icone: "ellipsis-horizontal" },
];

const SITUACAO = {
  Aguardando: { cor: cores.aviso, fundo: cores.avisoClaro },
  Entrou: { cor: cores.ok, fundo: cores.okClaro },
  Cancelada: { cor: cores.suave, fundo: cores.neutroClaro },
  Vencida: { cor: cores.erro, fundo: cores.erroClaro },
};

function Chip({ texto, ativo, onPress, icone }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: ativo ? cores.primaria : cores.borda,
        backgroundColor: ativo ? cores.primaria : cores.card,
        marginRight: 8,
        marginBottom: 8,
      }}
    >
      {icone && (
        <Ionicons
          name={icone}
          size={15}
          color={ativo ? "#fff" : cores.suave}
          style={{ marginRight: 6 }}
        />
      )}
      <Text
        style={{
          color: ativo ? "#fff" : cores.texto,
          fontWeight: "600",
          fontSize: 13,
        }}
      >
        {texto}
      </Text>
    </Pressable>
  );
}

function intervalo(dias) {
  if (dias === 0) return {};

  const de = new Date();
  de.setHours(0, 0, 0, 0);

  const ate = new Date(de);
  ate.setDate(ate.getDate() + dias);
  ate.setHours(23, 59, 0, 0);

  return { validaDe: de.toISOString(), validaAte: ate.toISOString() };
}

export default function Autorizacoes({ sessao }) {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [aberto, setAberto] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState(0);
  const [filtroSit, setFiltroSit] = useState("Todas");

  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [tipo, setTipo] = useState(1);
  const [dias, setDias] = useState(0);
  const [obs, setObs] = useState("");
  const [erroForm, setErroForm] = useState("");
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setErro("");
      setItens(await buscarAutorizacoes());
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const filtrados = itens.filter(
    (i) =>
      (filtroTipo === 0 || i.tipo === filtroTipo) &&
      (filtroSit === "Todas" || i.situacao === filtroSit)
  );

  function abrir() {
    setNome("");
    setDocumento("");
    setObs("");
    setTipo(1);
    setDias(0);
    setErroForm("");
    setAberto(true);
  }

  async function salvar() {
    setErroForm("");

    if (!nome.trim()) {
      setErroForm("Informe o nome de quem vai chegar.");
      return;
    }

    try {
      setSalvando(true);
      await criarAutorizacao({
        moradorId: sessao.usuarioId,
        nomeVisitante: nome.trim(),
        documento: documento.trim() || null,
        tipo,
        observacao: obs.trim() || null,
        ...intervalo(dias),
      });
      setAberto(false);
      await carregar();
    } catch (e) {
      setErroForm(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function cancelar(id) {
    try {
      await cancelarAutorizacao(id);
      await carregar();
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        data={filtrados}
        keyExtractor={(i) => String(i.id)}
        refreshControl={
          <RefreshControl refreshing={carregando} onRefresh={carregar} />
        }
        ListHeaderComponent={
          <View>
            <Falha texto={erro} aoTentar={carregar} />

            {itens.length > 0 && (
              <View style={{ marginBottom: 4 }}>
                <Text style={[estilos.suave, { marginBottom: 6 }]}>Tipo</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <Chip texto="Todos" ativo={filtroTipo === 0} onPress={() => setFiltroTipo(0)} />
                  {TIPOS.map((t) => (
                    <Chip
                      key={t.valor}
                      texto={t.texto}
                      ativo={filtroTipo === t.valor}
                      onPress={() => setFiltroTipo(t.valor)}
                    />
                  ))}
                </ScrollView>

                <Text style={[estilos.suave, { marginBottom: 6 }]}>Situação</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {["Todas", "Aguardando", "Entrou", "Cancelada", "Vencida"].map((s) => (
                    <Chip
                      key={s}
                      texto={s}
                      ativo={filtroSit === s}
                      onPress={() => setFiltroSit(s)}
                    />
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          carregando || erro ? null : (
            <Vazio
              icone="people-outline"
              texto={
                itens.length > 0
                  ? "Nada encontrado com esses filtros."
                  : "Avise a portaria de quem vai chegar."
              }
            />
          )
        }
        renderItem={({ item }) => {
          const s = SITUACAO[item.situacao] || SITUACAO.Cancelada;
          const t = TIPOS.find((x) => x.valor === item.tipo) || TIPOS[0];

          return (
            <View style={estilos.card}>
              <View style={estilos.linha}>
                <IconeRedondo nome={t.icone} cor={s.cor} fundo={s.fundo} />
                <View style={{ flex: 1 }}>
                  <Text style={estilos.titulo}>{item.nomeVisitante}</Text>
                  <Text style={estilos.suave}>
                    {t.texto}
                    {item.documento ? ` · ${item.documento}` : ""}
                  </Text>
                </View>
                <Selo texto={item.situacao} cor={s.cor} fundo={s.fundo} />
              </View>

              <Text style={[estilos.suave, { marginTop: 10 }]}>
                Válida de {formatarDia(item.validaDe)} a{" "}
                {formatarDia(item.validaAte)}
              </Text>

              {item.situacao === "Aguardando" && (
                <View style={{ marginTop: 12 }}>
                  <Botao
                    titulo="Cancelar"
                    secundario
                    perigo
                    icone="close-circle-outline"
                    onPress={() => cancelar(item.id)}
                  />
                </View>
              )}
            </View>
          );
        }}
      />

      <Pressable
        onPress={abrir}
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
        <Text style={{ color: "#fff", fontWeight: "700", marginLeft: 6 }}>
          Autorizar entrada
        </Text>
      </Pressable>

      <Modal
        visible={aberto}
        transparent
        animationType="slide"
        onRequestClose={() => setAberto(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "rgba(15,23,42,0.45)",
          }}
        >
          <Pressable style={{ flex: 1 }} onPress={() => setAberto(false)} />

          <View
            style={{
              backgroundColor: cores.card,
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              padding: 22,
              maxHeight: "90%",
              width: "100%",
              maxWidth: 560,
              alignSelf: "center",
            }}
          >
            <View style={[estilos.linha, { marginBottom: 16 }]}>
              <Text style={[estilos.titulo, { flex: 1, fontSize: 20 }]}>
                Autorizar entrada
              </Text>
              <Pressable onPress={() => setAberto(false)}>
                <Ionicons name="close" size={24} color={cores.suave} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <Erro texto={erroForm} />

              <TextInput
                style={estilos.input}
                placeholder="Nome de quem vai chegar"
                placeholderTextColor={cores.suave}
                value={nome}
                onChangeText={setNome}
              />
              <TextInput
                style={estilos.input}
                placeholder="Documento (opcional)"
                placeholderTextColor={cores.suave}
                value={documento}
                onChangeText={setDocumento}
              />

              <Text style={[estilos.suave, { marginBottom: 8 }]}>Tipo</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {TIPOS.map((t) => (
                  <Chip
                    key={t.valor}
                    texto={t.texto}
                    icone={t.icone}
                    ativo={tipo === t.valor}
                    onPress={() => setTipo(t.valor)}
                  />
                ))}
              </View>

              <Text style={[estilos.suave, { marginBottom: 8 }]}>Validade</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                <Chip texto="Só hoje" ativo={dias === 0} onPress={() => setDias(0)} />
                <Chip texto="7 dias" ativo={dias === 7} onPress={() => setDias(7)} />
                <Chip texto="30 dias" ativo={dias === 30} onPress={() => setDias(30)} />
              </View>

              <TextInput
                style={[estilos.input, { marginTop: 4 }]}
                placeholder="Observação (opcional)"
                placeholderTextColor={cores.suave}
                value={obs}
                onChangeText={setObs}
              />

              <Botao
                titulo="Avisar a portaria"
                icone="send"
                onPress={salvar}
                carregando={salvando}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
