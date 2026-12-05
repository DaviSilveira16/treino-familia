import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Icone, type NomeIcone } from "../componentes/ui/Icone";
import { cores, corDeTexto } from "../servicos/tema";

type RotaInferior = "Inicio" | "comunidade" | "nutricao";
type Props = { corTema?: string; rotaAtual: string; onNavegar: (rota: RotaInferior) => void };
const itens: { rota: RotaInferior; nome: string; rotulo: string; icone: NomeIcone }[] = [
  { rota: "comunidade", nome: "Comunidade", rotulo: "Abrir comunidade da família", icone: "familia" },
  { rota: "Inicio", nome: "Treinos", rotulo: "Ir para treinos", icone: "treino" },
  { rota: "nutricao", nome: "Nutrição", rotulo: "Abrir nutrição", icone: "nutricao" },
];
export default function NavegacaoInferior({ corTema = "#35D07F", rotaAtual, onNavegar }: Props) {
  const atual = rotaAtual === "comunidade" || rotaAtual === "nutricao" ? rotaAtual : "Inicio";
  return <View nativeID="navegacao-inferior" style={s.container}><View style={s.barra}>
    {itens.map(item => {
      const selecionado = atual === item.rota;
      const tinta = selecionado ? corDeTexto(corTema) : cores.secundario;
      return <TouchableOpacity key={item.rota} accessibilityRole="button" accessibilityLabel={item.rotulo}
        accessibilityState={{ selected: selecionado }} activeOpacity={.8} style={s.item}
        onPress={() => { if (rotaAtual !== item.rota) onNavegar(item.rota); }}>
        <View style={[s.icone, selecionado && { backgroundColor: `${corTema}18` }]}><Icone nome={item.icone} cor={tinta} tamanho={23} /></View>
        <Text style={[s.texto, { color: tinta }]}>{item.nome}</Text>
      </TouchableOpacity>;
    })}
  </View></View>;
}
const s = StyleSheet.create({
  container: { backgroundColor: cores.fundo, borderTopWidth: 1, borderTopColor: cores.borda },
  barra: { minHeight: 66, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 6 },
  item: { flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center", gap: 4 },
  icone: { paddingHorizontal: 18, paddingVertical: 4, borderRadius: 14 },
  texto: { fontSize: 12, fontWeight: "600" },
});
