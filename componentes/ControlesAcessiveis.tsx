import { cores } from "../servicos/tema";
import React from "react";
import { Botao } from "./ui/Controles";
import { StyleSheet, Text, View } from "react-native";

export function BotaoAcao({ titulo, onPress, disabled = false, preencher = false }: { titulo: string; onPress: () => void; disabled?: boolean; preencher?: boolean }) {
  return <Botao titulo={titulo} onPress={onPress} disabled={disabled} preencher={preencher} />;
}
export function CartaoFerramenta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return <View style={ui.cartao}><Text accessibilityRole="header" style={ui.titulo}>{titulo}</Text>{children}</View>;
}
export const ui = StyleSheet.create({
  cartao: { padding: 16, marginVertical: 8, backgroundColor: cores.superficie, borderRadius: 14, borderWidth: 1, borderColor: cores.borda, gap: 16, minWidth: 0 },
  titulo: { color: cores.texto, fontSize: 18, fontWeight: "700", flexShrink: 1 },
  texto: { color: cores.secundario, fontSize: 14, lineHeight: 22, flexShrink: 1 },
  botao: { minHeight: 44, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "#35D07F", justifyContent: "center", alignItems: "center" },
  botaoTexto: { color: "#80EAB1", fontWeight: "700", textAlign: "center", flexShrink: 1 },
  input: { color: cores.texto, backgroundColor: cores.fundo, borderWidth: 1, borderColor: cores.bordaCampo, borderRadius: 8, padding: 12, minHeight: 44 },
});
