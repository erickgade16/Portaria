import React from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { cores } from "../ui";

// Moldura das telas sem login: cartão branco centralizado, como no site.
export default function AcessoCard({ titulo, subtitulo, children }) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: cores.fundo }}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 16,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            width: "100%",
            maxWidth: 420,
            alignSelf: "center",
            backgroundColor: cores.card,
            borderWidth: 1,
            borderColor: cores.borda,
            borderRadius: 12,
            padding: 28,
          }}
        >
          <Image
            source={require("../../assets/icon.png")}
            style={{
              width: 44,
              height: 44,
              borderRadius: 8,
              marginBottom: 16,
            }}
          />

          <Text style={{ fontSize: 24, fontWeight: "700", color: cores.texto }}>
            {titulo}
          </Text>
          <Text style={{ color: cores.suave, marginTop: 6, marginBottom: 22 }}>
            {subtitulo}
          </Text>

          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Rotulo({ texto }) {
  return (
    <Text style={{ color: cores.neutro, fontSize: 13, marginBottom: 6 }}>
      {texto}
    </Text>
  );
}
