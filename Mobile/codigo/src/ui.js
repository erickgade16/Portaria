import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export const cores = {
  fundo: "#F1F5F9",
  card: "#FFFFFF",
  texto: "#0F172A",
  suave: "#64748B",
  borda: "#E2E8F0",
  primaria: "#2563EB",
  erro: "#DC2626",
  ok: "#16A34A",
  aviso: "#D97706",
};

export function Botao({ titulo, onPress, carregando, secundario, perigo }) {
  const cor = perigo ? cores.erro : cores.primaria;

  return (
    <Pressable
      onPress={onPress}
      disabled={carregando}
      style={[
        estilos.botao,
        secundario
          ? { backgroundColor: "#fff", borderWidth: 1, borderColor: cor }
          : { backgroundColor: cor },
        carregando && { opacity: 0.6 },
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={secundario ? cor : "#fff"} />
      ) : (
        <Text style={{ color: secundario ? cor : "#fff", fontWeight: "600" }}>
          {titulo}
        </Text>
      )}
    </Pressable>
  );
}

export function Selo({ texto, cor }) {
  return (
    <View style={[estilos.selo, { backgroundColor: cor + "22" }]}>
      <Text style={{ color: cor, fontSize: 12, fontWeight: "600" }}>
        {texto}
      </Text>
    </View>
  );
}

export function Vazio({ texto }) {
  return (
    <Text style={{ textAlign: "center", color: cores.suave, marginTop: 40 }}>
      {texto}
    </Text>
  );
}

export function formatarData(valor) {
  if (!valor) return "";
  const d = new Date(valor);
  return d.toLocaleDateString("pt-BR") +
    " " +
    d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export const estilos = StyleSheet.create({
  card: {
    backgroundColor: cores.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  titulo: { fontSize: 16, fontWeight: "700", color: cores.texto },
  suave: { color: cores.suave, fontSize: 13, marginTop: 2 },
  linha: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 15,
  },
  botao: {
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  selo: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
});
