import React, { useEffect, useRef } from "react";
import { ActivityIndicator, Animated, Easing, Text, View } from "react-native";

// Tela de abertura: logo, nome e um carregando discreto, sempre no azul-marinho da marca.
export default function Splash() {
  const opacidade = useRef(new Animated.Value(0)).current;
  const escala = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacidade, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(escala, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacidade, escala]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0F172A",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={{
          alignItems: "center",
          opacity: opacidade,
          transform: [{ scale: escala }],
        }}
      >
        <Animated.Image
          source={require("../../assets/icon.png")}
          style={{ width: 112, height: 112, borderRadius: 26 }}
        />

        <Text
          style={{
            color: "#fff",
            fontSize: 28,
            fontWeight: "700",
            marginTop: 22,
            letterSpacing: 0.5,
          }}
        >
          GadePort
        </Text>

        <Text style={{ color: "#94A3B8", fontSize: 14, marginTop: 4 }}>
          Sua portaria na palma da mão
        </Text>
      </Animated.View>

      <Animated.View style={{ position: "absolute", bottom: 64, opacity: opacidade }}>
        <ActivityIndicator color="#94A3B8" />
      </Animated.View>
    </View>
  );
}
