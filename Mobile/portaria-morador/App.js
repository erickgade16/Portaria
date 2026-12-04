import React, { useEffect, useState } from "react";
import { tipoUnidade } from "./src/unidade";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StatusBar,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { buscarPerfil, definirAoExpirar, definirToken } from "./src/api";
import { ativarPush, desativarPush, ouvirToque } from "./src/push";
import {
  lerSessao,
  lerTema,
  limparSessao,
  salvarSessao,
  salvarTema,
} from "./src/storage";
import { aplicarTema, cores } from "./src/ui";
import Login from "./src/screens/Login";
import Splash from "./src/screens/Splash";
import TrocarSenhaObrigatoria from "./src/screens/TrocarSenhaObrigatoria";
import Inicio from "./src/screens/Inicio";
import Perfil from "./src/screens/Perfil";
import Encomendas from "./src/screens/Encomendas";
import Autorizacoes from "./src/screens/Autorizacoes";
import Avisos from "./src/screens/Avisos";
import Reservas from "./src/screens/Reservas";
import Ocorrencias from "./src/screens/Ocorrencias";
import Enquetes from "./src/screens/Enquetes";
import Classificados from "./src/screens/Classificados";
import Servicos from "./src/screens/Servicos";

const ABAS = [
  { id: "inicio", titulo: "Início", icone: "home", pagina: "Início", descricao: "O resumo do seu dia." },
  { id: "encomendas", titulo: "Encomendas", icone: "cube", pagina: "Encomendas", descricao: "Acompanhe o que chegou para o seu apartamento." },
  { id: "autorizacoes", servico: true, titulo: "Visitas", icone: "people", pagina: "Autorização de entrada", descricao: "Avise a portaria de quem vai chegar." },
  { id: "reservas", servico: true, titulo: "Reservas", icone: "calendar", pagina: "Reservas", descricao: "Reserve churrasqueira, salão de festas e outras áreas." },
  { id: "classificados", servico: true, titulo: "Classificados", icone: "storefront", pagina: "Classificados", descricao: "Compre e venda itens entre vizinhos." },
  { id: "enquetes", servico: true, titulo: "Enquetes", icone: "bar-chart", pagina: "Enquetes e votações", descricao: "Vote nas decisões do condomínio." },
  { id: "ocorrencias", servico: true, titulo: "Chamados", icone: "construct", pagina: "Ocorrências", descricao: "Registre problemas no condomínio e acompanhe a solução." },
  { id: "avisos", titulo: "Avisos", icone: "notifications", pagina: "Avisos", descricao: "Recados da portaria e comunicados do condomínio." },
  { id: "servicos", titulo: "Serviços", icone: "grid", pagina: "Serviços", descricao: "Tudo o que você pode fazer pelo aplicativo." },
  { id: "perfil", titulo: "Perfil", icone: "person", pagina: "Meu perfil", descricao: "Seus dados e o horário da portaria." },
];

// Abas que aparecem na barra de baixo, na ordem. As demais (servico: true)
// ficam dentro de "Serviços".
const NA_BARRA = ["inicio", "encomendas", "avisos", "servicos", "perfil"];

function iniciais(nome) {
  return (nome || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export default function App() {
  const [sessao, setSessao] = useState(null);
  const [iniciando, setIniciando] = useState(true);
  const [splashVisto, setSplashVisto] = useState(false);
  // Senha digitada no login, só em memória: usada no 1º acesso (senha provisória).
  const [senhaProvisoria, setSenhaProvisoria] = useState(null);
  const [aba, setAba] = useState("inicio");
  const [avisoLogin, setAvisoLogin] = useState("");
  const [tema, setTema] = useState("claro");

  // Antes de montar as telas: elas leem as cores a cada renderização.
  aplicarTema(tema);

  function alternarTema() {
    const novo = tema === "escuro" ? "claro" : "escuro";

    setTema(novo);
    salvarTema(novo);
  }

  async function sair() {
    setAvisoLogin("");
    definirToken(null);
    await limparSessao();
    setSessao(null);
  }

  // Sessão vencida (a API respondeu 401): volta ao login explicando o motivo.
  async function expirou() {
    await sair();
    setAvisoLogin("Sua sessão expirou. Entre novamente para continuar.");
  }

  // Sair pelo botão: avisa o servidor para parar de mandar notificações.
  async function sairManual() {
    await desativarPush();
    await sair();
  }

  // Com o morador logado: pede permissão, registra o aparelho e abre a aba
  // de avisos quando ele toca na notificação.
  useEffect(() => {
    if (!sessao?.token) return undefined;

    ativarPush();

    return ouvirToque(setAba);
  }, [sessao?.token]);

  // Pega do servidor as abas ligadas para o condomínio (o SuperAdmin pode
  // mudar depois do login do morador).
  useEffect(() => {
    if (!sessao?.token) return undefined;

    let cancelado = false;

    buscarPerfil()
      .then(async (perfil) => {
        if (cancelado || !Array.isArray(perfil?.modulosDesativados)) return;

        const atual = (sessao.modulosDesativados ?? []).join(",");

        if (atual === perfil.modulosDesativados.join(",")) return;

        const nova = { ...sessao, modulosDesativados: perfil.modulosDesativados };

        await salvarSessao(nova);
        setSessao(nova);
      })
      .catch(() => {});

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessao?.token]);

  // A tela de abertura fica pelo menos um instante, mesmo que a sessão carregue rápido.
  useEffect(() => {
    const t = setTimeout(() => setSplashVisto(true), 1600);

    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    definirAoExpirar(expirou);

    (async () => {
      setTema(await lerTema());

      const salva = await lerSessao();

      if (salva?.token) {
        definirToken(salva.token);
        setSessao(salva);
      }

      setIniciando(false);
    })();
  }, []);

  async function aoEntrar(nova, senhaDigitada) {
    setSenhaProvisoria(nova.deveTrocarSenha ? senhaDigitada : null);
    definirToken(nova.token);
    await salvarSessao(nova);
    setAba("inicio");
    setAvisoLogin("");
    setSessao(nova);
  }

  if (iniciando || !splashVisto) {
    return <Splash />;
  }

  if (!sessao) {
    return <Login aoEntrar={aoEntrar} aviso={avisoLogin} />;
  }

  // A portaria definiu a senha: o morador cria a própria antes de usar o app.
  if (sessao.deveTrocarSenha) {
    return (
      <TrocarSenhaObrigatoria
        senhaProvisoria={senhaProvisoria}
        aoConcluir={async () => {
          const atualizada = { ...sessao, deveTrocarSenha: false };

          await salvarSessao(atualizada);
          setSenhaProvisoria(null);
          setSessao(atualizada);
        }}
        sair={sairManual}
      />
    );
  }

  const apto = [
    sessao.bloco ? `${tipoUnidade(sessao.tipoUnidade).bloco} ${sessao.bloco}` : null,
    sessao.numeroApartamento
      ? `${tipoUnidade(sessao.tipoUnidade).abrev} ${sessao.numeroApartamento}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  // Abas desligadas pelo SuperAdmin para este condomínio. O Perfil fica sempre.
  const desativados = sessao.modulosDesativados ?? [];
  const ligada = (a) => !desativados.includes(`app.${a.id}`);
  const servicosVisiveis = ABAS.filter((a) => a.servico && ligada(a));
  const abasVisiveis = ABAS.filter((a) => {
    if (a.id === "perfil") return true;
    if (a.id === "servicos") return servicosVisiveis.length > 0;

    return ligada(a);
  });
  const abaAtiva = abasVisiveis.some((a) => a.id === aba)
    ? aba
    : abasVisiveis[0].id;
  const emServico = Boolean(ABAS.find((a) => a.id === abaAtiva)?.servico);
  const abaDaBarra = emServico ? "servicos" : abaAtiva;
  const barra = NA_BARRA.map((id) =>
    abasVisiveis.find((a) => a.id === id)
  ).filter(Boolean);

  return (
    <View style={{ flex: 1, backgroundColor: cores.fundo }}>
      <StatusBar barStyle="light-content" />

      <View
        style={{
          backgroundColor: cores.menu,
          // iPhone: StatusBar.currentHeight não existe; reserva o espaço da
          // barra de status/Dynamic Island para o cabeçalho não ficar por baixo.
          paddingTop:
            Platform.OS === "ios" ? 58 : (StatusBar.currentHeight || 0) + 14,
          paddingHorizontal: 16,
          paddingBottom: 14,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Image
            source={require("./assets/icon.png")}
            style={{ width: 40, height: 40, borderRadius: 8, marginRight: 12 }}
          />

          <View style={{ flex: 1 }}>
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>
              GadePort App
            </Text>
            <Text style={{ color: "#94A3B8", fontSize: 12 }}>
              {[sessao.nomeCondominio, apto].filter(Boolean).join(" · ")}
            </Text>
          </View>

          <Pressable
            onPress={() => setAba("perfil")}
            style={{ flexDirection: "row", alignItems: "center" }}
          >
            <Text style={{ color: "#94A3B8", marginRight: 8, fontSize: 13 }}>
              {sessao.nome.split(" ")[0]}
            </Text>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: "#1E293B",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>
                {iniciais(sessao.nome)}
              </Text>
            </View>
          </Pressable>
        </View>
      </View>

      <View
        style={{
          width: "100%",
          maxWidth: 720,
          alignSelf: "center",
          paddingHorizontal: 16,
          paddingTop: 20,
        }}
      >
        {emServico && (
          <Pressable
            onPress={() => setAba("servicos")}
            hitSlop={10}
            style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}
          >
            <Ionicons name="chevron-back" size={18} color={cores.primaria} />
            <Text style={{ color: cores.primaria, fontWeight: "600" }}>Serviços</Text>
          </Pressable>
        )}
        <Text style={{ fontSize: 24, fontWeight: "700", color: cores.texto }}>
          {ABAS.find((a) => a.id === abaAtiva).pagina}
        </Text>
        <Text style={{ color: cores.suave, marginTop: 2 }}>
          {ABAS.find((a) => a.id === abaAtiva).descricao}
        </Text>
      </View>

      <View style={{ flex: 1, width: "100%", maxWidth: 720, alignSelf: "center" }}>
        {abaAtiva === "inicio" && (
          <Inicio
            sessao={sessao}
            irPara={setAba}
            modulos={abasVisiveis.map((a) => a.id)}
          />
        )}
        {abaAtiva === "encomendas" && <Encomendas />}
        {abaAtiva === "autorizacoes" && <Autorizacoes sessao={sessao} />}
        {abaAtiva === "reservas" && <Reservas />}
        {abaAtiva === "ocorrencias" && <Ocorrencias />}
        {abaAtiva === "classificados" && <Classificados />}
        {abaAtiva === "enquetes" && <Enquetes />}
        {abaAtiva === "avisos" && <Avisos />}
        {abaAtiva === "servicos" && (
          <Servicos itens={servicosVisiveis} abrir={setAba} />
        )}
        {abaAtiva === "perfil" && <Perfil
            sessao={sessao}
            sair={sairManual}
            tema={tema}
            alternarTema={alternarTema}
          />}
      </View>

      <View style={{ backgroundColor: cores.card, paddingBottom: Platform.OS === "ios" ? 20 : 0 }}>
        <View
          style={{
            flexDirection: "row",
            paddingVertical: 8,
            borderTopWidth: 1,
            borderTopColor: cores.borda,
          }}
        >
          {barra.map((a) => {
            const ativa = abaDaBarra === a.id;

            return (
              <Pressable
                key={a.id}
                onPress={() => setAba(a.id)}
                style={{ flex: 1, alignItems: "center", paddingVertical: 4 }}
              >
                <View
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 5,
                    borderRadius: 8,
                    backgroundColor: ativa ? cores.primariaClara : "transparent",
                  }}
                >
                  <Ionicons
                    name={ativa ? a.icone : `${a.icone}-outline`}
                    size={22}
                    color={ativa ? cores.primaria : cores.suave}
                  />
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    fontSize: 11,
                    marginTop: 2,
                    fontWeight: ativa ? "700" : "500",
                    color: ativa ? cores.primaria : cores.suave,
                  }}
                >
                  {a.titulo}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
