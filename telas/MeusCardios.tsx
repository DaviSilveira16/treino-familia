import { Botao } from "../componentes/ui/Controles";
import { TextoAcao } from "../componentes/ui/TextoAcao";
import { corDeTexto, cores, tipografia } from "../servicos/tema";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Alert } from "../servicos/alerta";
import { supabase } from "../supabase";
import { registrarMudancaDeDados } from "../servicos/revisaoDados";
import { categoriaDoCardio } from "../servicos/caloriasCardio";
import { medir } from "../servicos/performance";

type Cardio = {
  id: string;
  nome: string;
  tipo: string;
  duracao_min: number | null;
  distancia_km: number | null;
  calorias: number | null;
  observacoes: string | null;
};
type Props = {
  onVoltar: () => void;
  onRegistrar: (cardioId: string) => void;
  corTema?: string;
};
const TIPOS = [
  "Escadas",
  "Esteira",
  "Bicicleta",
  "Caminhada",
  "Corrida",
  "Elíptico",
  "Pilates",
];
const TAMANHO_PAGINA_CARDIOS = 50;
function permiteDistancia(tipo: string) {
  return ["esteira", "caminhada", "corrida", "bicicleta"].includes(
    categoriaDoCardio(tipo),
  );
}

export default function MeusCardios({
  onVoltar,
  onRegistrar,
  corTema = "#35D07F",
}: Props) {
  const [mostrarCadastro, setMostrarCadastro] = useState(false);
  const [cardios, setCardios] = useState<Cardio[]>([]);
  const [usuarioId, setUsuarioId] = useState("");
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState("Escadas");
  const [duracao, setDuracao] = useState("");
  const [distancia, setDistancia] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [editando, setEditando] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [temMaisCardios, setTemMaisCardios] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const offsetCardios = useRef(0);
  const buscandoMaisCardios = useRef(false);

  const carregar = useCallback(async (mostrarCarregando = true) => {
    if (mostrarCarregando) setCarregando(true);
    try {
      const { data: usuarioData, error: erroUsuario } =
        await supabase.auth.getUser();
      if (erroUsuario || !usuarioData.user)
        throw new Error("Entre novamente na sua conta.");
      setUsuarioId(usuarioData.user.id);
      const { data, error } = await medir("cardios.lista", () =>
        supabase
          .from("cardio_activities")
          .select("id, nome, tipo, duracao_min, distancia_km, observacoes")
          .eq("user_id", usuarioData.user.id)
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .range(0, TAMANHO_PAGINA_CARDIOS - 1),
      );
      if (error) throw error;
      offsetCardios.current = 0;
      setCardios((data ?? []) as Cardio[]);
      offsetCardios.current = data?.length ?? 0;
      setTemMaisCardios((data?.length ?? 0) === TAMANHO_PAGINA_CARDIOS);
    } catch (erro) {
      Alert.alert(
        "Erro",
        erro instanceof Error
          ? erro.message
          : "Não foi possível carregar os cardios.",
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  const carregarMais = useCallback(async () => {
    if (buscandoMaisCardios.current || !temMaisCardios || !usuarioId) return;
    buscandoMaisCardios.current = true;
    setCarregandoMais(true);
    try {
      const inicio = offsetCardios.current;
      const { data, error } = await medir("cardios.proxima_pagina", () =>
        supabase.from("cardio_activities")
          .select("id, nome, tipo, duracao_min, distancia_km, observacoes")
          .eq("user_id", usuarioId)
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .range(inicio, inicio + TAMANHO_PAGINA_CARDIOS - 1),
      );
      if (error) throw error;
      const novos = (data ?? []) as Cardio[];
      offsetCardios.current = inicio + novos.length;
      setTemMaisCardios(novos.length === TAMANHO_PAGINA_CARDIOS);
      if (novos.length) setCardios((atuais) => {
        const ids = new Set(atuais.map((item) => item.id));
        return [...atuais, ...novos.filter((item) => !ids.has(item.id))];
      });
    } catch (erro) {
      Alert.alert("Erro", erro instanceof Error ? erro.message : "Não foi possível carregar mais cardios.");
    } finally {
      buscandoMaisCardios.current = false;
      setCarregandoMais(false);
    }
  }, [temMaisCardios, usuarioId]);

  useEffect(() => {
    const espera = setTimeout(() => void carregar(false), 0);
    return () => clearTimeout(espera);
  }, [carregar]);

  function limparFormulario() {
    setMostrarCadastro(false);
    setNome("");
    setTipo("Escadas");
    setDuracao("");
    setDistancia("");
    setObservacoes("");
    setEditando(null);
  }

  function editar(cardio: Cardio) {
    setMostrarCadastro(true);
    setEditando(cardio.id);
    setNome(cardio.nome);
    setTipo(cardio.tipo);
    setDuracao(cardio.duracao_min == null ? "" : String(cardio.duracao_min));
    setDistancia(
      permiteDistancia(cardio.tipo) && cardio.distancia_km != null
        ? String(cardio.distancia_km)
        : "",
    );
    setObservacoes(cardio.observacoes ?? "");
  }

  async function salvar() {
    if (!usuarioId || !nome.trim()) {
      Alert.alert("Atenção", "Informe um nome para o cardio.");
      return;
    }
    const minutos = duracao.trim() ? Number(duracao.replace(",", ".")) : null;
    const km =
      permiteDistancia(tipo) && distancia.trim()
        ? Number(distancia.replace(",", "."))
        : null;
    if (
      (minutos !== null && (!Number.isFinite(minutos) || minutos < 0)) ||
      (km !== null && (!Number.isFinite(km) || km < 0))
    ) {
      Alert.alert(
        "Valores inválidos",
        "Duração e distância, quando aplicável, devem ser números iguais ou maiores que zero.",
      );
      return;
    }
    setSalvando(true);
    try {
      const registro = {
        user_id: usuarioId,
        nome: nome.trim(),
        tipo,
        duracao_min: minutos,
        distancia_km: km,
        observacoes: observacoes.trim() || null,
        updated_at: new Date().toISOString(),
      };
      const resposta = editando
        ? await supabase
            .from("cardio_activities")
            .update(registro)
            .eq("id", editando)
            .eq("user_id", usuarioId)
        : await supabase.from("cardio_activities").insert(registro);
      if (resposta.error) throw resposta.error;
      registrarMudancaDeDados();
      limparFormulario();
      await carregar();
      Alert.alert(
        "Salvo",
        "Cardio salvo como referência para os próximos registros.",
      );
    } catch (erro) {
      Alert.alert(
        "Erro ao salvar",
        erro instanceof Error
          ? erro.message
          : "Não foi possível salvar o cardio.",
      );
    } finally {
      setSalvando(false);
    }
  }

  function excluir(cardio: Cardio) {
    Alert.alert(
      "Excluir cardio",
      `Deseja excluir o modelo “${cardio.nome}”? Os registros antigos do histórico serão preservados.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase
              .from("cardio_activities")
              .delete()
              .eq("id", cardio.id)
              .eq("user_id", usuarioId);
            if (error) Alert.alert("Erro", error.message);
            else {
              registrarMudancaDeDados();
              if (editando === cardio.id) limparFormulario();
              await carregar();
            }
          },
        },
      ],
    );
  }

  return (
    <View style={estilos.container}>
      <FlatList
        accessibilityRole="list"
        accessibilityLabel="Cardios cadastrados"
        style={{ flex: 1 }}
        contentContainerStyle={estilos.conteudo}
        keyboardShouldPersistTaps="handled"
        data={carregando ? [] : cardios}
        onEndReached={() => void carregarMais()}
        onEndReachedThreshold={0.4}
        keyExtractor={(cardio) => cardio.id}
        renderItem={({ item: cardio }) => (
                      <View style={estilos.item}>
              <View style={{ flex: 1 }}>
                <Text style={estilos.nomeCardio}>{cardio.nome}</Text>
                <Text style={estilos.detalhes}>
                  {cardio.tipo}
                  {cardio.duracao_min != null
                    ? ` · ${cardio.duracao_min} min`
                    : ""}
                  {permiteDistancia(cardio.tipo) && cardio.distancia_km != null
                    ? ` · ${cardio.distancia_km} km`
                    : ""}
                </Text>
                {cardio.observacoes ? (
                  <Text style={estilos.detalhes}>{cardio.observacoes}</Text>
                ) : null}
              </View>
              <View style={estilos.acoes}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Registrar sessão de ${cardio.nome}`}
                  disabled={salvando}
                  onPress={() => onRegistrar(cardio.id)}
                >
                  <Text style={[estilos.acao, { color: corDeTexto(corTema) }]}>
                    Registrar sessão
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Editar ${cardio.nome}`} onPress={() => editar(cardio)}>
                  <Text style={[estilos.acao, { color: corDeTexto(corTema) }]}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Excluir ${cardio.nome}`} onPress={() => excluir(cardio)}>
                  <Text style={[estilos.acao, { color: "#F29B9B" }]}>
                    Excluir
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
        )}
        ListHeaderComponent={
          <View>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Voltar" style={estilos.voltar} onPress={onVoltar}>
          <Text style={{ color: corDeTexto(corTema), fontSize: 16, fontWeight: "700" }}>
            ‹ Voltar
          </Text>
        </TouchableOpacity>
        <Text style={[estilos.marca, { color: corDeTexto(corTema) }]}>TREINO FAMÍLIA</Text>
        <Text style={estilos.titulo}>Meus Cardios</Text>
        <Text style={estilos.subtitulo}>
          Cadastre seus cardios e salve valores de referência. Cada sessão
          registrada na Frequência terá uma cópia própria dos dados, preservada
          no Histórico.
        </Text>
        <View style={{ marginBottom: 24 }}><Botao titulo={mostrarCadastro ? "Fechar cadastro de cardio" : "Novo cardio"} primario cor={corTema} onPress={() => setMostrarCadastro(v => !v)} /></View>
        {mostrarCadastro || editando || cardios.length === 0 ? <>
        <View style={estilos.cartao}>
          <Text style={estilos.tituloCartao}>
            {editando ? "Editar cardio" : "Criar ou salvar modelo de cardio"}
          </Text>
          <Text style={estilos.rotulo}>Nome</Text>
          <TextInput
            accessibilityLabel="Nome do cardio"
            style={estilos.input}
            value={nome}
            onChangeText={setNome}
            placeholder="Ex.: Escada pós-treino"
            placeholderTextColor={cores.discreto}
          />
          <Text style={estilos.rotulo}>Tipo</Text>
          <View style={estilos.tipos}>
            {TIPOS.map((item) => (
              <TouchableOpacity
                key={item}
                accessibilityRole="radio"
                accessibilityLabel={`Tipo de cardio: ${item}`}
                accessibilityState={{ checked: tipo === item || (tipo === "Escada" && item === "Escadas") }}
                onPress={() => {
                  setTipo(item);
                  if (!permiteDistancia(item)) setDistancia("");
                }}
                style={[
                  estilos.tipo,
                  (tipo === item ||
                    (tipo === "Escada" && item === "Escadas")) && {
                    borderColor: corTema,
                    backgroundColor: `${corTema}20`,
                  },
                ]}
              >
                <Text
                  style={[
                    estilos.tipoTexto,
                    (tipo === item ||
                      (tipo === "Escada" && item === "Escadas")) && {
                      color: corDeTexto(corTema),
                    },
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={estilos.rotulo}>Duração (minutos)</Text>
          <TextInput
            accessibilityLabel="Duração em minutos"
            style={estilos.input}
            value={duracao}
            onChangeText={setDuracao}
            keyboardType="decimal-pad"
            placeholder="Ex.: 20"
            placeholderTextColor={cores.discreto}
          />
          {permiteDistancia(tipo) ? (
            <>
              <Text style={estilos.rotulo}>Distância (km, opcional)</Text>
              <TextInput
                accessibilityLabel="Distância em quilômetros, opcional"
                style={estilos.input}
                value={distancia}
                onChangeText={setDistancia}
                keyboardType="decimal-pad"
                placeholder="Ex.: 3,5"
                placeholderTextColor={cores.discreto}
              />
            </>
          ) : null}
          <Text style={estilos.descricaoCalorias}>
            As calorias serão estimadas quando você registrar a sessão na
            Frequência, usando seu peso, altura, idade, sexo, duração e
            intensidade. Não é necessário informar calorias manualmente.
          </Text>
          <Text style={estilos.rotulo}>Observações (opcional)</Text>
          <TextInput
            accessibilityLabel="Observações do cardio, opcional"
            style={[estilos.input, estilos.multilinha]}
            value={observacoes}
            onChangeText={setObservacoes}
            multiline
            placeholder="Inclua ritmo, nível ou detalhes"
            placeholderTextColor={cores.discreto}
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={editando ? "Salvar alterações do cardio" : "Salvar modelo de cardio"}
            style={[
              estilos.botao,
              { backgroundColor: corTema },
              salvando && { opacity: 0.6 },
            ]}
            onPress={salvar}
            disabled={salvando}
          >
            {salvando ? (
              <ActivityIndicator color={cores.fundo} />
            ) : (
              <TextoAcao style={estilos.textoBotao}>
                {editando ? "Salvar alterações" : "Salvar modelo de cardio"}
              </TextoAcao>
            )}
          </TouchableOpacity>
          {editando && (
            <TouchableOpacity
              style={estilos.cancelar}
              onPress={limparFormulario}
            >
              <Text style={estilos.textoCancelar}>Cancelar edição</Text>
            </TouchableOpacity>
          )}
        </View>
        </> : null}
        <Text style={estilos.tituloLista}>Cardios cadastrados</Text>
          </View>
        }
        ListEmptyComponent={
          carregando ? (
            <ActivityIndicator accessibilityLabel="Carregando cardios" color={corTema} size="large" />
          ) : cardios.length === 0 ? (
            <Text style={estilos.vazio}>
              Nenhum cardio cadastrado. Crie seu primeiro acima.
            </Text>
          ) : undefined
        }
        ListFooterComponent={carregandoMais ? <ActivityIndicator accessibilityLabel="Carregando mais cardios" color={corTema} style={{ padding: 16 }} /> : undefined}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
      />
    </View>
  );
}
const estilos = StyleSheet.create({
  container: { flex: 1, minHeight: 0, backgroundColor: cores.fundo },
  conteudo: {
    padding: 22,
    paddingTop: Platform.OS === "web" ? 8 : 22,
    paddingBottom: 44,
  },
  voltar: { alignSelf: "flex-start", paddingVertical: 8, marginBottom: 18 },
  marca: { fontSize: tipografia.legenda, fontWeight: "700", letterSpacing: 2, marginBottom: 8 },
  titulo: {
    color: cores.texto,
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
  },
  subtitulo: {
    color: cores.secundario,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 20,
  },
  cartao: {
    backgroundColor: cores.superficie,
    borderColor: cores.borda,
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    marginBottom: 24,
  },
  tituloCartao: {
    color: cores.texto,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 16,
  },
  rotulo: {
    color: "#D9E0DB",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 7,
    marginTop: 12,
  },
  input: {
    backgroundColor: cores.fundo,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: cores.texto,
    fontSize: 16,
  },
  descricaoCalorias: {
    color: cores.secundario,
    fontSize: tipografia.legenda,
    lineHeight: 17,
    marginTop: -5,
    marginBottom: 10,
  },
  multilinha: { minHeight: 78, textAlignVertical: "top" },
  tipos: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tipo: {
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  tipoTexto: { color: "#D9E0DB", fontSize: 13 },
  botao: {
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 20,
  },
  textoBotao: { color: cores.fundo, fontWeight: "700", fontSize: tipografia.campo },
  cancelar: { alignItems: "center", padding: 12 },
  textoCancelar: { color: "#D9E0DB", fontWeight: "600" },
  tituloLista: {
    color: cores.texto,
    fontSize: 19,
    fontWeight: "700",
    marginBottom: 14,
  },
  vazio: {
    color: cores.secundario,
    backgroundColor: cores.superficie,
    borderRadius: 14,
    padding: 18,
    lineHeight: 21,
  },
  item: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 14,
    padding: 15,
    marginBottom: 10,
  },
  nomeCardio: {
    color: cores.texto,
    fontSize: tipografia.campo,
    fontWeight: "700",
    marginBottom: 5,
  },
  detalhes: { color: cores.secundario, fontSize: tipografia.legenda, lineHeight: 18, marginTop: 3 },
  acoes: { gap: 12, alignItems: "flex-end" },
  acao: { fontSize: 13, fontWeight: "700" },
});
