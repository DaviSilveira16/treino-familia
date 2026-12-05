import { corDeTexto, cores, tipografia } from "../servicos/tema";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Platform,
  PanResponder,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { supabase } from "../supabase";
import { GraficoEvolucaoExercicio } from "../componentes/GraficoEvolucaoExercicio";
import { obterRevisaoDeDados } from "../servicos/revisaoDados";
import { carregarTodasPorId, criarControleConsultas } from "../servicos/paginacaoHistorico";
import {
  analisarHistorico,
  gerarSugestoes,
  extrairEsforco,
  type AnaliseHistorico,
  type Recorde,
  type PontoEvolucao,
} from "../servicos/analiseTreinos";

type Props = { onVoltar: () => void; corTema?: string };
type Sessao = {
  id: string;
  started_at: string;
  status: string | null;
  notes?: string | null;
};
type Serie = {
  id: string;
  session_id: string;
  exercise_id: string | null;
  exercise_name: string | null;
  set_number: number;
  reps: number;
  weight_kg: number;
};
type Ponto = PontoEvolucao;

function normalizar(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}
function formatarData(valor: string) {
  return new Date(valor).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
function nomeRecorde(tipo: Recorde["tipo"]) {
  return tipo === "carga"
    ? "Maior carga"
    : tipo === "repeticoes"
      ? "Mais repetições na mesma carga"
      : "Maior volume";
}
function unidadeRecorde(tipo: Recorde["tipo"]) {
  return tipo === "carga" ? "kg" : tipo === "repeticoes" ? "reps" : "kg·reps";
}
function formatarNumero(valor: number, casas = 1) {
  return Number(valor).toLocaleString("pt-BR", {
    maximumFractionDigits: casas,
  });
}

export default function EvolucaoTreinos({
  onVoltar,
  corTema = "#35D07F",
}: Props) {
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");
  const [analise, setAnalise] = useState<AnaliseHistorico | null>(null);
  const [notasPorSessao, setNotasPorSessao] = useState<Record<string, string>>(
    {},
  );
  const [pontosPorExercicio, setPontosPorExercicio] = useState<
    Record<string, { nome: string; pontos: Ponto[] }>
  >({});
  const [exercicioSelecionado, setExercicioSelecionado] = useState("");
  const [buscaExercicio, setBuscaExercicio] = useState("");
  const [larguraSeletor, setLarguraSeletor] = useState(0);
  const seletorRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const posicoesExerciciosRef = useRef<
    Record<string, { x: number; width: number }>
  >({});
  const selecionadoRef = useRef(exercicioSelecionado);

  const ultimaConsultaRef = useRef(0);
  const ultimaRevisaoRef = useRef(-1);
  const dadosCarregadosRef = useRef(false);
  const controleConsultas = useRef(criarControleConsultas());
  const carregar = useCallback(async (atualizacao = false) => {
    const consulta = controleConsultas.current.iniciar();
    if (atualizacao) setAtualizando(true);
    else if (!dadosCarregadosRef.current) setCarregando(true);
    setErro("");
    try {
      const { data: usuarioData, error: erroUsuario } =
        await supabase.auth.getUser();
      if (!consulta.atual()) return;
      if (erroUsuario || !usuarioData.user)
        throw new Error("Entre novamente na sua conta.");
      const idUsuario = usuarioData.user.id;
      // Chaves únicas evitam truncamento pelo limite REST e deslocamento de offsets.
      // A análise reordena cronologicamente antes de calcular pontos e recordes.
      const [sessoes, series] = await Promise.all([
        carregarTodasPorId<Sessao>((cursor) => {
          let pedido = supabase.from("workout_sessions")
            .select("id, started_at, status, notes")
            .eq("user_id", idUsuario)
            .order("id", { ascending: true }).limit(500)
            .abortSignal(consulta.signal);
          if (cursor) pedido = pedido.gt("id", cursor);
          return pedido;
        }, consulta.signal),
        carregarTodasPorId<Serie>((cursor) => {
          let pedido = supabase.from("workout_sets")
            .select("id, session_id, exercise_id, exercise_name, set_number, reps, weight_kg")
            .eq("user_id", idUsuario)
            .order("id", { ascending: true }).limit(500)
            .abortSignal(consulta.signal);
          if (cursor) pedido = pedido.gt("id", cursor);
          return pedido;
        }, consulta.signal),
      ]);
      if (!consulta.atual()) return;
      const resultadoAnalise = analisarHistorico(
        sessoes,
        series,
      );
      const porNome = resultadoAnalise.porExercicio;
      setAnalise(resultadoAnalise);
      setNotasPorSessao(
        Object.fromEntries(sessoes.map((item) => [item.id, item.notes ?? ""])),
      );
      const exercicioAtual = selecionadoRef.current;
      const atual =
        exercicioAtual && porNome[exercicioAtual]
          ? exercicioAtual
          : (Object.keys(porNome).sort((a, b) =>
              porNome[a].nome.localeCompare(porNome[b].nome, "pt-BR"),
            )[0] ?? "");
      setPontosPorExercicio(porNome);
      setExercicioSelecionado(atual);
      ultimaConsultaRef.current = Date.now();
      ultimaRevisaoRef.current = obterRevisaoDeDados();
      dadosCarregadosRef.current = true;
    } catch (e) {
      if (!consulta.atual()) return;
      setErro(
        e instanceof Error
          ? e.message
          : "Não foi possível carregar a evolução dos exercícios.",
      );
    } finally {
      if (consulta.atual()) {
        setCarregando(false);
        setAtualizando(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (
        Date.now() - ultimaConsultaRef.current < 12000 &&
        ultimaRevisaoRef.current === obterRevisaoDeDados()
      )
        return;
      const espera = setTimeout(() => {
        void carregar();
      }, 80);
      return () => {
        clearTimeout(espera);
        controleConsultas.current.cancelar();
      };
    }, [carregar]),
  );

  const nomes = useMemo(
    () =>
      Object.keys(pontosPorExercicio).sort((a, b) =>
        pontosPorExercicio[a].nome.localeCompare(
          pontosPorExercicio[b].nome,
          "pt-BR",
        ),
      ),
    [pontosPorExercicio],
  );
  const nomesRef = useRef(nomes);
  const nomesVisiveis = useMemo(
    () =>
      nomes.filter((chave) =>
        normalizar(pontosPorExercicio[chave].nome).includes(
          normalizar(buscaExercicio),
        ),
      ),
    [nomes, pontosPorExercicio, buscaExercicio],
  );
  useLayoutEffect(() => { nomesRef.current = nomesVisiveis; }, [nomesVisiveis]);

  const selecaoVisivel = nomesVisiveis.includes(exercicioSelecionado) ? exercicioSelecionado : (nomesVisiveis[0] ?? "");
  useLayoutEffect(() => { selecionadoRef.current = selecaoVisivel; }, [selecaoVisivel]);
  const indiceSelecionado = nomesVisiveis.indexOf(selecaoVisivel);
  const rolarParaExercicioSelecionado = useCallback(
    (chave: string) => {
      const posicao = posicoesExerciciosRef.current[chave];
      const largura = larguraSeletor;
      if (!posicao || largura <= 0 || !seletorRef.current) return;
      const x = Math.max(0, posicao.x - (largura - posicao.width) / 2);
      seletorRef.current.scrollTo({ x, animated: true });
    },
    [larguraSeletor],
  );

  useEffect(() => {
    if (!selecaoVisivel) return;
    rolarParaExercicioSelecionado(selecaoVisivel);
  }, [
    selecaoVisivel,
    larguraSeletor,
    nomesVisiveis,
    rolarParaExercicioSelecionado,
  ]);

  const selecionarAnterior = useCallback(() => {
    if (indiceSelecionado > 0)
      setExercicioSelecionado(nomesVisiveis[indiceSelecionado - 1]);
  }, [indiceSelecionado, nomesVisiveis]);
  const selecionarProximo = useCallback(() => {
    if (
      indiceSelecionado >= 0 &&
      indiceSelecionado < nomesVisiveis.length - 1
    ) {
      setExercicioSelecionado(nomesVisiveis[indiceSelecionado + 1]);
    }
  }, [indiceSelecionado, nomesVisiveis]);
  const gestoExercicios = useMemo(
    () =>
      // PanResponder apenas registra os callbacks; refs são lidos durante o gesto.
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evento, gesto) =>
          Math.abs(gesto.dx) >= 18 &&
          Math.abs(gesto.dx) > Math.abs(gesto.dy) * 1.2,
        onMoveShouldSetPanResponderCapture: (_evento, gesto) =>
          Math.abs(gesto.dx) >= 18 &&
          Math.abs(gesto.dx) > Math.abs(gesto.dy) * 1.2,
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: (_evento, gesto) => {
          const lista = nomesRef.current;
          const indice = lista.indexOf(selecionadoRef.current);
          if (gesto.dx <= -35 && indice >= 0 && indice < lista.length - 1) {
            setExercicioSelecionado(lista[indice + 1]);
          } else if (gesto.dx >= 35 && indice > 0) {
            setExercicioSelecionado(lista[indice - 1]);
          }
        },
      }),
    [],
  );
  const pontos = useMemo(
    () => pontosPorExercicio[selecaoVisivel]?.pontos ?? [],
    [pontosPorExercicio, selecaoVisivel],
  );
  // Os gráficos não precisam recalcular máximos e sugestões a cada letra digitada na busca.
  const { sugestoes, maiorVolume } =
    useMemo(() => {
      const ultimaSessao = pontos[pontos.length - 1];
      const esforcoRecente = ultimaSessao
        ? extrairEsforco(notasPorSessao[ultimaSessao.id])
        : undefined;
      let volume = 1;
      for (const ponto of pontos) {
        volume = Math.max(volume, ponto.volume);
      }
      return {
        sugestoes: gerarSugestoes(
          pontosPorExercicio[selecaoVisivel]?.nome ?? "exercício",
          pontos,
          esforcoRecente,
        ),
        maiorVolume: volume,
      };
    }, [pontos, pontosPorExercicio, selecaoVisivel, notasPorSessao]);
  const recordesExercicio = useMemo(
    () =>
      (analise?.recordes ?? [])
        .filter((item) => item.chave === selecaoVisivel)
        .slice(-8)
        .reverse(),
    [analise, selecaoVisivel],
  );
  const recordesRecentes = useMemo(
    () => (analise?.recordes ?? []).slice(-5).reverse(),
    [analise],
  );
  const primeiro = pontos[0];
  const ultimo = pontos[pontos.length - 1];
  const progressoCarga =
    primeiro && ultimo ? ultimo.cargaMaxima - primeiro.cargaMaxima : 0;

  if (carregando)
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={corTema} />
        <Text style={estilos.secundario}>Carregando evolução...</Text>
      </View>
    );

  return (
    <View style={estilos.container}>
      <StatusBar hidden={true} barStyle="light-content" />
      <ScrollView
        contentContainerStyle={estilos.conteudo}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity style={estilos.voltar} onPress={onVoltar}>
          <Text style={[estilos.textoVoltar, { color: corDeTexto(corTema) }]}>
            ‹ Voltar
          </Text>
        </TouchableOpacity>
        <Text style={[estilos.marca, { color: corDeTexto(corTema) }]}>TREINO FAMÍLIA</Text>
        <Text style={estilos.titulo}>Evolução dos treinos</Text>
        <Text style={estilos.subtitulo}>
          Compare cargas, repetições e volume registrados em cada sessão. Os
          registros antigos não são alterados.
        </Text>
        <TouchableOpacity
          onPress={() => carregar(true)}
          style={estilos.atualizar}
        >
          <Text style={[estilos.textoAtualizar, { color: corDeTexto(corTema) }]}>
            {atualizando ? "Atualizando..." : "↻ Atualizar dados"}
          </Text>
        </TouchableOpacity>
        {erro ? <Text style={estilos.erro}>{erro}</Text> : null}
        {analise ? (
          <View style={estilos.cartao}>
            <Text style={estilos.tituloCartao}>Seu histórico em números</Text>
            <View style={estilos.gradeIndicadores}>
              <View style={estilos.indicador}>
                <Text style={estilos.rotulo}>TREINOS EM 30 DIAS</Text>
                <Text style={[estilos.numeroIndicador, { color: corDeTexto(corTema) }]}>
                  {analise.treinos30Dias}
                </Text>
                <Text style={estilos.secundario}>
                  Período anterior: {analise.treinos30DiasAnteriores}
                </Text>
              </View>
              <View style={estilos.indicador}>
                <Text style={estilos.rotulo}>NOVOS RECORDES</Text>
                <Text style={[estilos.numeroIndicador, { color: corDeTexto(corTema) }]}>
                  {analise.recordes30Dias}
                </Text>
                <Text style={estilos.secundario}>Últimos 30 dias</Text>
              </View>
            </View>
            {analise.treinos30Dias >= 3 &&
            analise.treinos30DiasAnteriores >= 3 &&
            Math.abs(analise.treinos30Dias - analise.treinos30DiasAnteriores) <=
              1 ? (
              <Text style={estilos.secundario}>
                Sua frequência ficou semelhante nos dois períodos de 30 dias.
                Isso é uma observação, não uma meta.
              </Text>
            ) : null}
            <Text style={estilos.secundario}>
              Sem metas: estes números apenas descrevem seus treinos realizados
              e os recordes registrados.
            </Text>
          </View>
        ) : null}
        {recordesRecentes.length ? (
          <View style={estilos.cartao}>
            <Text style={estilos.tituloCartao}>🏆 Conquistas recentes</Text>
            {recordesRecentes.map((r, indice) => (
              <View
                key={`${r.chave}-${r.data}-${r.tipo}-${indice}`}
                style={estilos.linhaDetalhe}
              >
                <View style={{ flex: 1 }}>
                  <Text style={estilos.textoDetalhe}>{analise?.porExercicio[r.chave]?.nome ?? r.nome}</Text>
                  <Text style={estilos.secundario}>
                    {formatarData(r.data)} · {nomeRecorde(r.tipo)}
                  </Text>
                </View>
                <Text style={[estilos.textoDetalhe, { color: corDeTexto(corTema) }]}>
                  {formatarNumero(r.valor)} {unidadeRecorde(r.tipo)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        {nomes.length === 0 ? (
          <View style={estilos.cartao}>
            <Text style={estilos.tituloCartao}>
              Ainda não há séries registradas
            </Text>
            <Text style={estilos.secundario}>
              Quando você registrar séries no calendário ou concluir um treino
              no modo ativo, os gráficos aparecerão aqui.
            </Text>
          </View>
        ) : (
          <>
            <Text style={estilos.tituloSecao}>Selecione um exercício</Text>
            <View style={estilos.buscaContainer}>
              <Text style={estilos.iconeBusca}>⌕</Text>
              <TextInput
                value={buscaExercicio}
                onChangeText={setBuscaExercicio}
                placeholder="Pesquisar exercício..."
                placeholderTextColor={cores.discreto}
                accessibilityLabel="Pesquisar exercício"
                returnKeyType="search"
                style={estilos.campoBusca}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {buscaExercicio.length > 0 ? (
                <TouchableOpacity
                  onPress={() => setBuscaExercicio("")}
                  accessibilityLabel="Limpar pesquisa"
                  style={estilos.limparBusca}
                >
                  <Text style={estilos.textoLimparBusca}>×</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <View style={estilos.navegacaoExercicios}>
              <TouchableOpacity
                accessibilityLabel="Exercício anterior"
                disabled={indiceSelecionado <= 0}
                onPress={selecionarAnterior}
                style={[
                  estilos.setaExercicio,
                  indiceSelecionado <= 0 && estilos.setaDesabilitada,
                ]}
              >
                <Text style={estilos.textoSeta}>‹</Text>
              </TouchableOpacity>
              <Text style={estilos.contadorExercicio}>
                {indiceSelecionado >= 0
                  ? `${indiceSelecionado + 1} de ${nomesVisiveis.length}`
                  : `0 de ${nomesVisiveis.length}`}
              </Text>
              <TouchableOpacity
                accessibilityLabel="Próximo exercício"
                disabled={
                  indiceSelecionado < 0 ||
                  indiceSelecionado >= nomesVisiveis.length - 1
                }
                onPress={selecionarProximo}
                style={[
                  estilos.setaExercicio,
                  (indiceSelecionado < 0 ||
                    indiceSelecionado >= nomesVisiveis.length - 1) &&
                    estilos.setaDesabilitada,
                ]}
              >
                <Text style={estilos.textoSeta}>›</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              ref={seletorRef}
              horizontal
              nestedScrollEnabled
              directionalLockEnabled
              showsHorizontalScrollIndicator
              contentContainerStyle={estilos.seletor}
              style={estilos.listaSeletor}
              onLayout={(evento) =>
                setLarguraSeletor(evento.nativeEvent.layout.width)
              }
            >
              {nomesVisiveis.map((chave) => (
                <TouchableOpacity
                  key={chave}
                  onPress={() => setExercicioSelecionado(chave)}
                  onLayout={(evento) => {
                    const { x, width } = evento.nativeEvent.layout;
                    posicoesExerciciosRef.current[chave] = { x, width };
                    if (chave === selecionadoRef.current)
                      rolarParaExercicioSelecionado(chave);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: selecaoVisivel === chave,
                  }}
                  style={[
                    estilos.botaoExercicio,
                    selecaoVisivel === chave && {
                      borderColor: corTema,
                      backgroundColor: `${corTema}20`,
                      borderWidth: 2,
                    },
                  ]}
                >
                  <Text
                    style={[
                      estilos.textoExercicio,
                      selecaoVisivel === chave && { color: corDeTexto(corTema) },
                    ]}
                  >
                    {pontosPorExercicio[chave].nome}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {nomesVisiveis.length === 0 ? (
              <Text style={estilos.secundario}>
                Nenhum exercício encontrado para essa pesquisa.
              </Text>
            ) : null}
            <View
              style={estilos.faixaExercicioAtual}
              {...gestoExercicios.panHandlers}
            >
              <Text style={[estilos.nomeExercicioAtual, { color: corDeTexto(corTema) }]}>
                {pontosPorExercicio[selecaoVisivel]?.nome ??
                  "Selecione um exercício"}
              </Text>
              <Text style={estilos.dicaDeslize}>
                Passe o dedo para a esquerda ou direita aqui para trocar de
                exercício.
              </Text>
            </View>
            <View style={estilos.blocosExercicio} testID="blocos-evolucao">
              <View style={estilos.gradeIndicadores}>
                <View style={estilos.indicador}>
                  <Text style={estilos.rotulo}>MAIOR CARGA</Text>
                  <Text style={[estilos.numeroIndicador, { color: corDeTexto(corTema) }]}>
                    {formatarNumero(
                      Math.max(0, ...pontos.map((p) => p.cargaMaxima)),
                    )}{" "}
                    kg
                  </Text>
                </View>
                <View style={estilos.indicador}>
                  <Text style={estilos.rotulo}>ÚLTIMA SESSÃO</Text>
                  <Text style={estilos.numeroIndicador}>
                    {ultimo ? formatarData(ultimo.data) : "—"}
                  </Text>
                </View>
                <View style={estilos.indicador}>
                  <Text style={estilos.rotulo}>VARIAÇÃO</Text>
                  <Text
                    style={[
                      estilos.numeroIndicador,
                      { color: progressoCarga >= 0 ? corTema : cores.perigo },
                    ]}
                  >
                    {progressoCarga > 0 ? "+" : ""}
                    {formatarNumero(progressoCarga)} kg
                  </Text>
                </View>
              </View>
              <GraficoEvolucaoExercicio key={selecaoVisivel} pontos={pontos} cor={corTema} />
              <View style={estilos.cartao}>
                <Text style={estilos.tituloCartao}>
                  Volume de carga por sessão
                </Text>
                <Text style={estilos.secundario}>
                  Volume = soma da carga multiplicada pelas repetições das
                  séries registradas. Não equivale a calorias gastas.
                </Text>
                {pontos.map((ponto) => (
                  <View key={`v-${ponto.id}`} style={estilos.linhaGrafico}>
                    <View style={estilos.linhaData}>
                      <Text style={estilos.textoData}>
                        {formatarData(ponto.data)}
                      </Text>
                      <Text style={estilos.textoValor}>
                        {formatarNumero(ponto.volume)} kg·reps
                      </Text>
                    </View>
                    <View style={estilos.fundoBarra}>
                      <View
                        style={[
                          estilos.barra,
                          {
                            width: `${Math.max(2, (ponto.volume / maiorVolume) * 100)}%`,
                            backgroundColor: corTema,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
              <View style={estilos.cartao}>
                <Text style={estilos.tituloCartao}>
                  ✨ Sugestões para seu treino
                </Text>
                <Text style={estilos.secundario}>
                  Baseadas no histórico, não em metas. Use apenas se fizer
                  sentido para você.
                </Text>
                {sugestoes.map((sugestao, indice) => (
                  <View
                    key={`${indice}-${sugestao.tipo}`}
                    style={estilos.caixaSugestao}
                  >
                    <Text style={estilos.textoDetalhe}>{sugestao.titulo}</Text>
                    <Text style={estilos.secundario}>{sugestao.texto}</Text>
                  </View>
                ))}
              </View>
              {recordesExercicio.length ? (
                <View style={estilos.cartao}>
                  <Text style={estilos.tituloCartao}>
                    🏆 Recordes deste exercício
                  </Text>
                  {recordesExercicio.map((recorde, indice) => (
                    <View
                      key={`${recorde.data}-${recorde.tipo}-${indice}`}
                      style={estilos.linhaDetalhe}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={estilos.textoDetalhe}>
                          {nomeRecorde(recorde.tipo)}
                        </Text>
                        <Text style={estilos.secundario}>
                          {formatarData(recorde.data)} · antes{" "}
                          {formatarNumero(recorde.anterior)}{" "}
                          {unidadeRecorde(recorde.tipo)}
                        </Text>
                      </View>
                      <Text style={[estilos.textoDetalhe, { color: corDeTexto(corTema) }]}>
                        {formatarNumero(recorde.valor)}{" "}
                        {unidadeRecorde(recorde.tipo)}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
              <View style={estilos.cartao}>
                <Text style={estilos.tituloCartao}>Histórico detalhado</Text>
                {pontos
                  .slice()
                  .reverse()
                  .map((ponto) => (
                    <View key={`d-${ponto.id}`} style={estilos.linhaDetalhe}>
                      <View style={{ flex: 1 }}>
                        <Text style={estilos.textoDetalhe}>
                          {formatarData(ponto.data)}
                        </Text>
                        <Text style={estilos.secundario}>{ponto.nome}</Text>
                        <Text style={estilos.secundario}>
                          {ponto.quantidadeSeries} séries ·{" "}
                          {ponto.repsNaMaiorCarga} reps na maior carga
                        </Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text
                          style={[estilos.textoDetalhe, { color: corDeTexto(corTema) }]}
                        >
                          {formatarNumero(ponto.cargaMaxima)} kg
                        </Text>
                        <Text style={estilos.secundario}>
                          {formatarNumero(ponto.volume)} kg·reps
                        </Text>
                      </View>
                    </View>
                  ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  container: { flex: 1, minHeight: 0, backgroundColor: cores.fundo },
  conteudo: {
    padding: 20,
    paddingTop: Platform.OS === "web" ? 8 : 20,
    paddingBottom: 40,
    gap: 20,
    maxWidth: 900,
    width: "100%",
    alignSelf: "center",
  },
  centro: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: cores.fundo,
    gap: 12,
  },
  voltar: { alignSelf: "flex-start", paddingVertical: 6, paddingRight: 16 },
  textoVoltar: { fontSize: 16, fontWeight: "700" },
  marca: { fontSize: tipografia.legenda, letterSpacing: 2, fontWeight: "700" },
  titulo: { color: cores.texto, fontSize: 28, fontWeight: "700" },
  subtitulo: { color: cores.secundario, lineHeight: 21 },
  atualizar: { alignSelf: "flex-start", paddingVertical: 6 },
  textoAtualizar: { fontWeight: "700" },
  erro: {
    color: cores.perigo,
    backgroundColor: cores.fundoPerigo,
    borderRadius: 10,
    padding: 12,
  },
  cartao: {
    backgroundColor: cores.superficie,
    borderColor: cores.borda,
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
    gap: 16,
  },
  blocosExercicio: { gap: 24 },
  tituloCartao: { color: cores.texto, fontWeight: "700", fontSize: 17 },
  caixaSugestao: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: cores.superficieElevada,
    padding: 12,
    gap: 7,
  },
  tituloSecao: {
    color: cores.texto,
    fontSize: 19,
    fontWeight: "700",
    marginTop: 4,
  },
  buscaContainer: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: cores.superficie,
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  iconeBusca: { color: cores.secundario, fontSize: 25, lineHeight: 28 },
  campoBusca: {
    flex: 1,
    minWidth: 0,
    color: cores.texto,
    fontSize: tipografia.campo,
    paddingVertical: 10,
  },
  limparBusca: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: cores.borda,
  },
  textoLimparBusca: { color: cores.texto, fontSize: 22, lineHeight: 25 },
  faixaExercicioAtual: {
    backgroundColor: cores.superficie,
    borderColor: cores.borda,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 5,
  },
  nomeExercicioAtual: { fontSize: 17, fontWeight: "700" },
  secundario: { color: cores.secundario, fontSize: 13, lineHeight: 19 },
  navegacaoExercicios: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  setaExercicio: {
    minWidth: 48,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: cores.superficie,
    alignItems: "center",
    justifyContent: "center",
  },
  setaDesabilitada: { opacity: 0.3 },
  textoSeta: {
    color: cores.texto,
    fontSize: 30,
    lineHeight: 32,
    fontWeight: "700",
  },
  contadorExercicio: {
    flex: 1,
    textAlign: "center",
    color: cores.texto,
    fontWeight: "700",
  },
  dicaDeslize: { color: cores.discreto, fontSize: tipografia.legenda, marginBottom: 8 },
  listaSeletor: { width: "100%", flexGrow: 0, maxHeight: 52 },
  seletor: { gap: 12, paddingVertical: 4, paddingRight: 16 },
  botaoExercicio: {
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  textoExercicio: { color: cores.texto, fontWeight: "700" },
  gradeIndicadores: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  indicador: {
    flex: 1,
    minWidth: 105,
    backgroundColor: cores.superficie,
    borderColor: cores.borda,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  rotulo: {
    color: cores.discreto,
    fontSize: tipografia.legenda,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  numeroIndicador: { color: cores.texto, fontSize: 19, fontWeight: "700" },
  linhaGrafico: { gap: 6 },
  linhaData: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  textoData: { color: cores.secundario, fontSize: tipografia.legenda },
  textoValor: { color: cores.texto, fontSize: tipografia.legenda, fontWeight: "700" },
  fundoBarra: {
    height: 10,
    backgroundColor: cores.borda,
    borderRadius: 8,
    overflow: "hidden",
  },
  barra: { height: 10, borderRadius: 8, minWidth: 2 },
  legenda: { color: cores.discreto, fontSize: tipografia.legenda },
  linhaDetalhe: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: cores.borda,
    paddingVertical: 9,
    gap: 8,
  },
  textoDetalhe: { color: cores.texto, fontWeight: "700" },
});
