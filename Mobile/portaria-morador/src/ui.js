import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MSG_SEM_CONEXAO } from "./api";

export const cores = {
  fundo: "#F8FAFC",
  card: "#FFFFFF",
  texto: "#0F172A",
  suave: "#64748B",
  borda: "#E2E8F0",
  primaria: "#2563EB",
  primariaEscura: "#1D4ED8",
  primariaClara: "#EFF6FF",
  menu: "#0F172A",
  erro: "#991B1B",
  erroClaro: "#FEE2E2",
  ok: "#166534",
  okClaro: "#DCFCE7",
  aviso: "#92400E",
  avisoClaro: "#FEF3C7",
  neutro: "#475569",
  neutroClaro: "#F1F5F9",
};

// Mesmas cores dos chips do site (fundo, texto e borda).
const BORDAS = {
  "#FEF3C7": "#FDE68A",
  "#DCFCE7": "#BBF7D0",
  "#FEE2E2": "#FECACA",
  "#F1F5F9": "#E2E8F0",
  "#EFF6FF": "#BFDBFE",
};


export function Botao({
  titulo,
  onPress,
  carregando,
  secundario,
  perigo,
  icone,
}) {
  const cor = perigo ? "#DC2626" : cores.primaria;

  return (
    <Pressable
      onPress={onPress}
      disabled={carregando}
      style={({ pressed }) => [
        estilos.botao,
        secundario
          ? {
              backgroundColor: "#fff",
              borderWidth: 1,
              borderColor: perigo ? "#FECACA" : cores.borda,
            }
          : { backgroundColor: cor },
        (pressed || carregando) && { opacity: 0.75 },
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={secundario ? cor : "#fff"} />
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {icone && (
            <Ionicons
              name={icone}
              size={18}
              color={secundario ? cor : "#fff"}
              style={{ marginRight: 6 }}
            />
          )}
          <Text
            style={{
              color: secundario ? cor : "#fff",
              fontWeight: "700",
              fontSize: 15,
            }}
          >
            {titulo}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function Selo({ texto, cor, fundo }) {
  return (
    <View
      style={[
        estilos.selo,
        {
          backgroundColor: fundo,
          borderColor: BORDAS[fundo] || cores.borda,
        },
      ]}
    >
      <Text style={{ color: cor, fontSize: 12, fontWeight: "600" }}>
        {texto}
      </Text>
    </View>
  );
}

export function IconeRedondo({ nome, cor, fundo }) {
  return (
    <View style={[estilos.icone, { backgroundColor: fundo }]}>
      <Ionicons name={nome} size={20} color={cor} />
    </View>
  );
}

export function Vazio({ icone, texto }) {
  return (
    <View style={{ alignItems: "center", marginTop: 60 }}>
      <View
        style={[
          estilos.icone,
          { width: 64, height: 64, borderRadius: 16, marginRight: 0 },
          { backgroundColor: cores.neutroClaro },
        ]}
      >
        <Ionicons name={icone} size={28} color={cores.suave} />
      </View>
      <Text style={{ color: cores.suave, marginTop: 12 }}>{texto}</Text>
    </View>
  );
}

export function Erro({ texto }) {
  if (!texto) return null;

  return (
    <View
      style={{
        backgroundColor: cores.erroClaro,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#FECACA",
        padding: 12,
        marginBottom: 12,
      }}
    >
      <Text style={{ color: cores.erro, fontWeight: "600" }}>{texto}</Text>
    </View>
  );
}

// Falha ao carregar uma tela: "Sem conexão" quando o servidor não responde,
// ou o motivo do erro, sempre com o botão de tentar de novo.
export function Falha({ texto, aoTentar }) {
  if (!texto) return null;

  const semRede = texto === MSG_SEM_CONEXAO;

  return (
    <View
      style={{
        alignItems: "center",
        paddingVertical: 32,
        paddingHorizontal: 12,
      }}
    >
      <View
        style={[
          estilos.icone,
          {
            width: 64,
            height: 64,
            borderRadius: 16,
            marginRight: 0,
            backgroundColor: semRede ? cores.avisoClaro : cores.erroClaro,
          },
        ]}
      >
        <Ionicons
          name={semRede ? "cloud-offline-outline" : "alert-circle-outline"}
          size={30}
          color={semRede ? cores.aviso : cores.erro}
        />
      </View>

      <Text style={[estilos.titulo, { marginTop: 14, fontSize: 18 }]}>
        {semRede ? "Sem conexão" : "Algo deu errado"}
      </Text>

      <Text
        style={{
          color: cores.suave,
          textAlign: "center",
          marginTop: 6,
          lineHeight: 20,
        }}
      >
        {semRede
          ? "Não conseguimos falar com o servidor. Verifique sua internet e tente de novo."
          : texto}
      </Text>

      {!!aoTentar && (
        <View style={{ marginTop: 18, alignSelf: "stretch" }}>
          <Botao titulo="Tentar de novo" icone="refresh" onPress={aoTentar} />
        </View>
      )}
    </View>
  );
}

// A API manda datas em UTC, mas sem o "Z" no final ("2026-11-27T07:00:00").
// Sem o "Z" o aparelho entende como horário local e mostra 3 horas a mais.
function dataUtc(valor) {
  const texto = String(valor);
  const temFuso = /(Z|[+-]\d{2}:?\d{2})$/.test(texto);

  return new Date(temFuso || !texto.includes("T") ? texto : `${texto}Z`);
}

export function formatarData(valor) {
  if (!valor) return "";
  const d = dataUtc(valor);
  return (
    d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) +
    " · " +
    d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  );
}

// "27 de novembro de 2026 às 04:00" (tela de detalhe do aviso).
export function formatarDataCompleta(valor) {
  if (!valor) return "";
  const d = dataUtc(valor);
  return (
    d.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }) +
    " às " +
    d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  );
}

export function formatarDia(valor) {
  if (!valor) return "";
  return new Date(valor).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
}

export const estilos = StyleSheet.create({
  card: {
    backgroundColor: cores.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: 16,
    marginBottom: 12,
  },
  titulo: { fontSize: 16, fontWeight: "700", color: cores.texto },
  suave: { color: cores.suave, fontSize: 13, marginTop: 3 },
  linha: { flexDirection: "row", alignItems: "center" },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    fontSize: 15,
    color: cores.texto,
  },
  botao: {
    borderRadius: 8,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: "center",
  },
  selo: {
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  icone: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
});

export function formatarTelefone(valor) {
  const d = String(valor || "").replace(/\D/g, "");

  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;

  return valor || "";
}

export function formatarHora(valor) {
  return valor ? String(valor).slice(0, 5) : "";
}

export function Linha({ rotulo, valor }) {
  if (!valor) return null;

  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: cores.borda,
      }}
    >
      <Text style={{ color: cores.suave, fontSize: 14 }}>{rotulo}</Text>
      <Text
        style={{
          color: cores.texto,
          fontSize: 14,
          fontWeight: "600",
          flex: 1,
          textAlign: "right",
          marginLeft: 16,
        }}
      >
        {valor}
      </Text>
    </View>
  );
}

export function mascararTelefone(valor) {
  const d = String(valor || "").replace(/\D/g, "").slice(0, 11);

  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;

  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
