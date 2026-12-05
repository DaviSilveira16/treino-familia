import { TextoAcao } from "../componentes/ui/TextoAcao";
import { cores, corDeTexto, tipografia } from "../servicos/tema";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
} from "react-native";
import { Alert } from "../servicos/alerta";
import { supabase } from "../supabase";
import { dataBrasileiraParaIso, mascararDataBrasileira } from "../servicos/datas";

const estiloRolagemWeb =
  Platform.OS === "web"
    ? ({
        flex: 1,
        minHeight: 0,
        touchAction: "pan-y",
        WebkitOverflowScrolling: "touch",
      } as any)
    : { flex: 1, minHeight: 0 };

type Medicao = {
  id: string;
  user_id: string;
  measured_at: string;
  weight_kg: number | null;
  body_fat_percentage: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
  hip_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
  notes: string | null;
};

const metricas = {
  weight_kg: { rotulo: "Peso", unidade: "kg" },
  waist_cm: { rotulo: "Cintura", unidade: "cm" },
  body_fat_percentage: { rotulo: "Gordura corporal", unidade: "%" },
};
type Metrica = keyof typeof metricas;
const periodos = [30, 90, 365] as const;

type PontoMedicao = Pick<Medicao, "id" | "measured_at"> & { valor: number };

type CamposMedicao = {
  weight_kg: string;
  body_fat_percentage: string;
  chest_cm: string;
  waist_cm: string;
  hip_cm: string;
  arm_cm: string;
  thigh_cm: string;
  notes: string;
};

const camposVazios: CamposMedicao = {
  weight_kg: "",
  body_fat_percentage: "",
  chest_cm: "",
  waist_cm: "",
  hip_cm: "",
  arm_cm: "",
  thigh_cm: "",
  notes: "",
};

function converterNumero(valor: string): number | null {
  if (!valor.trim()) return null;
  const numero = Number(valor.replace(",", "."));
  return Number.isFinite(numero) ? numero : null;
}

function formatarData(valor: string) {
  const data = new Date(`${valor}T12:00:00`);
  return data.toLocaleDateString("pt-BR");
}

function dataHojeLocal(): string {
  const data = new Date();
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${dia}/${mes}/${ano}`;
}

function formatarValor(valor: number | null, unidade: string) {
  if (valor === null || valor === undefined) return "—";
  return `${valor.toLocaleString("pt-BR", {
    maximumFractionDigits: 1,
  })} ${unidade}`;
}

export default function EvolucaoFisica({
  onVoltar,
  corTema = "#35D07F",
}: {
  onVoltar: () => void;
  corTema?: string;
}) {
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [medicoes, setMedicoes] = useState<Medicao[]>([]);
  const [campos, setCampos] = useState<CamposMedicao>(camposVazios);
  const [dataMedicao, setDataMedicao] = useState(dataHojeLocal());
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [periodo, setPeriodo] = useState<(typeof periodos)[number]>(30);
  const [metrica, setMetrica] = useState<Metrica>("weight_kg");
  const [tendencia, setTendencia] = useState<{
    contexto: string; pontos: PontoMedicao[]; erro?: boolean;
  } | null>(null);
  const [revisaoGrafico, setRevisaoGrafico] = useState(0);
  const contextoGrafico = `${usuarioId}:${periodo}:${metrica}:${revisaoGrafico}`;

  useEffect(() => {
    if (!usuarioId) return;
    const controller = new AbortController();
    async function carregarPeriodo() {
      const hoje = new Date();
      const inicio = new Date(hoje);
      inicio.setDate(hoje.getDate() - periodo + 1);
      const formatarDia = (data: Date) => [
        data.getFullYear(), String(data.getMonth() + 1).padStart(2, "0"),
        String(data.getDate()).padStart(2, "0"),
      ].join("-");
      const pontos: PontoMedicao[] = [];
      const tamanho = 500;
      for (let pagina = 0; ; pagina += tamanho) {
        const { data, error } = await supabase.from("physical_measurements")
          .select("id, measured_at, weight_kg, waist_cm, body_fat_percentage").eq("user_id", usuarioId)
          .gte("measured_at", formatarDia(inicio)).lte("measured_at", formatarDia(hoje))
          .not(metrica, "is", null).order("measured_at").order("created_at").order("id")
          .range(pagina, pagina + tamanho - 1).abortSignal(controller.signal);
        if (error) throw error;
        for (const item of data ?? []) {
          const valor = item[metrica];
          if (valor != null && Number.isFinite(Number(valor)))
            pontos.push({ id: item.id, measured_at: item.measured_at, valor: Number(valor) });
        }
        if ((data?.length ?? 0) < tamanho) break;
      }
      if (!controller.signal.aborted) setTendencia({ contexto: contextoGrafico, pontos });
    }
    void carregarPeriodo().catch(() => {
      if (!controller.signal.aborted)
        setTendencia({ contexto: contextoGrafico, pontos: [], erro: true });
    });
    return () => controller.abort();
  }, [usuarioId, periodo, metrica, contextoGrafico]);

  const carregarMedicoes = useCallback(async (idUsuario: string) => {
    const { data, error } = await supabase
      .from("physical_measurements")
      .select(
        "id, user_id, measured_at, weight_kg, body_fat_percentage, chest_cm, waist_cm, hip_cm, arm_cm, thigh_cm, notes",
      )
      .eq("user_id", idUsuario)
      .order("measured_at", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(30);

    if (error) {
      Alert.alert(
        "Erro",
        "Não foi possível carregar suas medições. Confira se executou o SQL de configuração.",
      );
      return;
    }

    setMedicoes((data ?? []) as Medicao[]);
  }, []);

  useEffect(() => {
    let ativo = true;

    async function iniciar() {
      const { data, error } = await supabase.auth.getUser();

      if (!ativo) return;

      if (error || !data.user) {
        Alert.alert(
          "Sessão expirada",
          "Entre novamente para consultar suas medições.",
        );
        setCarregando(false);
        return;
      }

      setUsuarioId(data.user.id);
      await carregarMedicoes(data.user.id);

      if (ativo) setCarregando(false);
    }

    iniciar();

    return () => {
      ativo = false;
    };
  }, [carregarMedicoes]);

  const resumoPeso = useMemo(() => {
    const registrosComPeso = medicoes.filter((item) => item.weight_kg !== null);

    if (registrosComPeso.length === 0) return null;

    const atual = registrosComPeso[0];
    const anterior = registrosComPeso.find(
      (item) => item.id !== atual.id && item.weight_kg !== null,
    );

    return {
      atual: atual.weight_kg as number,
      diferenca: anterior
        ? (atual.weight_kg as number) - (anterior.weight_kg as number)
        : null,
      data: atual.measured_at,
    };
  }, [medicoes]);

  const periodoAtual = tendencia?.contexto === contextoGrafico ? tendencia : null;
  const pontos = periodoAtual?.pontos;
  const dadosGrafico = useMemo(() => {
    if (!pontos || pontos.length <= 8) return pontos ?? [];
    return Array.from({ length: 8 }, (_, indice) => pontos[Math.round(indice * (pontos.length - 1) / 7)]);
  }, [pontos]);
  const valorMaximo = Math.max(...dadosGrafico.map((item) => item.valor), 1);
  const variacaoPeriodo = pontos && pontos.length > 1
    ? pontos[pontos.length - 1].valor - pontos[0].valor : null;
  const { rotulo, unidade } = metricas[metrica];

  function atualizarCampo(campo: keyof CamposMedicao, valor: string) {
    setCampos((atual) => ({ ...atual, [campo]: valor }));
  }

  async function salvarMedicao() {
    if (!usuarioId) {
      Alert.alert(
        "Atenção",
        "Não foi possível identificar seu usuário. Entre novamente.",
      );
      return;
    }

    const peso = converterNumero(campos.weight_kg);

    if (peso === null || peso <= 0 || peso > 500) {
      Alert.alert("Peso obrigatório", "Informe um peso válido em quilogramas.");
      return;
    }

    const dataMedicaoIso = dataBrasileiraParaIso(dataMedicao);
    if (!dataMedicaoIso) {
      Alert.alert("Data inválida", "Informe uma data válida no formato DD/MM/AAAA.");
      return;
    }

    const dados = {
      user_id: usuarioId,
      measured_at: dataMedicaoIso,
      weight_kg: peso,
      body_fat_percentage: converterNumero(campos.body_fat_percentage),
      chest_cm: converterNumero(campos.chest_cm),
      waist_cm: converterNumero(campos.waist_cm),
      hip_cm: converterNumero(campos.hip_cm),
      arm_cm: converterNumero(campos.arm_cm),
      thigh_cm: converterNumero(campos.thigh_cm),
      notes: campos.notes.trim() || null,
    };

    const valoresNumericos = [
      dados.body_fat_percentage,
      dados.chest_cm,
      dados.waist_cm,
      dados.hip_cm,
      dados.arm_cm,
      dados.thigh_cm,
    ];

    if (valoresNumericos.some((valor) => valor !== null && valor <= 0)) {
      Alert.alert(
        "Valor inválido",
        "As medidas preenchidas devem ser maiores que zero.",
      );
      return;
    }

    if (dados.body_fat_percentage !== null && dados.body_fat_percentage > 100) {
      Alert.alert(
        "Valor inválido",
        "O percentual de gordura deve estar entre 0 e 100.",
      );
      return;
    }

    setSalvando(true);

    try {
      const { error } = await supabase
        .from("physical_measurements")
        .insert(dados);

      if (error) {
        Alert.alert(
          "Erro ao salvar medição",
          `O Supabase recusou o registro: ${error.message}`,
        );
        return;
      }

      setCampos(camposVazios);
      setDataMedicao(dataHojeLocal());

      setRevisaoGrafico((atual) => atual + 1);
      await carregarMedicoes(usuarioId);

      Alert.alert("Medição salva", "Sua evolução física foi atualizada.");
    } catch (erro) {
      Alert.alert(
        "Erro ao salvar medição",
        erro instanceof Error
          ? erro.message
          : "Não foi possível concluir o salvamento. Verifique a conexão e as permissões do Supabase.",
      );
    } finally {
      setSalvando(false);
    }
  }

  function campoMedicao(
    rotulo: string,
    campo: keyof CamposMedicao,
    unidade: string,
  ) {
    return (
      <View style={styles.campoContainer} key={campo}>
        <Text style={styles.rotulo}>{rotulo}</Text>

        <View style={styles.inputLinha}>
          <TextInput
            style={styles.input}
            value={campos[campo]}
            onChangeText={(valor) => atualizarCampo(campo, valor)}
            keyboardType={campo === "notes" ? "default" : "decimal-pad"}
            placeholder="—"
            placeholderTextColor={cores.discreto}
            accessibilityLabel={rotulo}
          />

          {unidade ? <Text style={styles.unidade}>{unidade}</Text> : null}
        </View>
      </View>
    );
  }

  if (carregando) {
    return (
      <View style={styles.carregando}>
        <ActivityIndicator size="large" color={corTema} />
        <Text style={styles.textoSecundario}>Carregando sua evolução...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.tela, estiloRolagemWeb]}
      contentContainerStyle={[styles.conteudo, { flexGrow: 1 }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.cabecalho}>
        <TouchableOpacity onPress={onVoltar} style={styles.botaoVoltar}>
          <Text style={[styles.botaoVoltarTexto, { color: corDeTexto(corTema) }]}>
            ‹ Voltar
          </Text>
        </TouchableOpacity>

        <Text style={styles.titulo}>Evolução física</Text>

        <Text style={styles.subtitulo}>
          Registre suas medidas e acompanhe as mudanças ao longo do tempo.
        </Text>
      </View>

      {resumoPeso ? (
        <View style={styles.cartaoResumo}>
          <Text style={styles.rotuloPequeno}>ÚLTIMO PESO REGISTRADO</Text>

          <Text style={[styles.pesoDestaque, { color: corDeTexto(corTema) }]}>
            {formatarValor(resumoPeso.atual, "kg")}
          </Text>

          <Text style={styles.textoSecundario}>
            Em {formatarData(resumoPeso.data)}
          </Text>

          {resumoPeso.diferenca !== null ? (
            <Text
              style={[
                styles.variacao,
                resumoPeso.diferenca > 0
                  ? styles.variacaoAlta
                  : resumoPeso.diferenca < 0
                    ? { color: corDeTexto(corTema) }
                    : null,
              ]}
            >
              {resumoPeso.diferenca > 0 ? "+" : ""}
              {resumoPeso.diferenca.toLocaleString("pt-BR", {
                maximumFractionDigits: 1,
              })}{" "}
              kg desde a medição anterior
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.cartao}>
        <Text style={styles.tituloCartao}>Nova medição</Text>

        <Text style={styles.rotulo}>Data da medição (DD/MM/AAAA)</Text>

        <TextInput
          style={styles.inputData}
          value={dataMedicao}
          onChangeText={(valor) => setDataMedicao(mascararDataBrasileira(valor))}
          placeholder="DD/MM/AAAA"
          placeholderTextColor={cores.discreto}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />

        <View style={styles.gradeCampos}>
          {campoMedicao("Peso", "weight_kg", "kg")}
          {campoMedicao("Gordura corporal", "body_fat_percentage", "%")}
          {campoMedicao("Peito", "chest_cm", "cm")}
          {campoMedicao("Cintura", "waist_cm", "cm")}
          {campoMedicao("Quadril", "hip_cm", "cm")}
          {campoMedicao("Braço", "arm_cm", "cm")}
          {campoMedicao("Coxa", "thigh_cm", "cm")}
        </View>

        <Text style={styles.rotulo}>Observações (opcional)</Text>

        <TextInput
          style={[styles.inputData, styles.inputObservacoes]}
          value={campos.notes}
          onChangeText={(valor) => atualizarCampo("notes", valor)}
          placeholder="Ex.: medição feita pela manhã"
          placeholderTextColor={cores.discreto}
          multiline
          maxLength={500}
        />

        <TouchableOpacity
          style={[
            styles.botaoSalvar,
            { backgroundColor: corTema },
            salvando && styles.botaoDesabilitado,
          ]}
          onPress={salvarMedicao}
          disabled={salvando}
        >
          {salvando ? (
            <ActivityIndicator color={cores.fundo} />
          ) : (
            <TextoAcao style={styles.botaoSalvarTexto}>Salvar medição</TextoAcao>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.cartao}>
        <Text style={styles.tituloCartao}>Evolução no período</Text>
        <View style={styles.filtrosGrafico}>
          {periodos.map((dias) => (
            <TouchableOpacity key={dias} accessibilityRole="button"
              accessibilityState={{ selected: dias === periodo }}
              style={[styles.filtroGrafico, dias === periodo && { borderColor: corTema }]}
              onPress={() => setPeriodo(dias)}>
              <Text style={styles.textoSecundario}>{dias} dias</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.filtrosGrafico}>
          {(Object.keys(metricas) as Metrica[]).map((campo) => (
            <TouchableOpacity key={campo} accessibilityRole="button"
              accessibilityState={{ selected: campo === metrica }}
              style={[styles.filtroGrafico, campo === metrica && { borderColor: corTema }]}
              onPress={() => setMetrica(campo)}>
              <Text style={styles.textoSecundario}>{metricas[campo].rotulo}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {!periodoAtual ? <ActivityIndicator color={corTema} /> : periodoAtual.erro ? (
          <TouchableOpacity accessibilityRole="button" onPress={() => setRevisaoGrafico((atual) => atual + 1)}>
            <Text style={styles.textoSecundario}>Não foi possível carregar o gráfico. Tentar novamente</Text>
          </TouchableOpacity>
        ) : dadosGrafico.length ? (
          <>
            <Text style={styles.textoSecundario}>
              {rotulo} · {pontos?.length} {pontos?.length === 1 ? "medição" : "medições"}
              {variacaoPeriodo === null ? "" : ` · Variação: ${variacaoPeriodo > 0 ? "+" : ""}${formatarValor(variacaoPeriodo, metrica === "body_fat_percentage" ? "p.p." : unidade)}`}
            </Text>
            <View style={styles.grafico}>
              {dadosGrafico.map((item) => (
                <View style={styles.colunaGrafico} key={item.id}
                  accessible accessibilityLabel={`${formatarData(item.measured_at)}, ${formatarValor(item.valor, unidade)}`}>
                  <Text style={styles.valorGrafico}>{item.valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</Text>
                  <View style={styles.baseBarra}>
                    <View style={[styles.barra, { height: Math.max(2, item.valor / valorMaximo * 120), backgroundColor: corTema }]} />
                  </View>
                  <Text style={styles.dataGrafico}>{formatarData(item.measured_at).slice(0, 5)}</Text>
                </View>
              ))}
            </View>
            {pontos && pontos.length > dadosGrafico.length ? (
              <Text style={styles.textoSecundario}>O gráfico exibe {dadosGrafico.length} medições distribuídas pelo período.</Text>
            ) : null}
          </>
        ) : <Text style={styles.textoSecundario}>Nenhuma medição de {rotulo.toLowerCase()} neste período.</Text>}
      </View>

      <View style={styles.cartao}>
        <Text style={styles.tituloCartao}>Histórico de medições</Text>

        {medicoes.length === 0 ? (
          <Text style={styles.textoSecundario}>
            Você ainda não registrou medições. Salve a primeira acima para
            começar a acompanhar sua evolução.
          </Text>
        ) : (
          medicoes.map((item) => (
            <View style={styles.itemHistorico} key={item.id}>
              <View style={styles.itemHistoricoTopo}>
                <Text style={styles.dataHistorico}>
                  {formatarData(item.measured_at)}
                </Text>

                <Text style={[styles.pesoHistorico, { color: corDeTexto(corTema) }]}>
                  {formatarValor(item.weight_kg, "kg")}
                </Text>
              </View>

              <View style={styles.medidasHistorico}>
                {item.body_fat_percentage !== null ? (
                  <Text style={styles.medidaTexto}>
                    Gordura: {formatarValor(item.body_fat_percentage, "%")}
                  </Text>
                ) : null}

                {item.chest_cm !== null ? (
                  <Text style={styles.medidaTexto}>
                    Peito: {formatarValor(item.chest_cm, "cm")}
                  </Text>
                ) : null}

                {item.waist_cm !== null ? (
                  <Text style={styles.medidaTexto}>
                    Cintura: {formatarValor(item.waist_cm, "cm")}
                  </Text>
                ) : null}

                {item.hip_cm !== null ? (
                  <Text style={styles.medidaTexto}>
                    Quadril: {formatarValor(item.hip_cm, "cm")}
                  </Text>
                ) : null}

                {item.arm_cm !== null ? (
                  <Text style={styles.medidaTexto}>
                    Braço: {formatarValor(item.arm_cm, "cm")}
                  </Text>
                ) : null}

                {item.thigh_cm !== null ? (
                  <Text style={styles.medidaTexto}>
                    Coxa: {formatarValor(item.thigh_cm, "cm")}
                  </Text>
                ) : null}
              </View>

              {item.notes ? (
                <Text style={styles.observacaoHistorico}>{item.notes}</Text>
              ) : null}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: {
    padding: 20,
    paddingTop: Platform.OS === "web" ? 8 : 20,
    paddingBottom: 40,
    gap: 16,
  },
  carregando: {
    flex: 1,
    backgroundColor: cores.fundo,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  cabecalho: { gap: 8, marginBottom: 4 },
  botaoVoltar: {
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingRight: 14,
  },
  botaoVoltarTexto: {
    fontSize: 16,
    fontWeight: "700",
  },
  titulo: { color: cores.texto, fontSize: 28, fontWeight: "700" },
  subtitulo: { color: cores.secundario, fontSize: 14, lineHeight: 20 },
  cartao: {
    backgroundColor: cores.superficie,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: 16,
    gap: 16,
  },
  cartaoResumo: {
    backgroundColor: "#1B3024",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: cores.superficieElevada,
    padding: 18,
    gap: 16,
  },
  rotuloPequeno: {
    color: "#B4C5B9",
    fontSize: tipografia.legenda,
    fontWeight: "700",
    letterSpacing: 1,
  },
  pesoDestaque: { fontSize: 34, fontWeight: "700" },
  textoSecundario: { color: cores.secundario, fontSize: 13, lineHeight: 19 },
  variacao: {
    color: "#D6DDD8",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
  },
  variacaoAlta: { color: "#FFB4A8" },
  tituloCartao: { color: cores.texto, fontSize: 18, fontWeight: "700" },
  rotulo: {
    color: "#D6DDD8",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 5,
  },
  inputData: {
    backgroundColor: cores.fundo,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: cores.texto,
    fontSize: tipografia.campo,
  },
  gradeCampos: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  campoContainer: { width: "48%", flexGrow: 1, minWidth: 125 },
  inputLinha: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cores.fundo,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  input: {
    flex: 1,
    color: cores.texto,
    paddingVertical: 10,
    fontSize: tipografia.campo,
    minWidth: 0,
  },
  unidade: { color: cores.secundario, fontSize: tipografia.legenda, marginLeft: 4 },
  inputObservacoes: { minHeight: 70, textAlignVertical: "top" },
  botaoSalvar: {
    borderRadius: 12,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  botaoDesabilitado: { opacity: 0.65 },
  botaoSalvarTexto: { color: cores.fundo, fontSize: tipografia.campo, fontWeight: "700" },
  filtrosGrafico: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  filtroGrafico: { minHeight: 44, justifyContent: "center", paddingHorizontal: 8, borderWidth: 1, borderColor: cores.borda, borderRadius: 10 },
  grafico: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    minHeight: 170,
    paddingTop: 12,
    gap: 5,
  },
  colunaGrafico: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
  },
  valorGrafico: { color: "#D6DDD8", fontSize: tipografia.legenda, fontWeight: "700" },
  baseBarra: {
    height: 122,
    justifyContent: "flex-end",
    width: "65%",
    alignItems: "stretch",
  },
  barra: {
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    width: "100%",
  },
  dataGrafico: { color: cores.secundario, fontSize: tipografia.legenda },
  itemHistorico: {
    borderTopWidth: 1,
    borderTopColor: cores.borda,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 7,
  },
  itemHistoricoTopo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  dataHistorico: { color: "#D6DDD8", fontSize: 14, fontWeight: "700" },
  pesoHistorico: { fontSize: 16, fontWeight: "700" },
  medidasHistorico: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  medidaTexto: { color: cores.secundario, fontSize: tipografia.legenda },
  observacaoHistorico: {
    color: "#D6DDD8",
    fontSize: 13,
    fontStyle: "italic",
  },
});
