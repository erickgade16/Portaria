import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { buscarPerfil } from "../api";
import { Botao, Erro, Linha, cores, estilos, formatarHora, formatarTelefone } from "../ui";

function iniciais(nome) {
  return (nome || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export default function Perfil({ sessao, sair }) {
  const [perfil, setPerfil] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    buscarPerfil()
      .then(setPerfil)
      .catch((e) => setErro(e.message));
  }, []);

  const horario =
    perfil?.horarioAbertura && perfil?.horarioFechamento
      ? `${formatarHora(perfil.horarioAbertura)} às ${formatarHora(perfil.horarioFechamento)}`
      : "";

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <Erro texto={erro} />

      <View style={[estilos.card, { alignItems: "center" }]}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 16,
            backgroundColor: cores.primaria,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 12,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 26, fontWeight: "700" }}>
            {iniciais(sessao.nome)}
          </Text>
        </View>
        <Text style={[estilos.titulo, { fontSize: 20 }]}>
          {perfil?.nome || sessao.nome}
        </Text>
        <Text style={estilos.suave}>Morador</Text>
      </View>

      <View style={estilos.card}>
        <Text style={[estilos.titulo, { marginBottom: 4 }]}>Meus dados</Text>
        <Linha rotulo="WhatsApp" valor={formatarTelefone(perfil?.whatsApp)} />
        <Linha rotulo="Condomínio" valor={perfil?.nomeCondominio} />
        <Linha rotulo="Bloco" valor={perfil?.bloco} />
        <Linha rotulo="Apartamento" valor={perfil?.numeroApartamento} />
      </View>

      {!!horario && (
        <View style={estilos.card}>
          <Text style={[estilos.titulo, { marginBottom: 4 }]}>Portaria</Text>
          <Linha rotulo="Funcionamento" valor={horario} />
        </View>
      )}

      <Botao titulo="Sair" icone="log-out-outline" secundario perigo onPress={sair} />
    </ScrollView>
  );
}
