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
  buscarEspacos,
  buscarDisponibilidade,
  buscarReservas,
  cancelarReserva,
  criarReserva,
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

const SITUACAO = {
  Pendente: { cor: cores.aviso, fundo: cores.avisoClaro },
  Aprovada: { cor: cores.ok, fundo: cores.okClaro },
  Concluída: { cor: cores.suave, fundo: cores.neutroClaro },
  Recusada: { cor: cores.erro, fundo: cores.erroClaro },
  Cancelada: { cor: cores.suave, fundo: cores.neutroClaro },
};

const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function Chip({ texto, ativo, onPress, desabilitado }) {
  return (
    <Pressable
      onPress={desabilitado ? undefined : onPress}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: ativo ? cores.primaria : cores.borda,
        backgroundColor: ativo ? cores.primaria : cores.card,
        marginRight: 8,
        marginBottom: 8,
        opacity: desabilitado ? 0.35 : 1,
      }}
    >
      <Text
        style={{
          color: ativo ? "#fff" : cores.texto,
          fontWeight: "600",
          fontSize: 13,
          textDecorationLine: desabilitado ? "line-through" : "none",
        }}
      >
        {texto}
      </Text>
    </Pressable>
  );
}

function iso(data) {
  const m = String(data.getMonth() + 1).padStart(2, "0");
  const d = String(data.getDate()).padStart(2, "0");

  return `${data.getFullYear()}-${m}-${d}`;
}

// Próximos 14 dias para escolher.
function proximosDias() {
  const lista = [];

  for (let i = 0; i < 14; i++) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);

    lista.push({
      valor: iso(d),
      texto: `${DIAS_SEMANA[d.getDay()]} ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`,
    });
  }

  return lista;
}

const emMinutos = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);

  return h * 60 + m;
};

const deMinutos = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// Horários de hora em hora entre a abertura e o fechamento.
function horarios(espaco) {
  const lista = [];

  for (
    let m = emMinutos(espaco.horaAbertura);
    m <= emMinutos(espaco.horaFechamento);
    m += 60
  ) {
    lista.push(deMinutos(m));
  }

  return lista;
}

function choca(inicio, fim, ocupados) {
  const i = emMinutos(inicio);
  const f = emMinutos(fim);

  return ocupados.some(
    (o) => i < emMinutos(o.horaFim) && f > emMinutos(o.horaInicio)
  );
}

export default function Reservas() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [aberto, setAberto] = useState(false);
  const [espacos, setEspacos] = useState([]);
  const [espaco, setEspaco] = useState(null);
  const [dia, setDia] = useState(proximosDias()[0].valor);
  const [ocupados, setOcupados] = useState([]);
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [obs, setObs] = useState("");
  const [erroForm, setErroForm] = useState("");
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setErro("");
      setItens(await buscarReservas());
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function abrir() {
    setErroForm("");
    setInicio("");
    setFim("");
    setObs("");
    setEspaco(null);
    setDia(proximosDias()[0].valor);
    setAberto(true);

    try {
      const lista = await buscarEspacos();
      setEspacos(lista);

      if (lista.length === 1) setEspaco(lista[0]);
    } catch (e) {
      setErroForm(e.message);
    }
  }

  // Busca os horários já ocupados sempre que muda o espaço ou o dia.
  useEffect(() => {
    if (!aberto || !espaco) return;

    let ativo = true;

    setInicio("");
    setFim("");

    buscarDisponibilidade(espaco.id, dia)
      .then((d) => ativo && setOcupados(d.ocupados || []))
      .catch((e) => ativo && setErroForm(e.message));

    return () => {
      ativo = false;
    };
  }, [aberto, espaco, dia]);

  async function salvar() {
    setErroForm("");

    if (!espaco) return setErroForm("Escolha o espaço.");
    if (!inicio || !fim) return setErroForm("Escolha o horário de início e de fim.");

    try {
      setSalvando(true);
      await criarReserva({
        espacoId: espaco.id,
        data: dia,
        horaInicio: inicio,
        horaFim: fim,
        observacao: obs.trim() || null,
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
      await cancelarReserva(id);
      await carregar();
    } catch (e) {
      setErro(e.message);
    }
  }

  const horas = espaco ? horarios(espaco) : [];

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        data={itens}
        keyExtractor={(i) => String(i.id)}
        refreshControl={
          <RefreshControl refreshing={carregando} onRefresh={carregar} />
        }
        ListHeaderComponent={<Falha texto={erro} aoTentar={carregar} />}
        ListEmptyComponent={
          carregando || erro ? null : (
            <Vazio
              icone="calendar-outline"
              texto="Reserve a churrasqueira, o salão de festas e outras áreas do condomínio."
            />
          )
        }
        renderItem={({ item }) => {
          const s = SITUACAO[item.situacao] || SITUACAO.Cancelada;
          const ativa = item.situacao === "Pendente" || item.situacao === "Aprovada";

          return (
            <View style={estilos.card}>
              <View style={estilos.linha}>
                <IconeRedondo nome="calendar" cor={s.cor} fundo={s.fundo} />
                <View style={{ flex: 1 }}>
                  <Text style={estilos.titulo}>{item.espacoNome}</Text>
                  <Text style={estilos.suave}>
                    {formatarDia(item.data)} · {item.horaInicio} às {item.horaFim}
                  </Text>
                </View>
                <Selo texto={item.situacao} cor={s.cor} fundo={s.fundo} />
              </View>

              {!!item.motivo && (
                <Text style={[estilos.suave, { marginTop: 10 }]}>
                  Motivo: {item.motivo}
                </Text>
              )}

              {ativa && (
                <View style={{ marginTop: 12 }}>
                  <Botao
                    titulo="Cancelar reserva"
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
          Reservar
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
              maxHeight: "92%",
              width: "100%",
              maxWidth: 560,
              alignSelf: "center",
            }}
          >
            <View style={[estilos.linha, { marginBottom: 16 }]}>
              <Text style={[estilos.titulo, { flex: 1, fontSize: 20 }]}>
                Reservar espaço
              </Text>
              <Pressable onPress={() => setAberto(false)}>
                <Ionicons name="close" size={24} color={cores.suave} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <Erro texto={erroForm} />

              <Text style={[estilos.suave, { marginBottom: 8 }]}>Espaço</Text>
              {espacos.length === 0 ? (
                <Text style={[estilos.suave, { marginBottom: 12 }]}>
                  Nenhum espaço disponível para reserva.
                </Text>
              ) : (
                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  {espacos.map((e) => (
                    <Chip
                      key={e.id}
                      texto={e.nome}
                      ativo={espaco?.id === e.id}
                      onPress={() => setEspaco(e)}
                    />
                  ))}
                </View>
              )}

              {espaco && (
                <View style={{ marginBottom: 12 }}>
                  <Text style={estilos.suave}>
                    Funciona das {espaco.horaAbertura} às {espaco.horaFechamento}
                    {espaco.capacidade ? ` · até ${espaco.capacidade} pessoas` : ""}
                    {espaco.antecedenciaMinimaHoras
                      ? ` · pedir com ${espaco.antecedenciaMinimaHoras} h de antecedência`
                      : ""}
                  </Text>
                  {!!espaco.regras && (
                    <Text style={[estilos.suave, { marginTop: 6 }]}>
                      Regras: {espaco.regras}
                    </Text>
                  )}
                </View>
              )}

              <Text style={[estilos.suave, { marginBottom: 8 }]}>Dia</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {proximosDias().map((d) => (
                  <Chip
                    key={d.valor}
                    texto={d.texto}
                    ativo={dia === d.valor}
                    onPress={() => setDia(d.valor)}
                  />
                ))}
              </ScrollView>

              {espaco && ocupados.length > 0 && (
                <View style={{ marginBottom: 12 }}>
                  <Text style={[estilos.suave, { marginBottom: 4 }]}>
                    Já reservado neste dia:
                  </Text>
                  {ocupados.map((o, i) => (
                    <Text key={i} style={{ color: cores.erro, fontSize: 13 }}>
                      {o.horaInicio} às {o.horaFim}
                      {o.minha ? " (sua reserva)" : ""}
                    </Text>
                  ))}
                </View>
              )}

              {espaco && (
                <>
                  <Text style={[estilos.suave, { marginBottom: 8 }]}>Início</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                    {horas.slice(0, -1).map((h) => (
                      <Chip
                        key={h}
                        texto={h}
                        ativo={inicio === h}
                        desabilitado={choca(h, deMinutos(emMinutos(h) + 60), ocupados)}
                        onPress={() => {
                          setInicio(h);
                          setFim("");
                        }}
                      />
                    ))}
                  </View>

                  {!!inicio && (
                    <>
                      <Text style={[estilos.suave, { marginBottom: 8 }]}>Fim</Text>
                      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                        {horas
                          .filter((h) => emMinutos(h) > emMinutos(inicio))
                          .map((h) => (
                            <Chip
                              key={h}
                              texto={h}
                              ativo={fim === h}
                              desabilitado={choca(inicio, h, ocupados)}
                              onPress={() => setFim(h)}
                            />
                          ))}
                      </View>
                    </>
                  )}
                </>
              )}

              <TextInput
                style={[estilos.input, { marginTop: 4 }]}
                placeholder="Observação (opcional)"
                placeholderTextColor={cores.suave}
                value={obs}
                onChangeText={setObs}
                maxLength={200}
              />

              <Botao
                titulo="Pedir reserva"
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
