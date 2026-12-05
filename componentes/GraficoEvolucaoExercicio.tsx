import React, { memo, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { PontoEvolucao } from "../servicos/analiseTreinos";
import { montarGraficoEvolucao, type ModoGraficoEvolucao } from "../servicos/graficoEvolucao";

const ALTURA = 184;
const POR_PAGINA = 12;
const numero = (valor: number) => valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const data = (valor: string) => new Date(valor).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export const GraficoEvolucaoExercicio = memo(function GraficoEvolucaoExercicio({ pontos, cor }: {
  pontos: PontoEvolucao[]; cor: string;
}) {
  const [modo, setModo] = useState<ModoGraficoEvolucao>("sessoes");
  const [pagina, setPagina] = useState(0);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [largura, setLargura] = useState(0);
  const datasRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const paginaAtual = Math.min(pagina, Math.max(0, Math.ceil(pontos.length / POR_PAGINA) - 1));
  const fim = pontos.length - paginaAtual * POR_PAGINA;
  const visiveis = useMemo(() => pontos.slice(Math.max(0, fim - POR_PAGINA), fim), [pontos, fim]);
  const selecionada = visiveis.find((p) => p.id === escolhida) ?? visiveis[visiveis.length - 1];
  const grafico = useMemo(() => montarGraficoEvolucao(visiveis, modo), [visiveis, modo]);
  const marcadores = [...grafico.dados.filter((p) => p.sessaoId !== selecionada?.id), ...grafico.dados.filter((p) => p.sessaoId === selecionada?.id)];
  const area = Math.max(0, largura - 20);
  const mudarPagina = (valor: number) => { setPagina(valor); setEscolhida(null); };

  return (
    <View style={estilos.cartao} testID="grafico-evolucao-exercicio">
      <Text style={estilos.titulo}>Peso e repetições</Text>
      <Text style={estilos.ajuda}>Veja a evolução entre sessões ou compare o peso com as repetições de cada série.</Text>
      <View style={estilos.opcoes}>
        {([['sessoes', 'Por sessão'], ['repeticoes', 'Repetições × peso']] as const).map(([valor, rotulo]) => (
          <TouchableOpacity key={valor} accessibilityRole="button" accessibilityState={{ selected: modo === valor }}
            onPress={() => setModo(valor)} style={[estilos.opcao, modo === valor && { borderColor: cor, backgroundColor: `${cor}15` }]}>
            <Text style={[estilos.textoOpcao, modo === valor && { color: cor }]}>{rotulo}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={estilos.eixo}>Y · Peso (kg)</Text>
      <View style={estilos.linhaPlot}>
        <View style={estilos.escalaY}>
          {[1, 0.75, 0.5, 0.25, 0].map((fracao) => <Text key={fracao} style={estilos.valorEixo}>{numero(grafico.maxPeso * fracao)}</Text>)}
        </View>
        <View style={estilos.plotColuna}>
          <View style={estilos.plot} onLayout={(e) => setLargura(e.nativeEvent.layout.width)}
            accessible accessibilityRole="image" accessibilityLabel={modo === "sessoes"
              ? `Evolução de peso por sessão, ${visiveis.length} sessões. Selecione uma data abaixo para consultar os valores.`
              : `Gráfico de repetições no eixo X e peso em quilos no eixo Y. ${grafico.dados.length} séries registradas.`}>
            {[0, 0.25, 0.5, 0.75, 1].map((fracao) => <View key={fracao} style={[estilos.grade, { top: fracao * ALTURA }]} />)}
            {largura > 0 && modo === "sessoes" ? grafico.dados.slice(1).map((ponto, i) => {
              const anterior = grafico.dados[i];
              const dx = (ponto.x - anterior.x) * area;
              const dy = (ponto.y - anterior.y) * ALTURA;
              const comprimento = Math.hypot(dx, dy);
              return <View key={`linha-${i}`} style={[estilos.segmento, { backgroundColor: cor, width: comprimento,
                left: 10 + anterior.x * area + dx / 2 - comprimento / 2,
                top: anterior.y * ALTURA + dy / 2 - 1,
                transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
              }]} />;
            }) : null}
            {largura > 0 ? marcadores.map((ponto, i) => (
              <View key={`ponto-${i}`} style={[estilos.ponto, { left: 10 + ponto.x * area - 5, top: ponto.y * ALTURA - 5,
                backgroundColor: ponto.sessaoId === selecionada?.id ? cor : "#B0BDB5",
                borderColor: ponto.sessaoId === selecionada?.id ? "#F0F4F1" : "#191E1B",
              }]} />
            )) : null}
          </View>
          <View style={estilos.escalaX}>
            {modo === "sessoes" ? <>
              <Text style={estilos.valorEixo}>{visiveis[0] ? data(visiveis[0].data) : "—"}</Text>
              <Text style={estilos.valorEixo}>{visiveis.length > 1 ? data(visiveis[visiveis.length - 1].data) : ""}</Text>
            </> : [0, 0.5, 1].map((fracao) => <Text key={fracao} style={estilos.valorEixo}>{numero(grafico.maxX * fracao)}</Text>)}
          </View>
        </View>
      </View>
      <Text style={estilos.eixo}>{modo === "sessoes" ? "X · Data da sessão" : "X · Repetições"}</Text>
      <Text style={estilos.ajuda}>{modo === "sessoes"
        ? "Cada ponto mostra a maior carga da sessão. As repetições e as demais séries aparecem abaixo."
        : "Cada ponto é uma série: repetições na horizontal e peso na vertical. A sessão selecionada está em destaque."}</Text>
      <View style={estilos.paginas}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ver sessões anteriores" disabled={fim <= POR_PAGINA}
          onPress={() => mudarPagina(paginaAtual + 1)} style={[estilos.pagina, fim <= POR_PAGINA && estilos.desabilitado]}>
          <Text style={estilos.textoOpcao}>‹ Anteriores</Text>
        </TouchableOpacity>
        <Text style={estilos.contador}>{pontos.length ? `${Math.max(1, fim - POR_PAGINA + 1)}–${fim} de ${pontos.length}` : "0 sessões"}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ver sessões recentes" disabled={paginaAtual === 0}
          onPress={() => mudarPagina(paginaAtual - 1)} style={[estilos.pagina, paginaAtual === 0 && estilos.desabilitado]}>
          <Text style={estilos.textoOpcao}>Recentes ›</Text>
        </TouchableOpacity>
      </View>
      <Text style={estilos.ajuda}>Toque em uma data para ver as séries. Deslize as datas para os lados.</Text>
      <ScrollView ref={datasRef} horizontal showsHorizontalScrollIndicator contentContainerStyle={estilos.datas}
        onContentSizeChange={() => datasRef.current?.scrollToEnd({ animated: false })}>
        {visiveis.map((ponto) => <TouchableOpacity key={ponto.id} accessibilityRole="button"
          accessibilityLabel={`Ver sessão de ${new Date(ponto.data).toLocaleString("pt-BR")}`}
          accessibilityState={{ selected: selecionada?.id === ponto.id }} onPress={() => setEscolhida(ponto.id)}
          style={[estilos.data, selecionada?.id === ponto.id && { borderColor: cor }]}>
          <Text style={[estilos.textoOpcao, selecionada?.id === ponto.id && { color: cor }]}>{data(ponto.data)}</Text>
        </TouchableOpacity>)}
      </ScrollView>
      {selecionada ? <View style={estilos.detalhe} accessibilityLiveRegion="polite">
        <Text style={estilos.tituloDetalhe}>Séries de {new Date(selecionada.data).toLocaleDateString("pt-BR")}</Text>
        {(selecionada.series ?? []).map((serie, i) => <View key={`${serie.numero}-${i}`} style={estilos.serie}>
          <Text style={estilos.ajuda}>Série {serie.numero}</Text>
          <Text style={[estilos.peso, { color: cor }]}>{numero(serie.pesoKg)} kg × {numero(serie.repeticoes)} reps</Text>
        </View>)}
      </View> : null}
    </View>
  );
});

const estilos = StyleSheet.create({
  cartao: { backgroundColor: "#191E1B", borderColor: "#2B332E", borderWidth: 1, borderRadius: 16, padding: 16, gap: 16, minWidth: 0 },
  titulo: { color: "#F0F4F1", fontSize: 19, fontWeight: "800" },
  ajuda: { color: "#A4ADA7", fontSize: 13, lineHeight: 20, flexShrink: 1 },
  opcoes: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  opcao: { minHeight: 44, justifyContent: "center", borderWidth: 1, borderColor: "#45544A", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  textoOpcao: { color: "#E5EBE7", fontSize: 13, fontWeight: "700" },
  eixo: { color: "#CED6D0", fontSize: 12, fontWeight: "700" },
  linhaPlot: { flexDirection: "row", gap: 10, paddingTop: 6 },
  escalaY: { height: ALTURA + 12, marginTop: -6, minWidth: 30, justifyContent: "space-between", alignItems: "flex-end" },
  valorEixo: { color: "#A4ADA7", fontSize: 11 },
  plotColuna: { flex: 1, minWidth: 0 },
  plot: { height: ALTURA, position: "relative", borderLeftWidth: 1, borderLeftColor: "#45544A" },
  grade: { position: "absolute", left: 0, right: 0, height: 1, backgroundColor: "#303C34" },
  segmento: { position: "absolute", height: 2 },
  ponto: { position: "absolute", width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  escalaX: { flexDirection: "row", justifyContent: "space-between", paddingTop: 10, paddingHorizontal: 4 },
  paginas: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
  pagina: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  contador: { color: "#A4ADA7", fontSize: 12 },
  desabilitado: { opacity: 0.35 },
  datas: { gap: 10, paddingVertical: 4 },
  data: { minHeight: 44, justifyContent: "center", borderWidth: 1, borderColor: "#45544A", borderRadius: 10, paddingHorizontal: 14 },
  detalhe: { backgroundColor: "#111813", borderRadius: 12, padding: 14, gap: 12 },
  tituloDetalhe: { color: "#F0F4F1", fontSize: 14, fontWeight: "800" },
  serie: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8 },
  peso: { fontSize: 15, fontWeight: "800" },
});
