import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  buscarAutorizacoes,
  cancelarAutorizacao,
  criarAutorizacao,
} from "../api";
import { Botao, Selo, Vazio, cores, estilos, formatarData } from "../ui";

const TIPOS = [
  { valor: 1, texto: "Visita" },
  { valor: 2, texto: "Prestador" },
  { valor: 3, texto: "Entregador" },
  { valor: 4, texto: "Outro" },
];

const NOME_TIPO = { 1: "Visita", 2: "Prestador", 3: "Entregador", 4: "Outro" };

const SITUACAO = {
  Aguardando: cores.aviso,
  Entrou: cores.ok,
  Cancelada: cores.suave,
  Vencida: cores.erro,
};

function Chip({ texto, ativo, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: ativo ? cores.primaria : cores.borda,
        backgroundColor: ativo ? cores.primaria : "#fff",
        marginRight: 8,
        marginBottom: 8,
      }}
    >
      <Text style={{ color: ativo ? "#fff" : cores.texto }}>{texto}</Text>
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
  const [novo, setNovo] = useState(false);

  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [tipo, setTipo] = useState(1);
  const [dias, setDias] = useState(0);
  const [obs, setObs] = useState("");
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

  async function salvar() {
    setErro("");

    if (!nome.trim()) {
      setErro("Informe o nome de quem vai chegar.");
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
      setNome("");
      setDocumento("");
      setObs("");
      setTipo(1);
      setDias(0);
      setNovo(false);
      await carregar();
    } catch (e) {
      setErro(e.message);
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

  const formulario = (
    <View style={estilos.card}>
      <TextInput
        style={estilos.input}
        placeholder="Nome de quem vai chegar"
        value={nome}
        onChangeText={setNome}
      />
      <TextInput
        style={estilos.input}
        placeholder="Documento (opcional)"
        value={documento}
        onChangeText={setDocumento}
      />

      <Text style={estilos.suave}>Tipo</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 6 }}>
        {TIPOS.map((t) => (
          <Chip
            key={t.valor}
            texto={t.texto}
            ativo={tipo === t.valor}
            onPress={() => setTipo(t.valor)}
          />
        ))}
      </View>

      <Text style={estilos.suave}>Validade</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 6 }}>
        <Chip texto="Só hoje" ativo={dias === 0} onPress={() => setDias(0)} />
        <Chip texto="7 dias" ativo={dias === 7} onPress={() => setDias(7)} />
        <Chip texto="30 dias" ativo={dias === 30} onPress={() => setDias(30)} />
      </View>

      <TextInput
        style={[estilos.input, { marginTop: 4 }]}
        placeholder="Observação (opcional)"
        value={obs}
        onChangeText={setObs}
      />

      <Botao titulo="Avisar a portaria" onPress={salvar} carregando={salvando} />
    </View>
  );

  return (
    <FlatList
      contentContainerStyle={{ padding: 16 }}
      data={itens}
      keyExtractor={(i) => String(i.id)}
      refreshControl={
        <RefreshControl refreshing={carregando} onRefresh={carregar} />
      }
      ListHeaderComponent={
        <View>
          {novo ? (
            formulario
          ) : (
            <View style={{ marginBottom: 12 }}>
              <Botao titulo="+ Autorizar entrada" onPress={() => setNovo(true)} />
            </View>
          )}
          {novo && (
            <View style={{ marginBottom: 12 }}>
              <Botao titulo="Fechar" secundario onPress={() => setNovo(false)} />
            </View>
          )}
          {!!erro && (
            <Text style={{ color: cores.erro, marginBottom: 12 }}>{erro}</Text>
          )}
        </View>
      }
      ListEmptyComponent={
        carregando ? null : <Vazio texto="Nenhuma autorização ainda." />
      }
      renderItem={({ item }) => (
        <View style={estilos.card}>
          <View style={estilos.linha}>
            <Text style={estilos.titulo}>{item.nomeVisitante}</Text>
            <Selo
              texto={item.situacao}
              cor={SITUACAO[item.situacao] || cores.suave}
            />
          </View>
          <Text style={estilos.suave}>
            {NOME_TIPO[item.tipo] || "Visita"}
            {item.documento ? ` · ${item.documento}` : ""}
          </Text>
          <Text style={estilos.suave}>
            Válida: {formatarData(item.validaDe)} até{" "}
            {formatarData(item.validaAte)}
          </Text>
          {!!item.dataEntrada && (
            <Text style={estilos.suave}>
              Entrou em {formatarData(item.dataEntrada)}
            </Text>
          )}
          {item.situacao === "Aguardando" && (
            <View style={{ marginTop: 10 }}>
              <Botao
                titulo="Cancelar"
                secundario
                perigo
                onPress={() => cancelar(item.id)}
              />
            </View>
          )}
        </View>
      )}
    />
  );
}
