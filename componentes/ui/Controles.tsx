import React from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View, type TextInputProps } from "react-native";
import { cores, corDeTexto, textoSobreCor } from "../../servicos/tema";
import { useTema } from "./Tema";

export function Botao({ titulo, onPress, cor, primario = false, perigo = false, carregando = false, disabled = false, preencher = false, rotulo }: {
  titulo: string; onPress: () => void; cor?: string; primario?: boolean; perigo?: boolean;
  carregando?: boolean; disabled?: boolean; preencher?: boolean; rotulo?: string;
}) {
  const tema = useTema();
  const tom = perigo ? cores.perigo : (cor ?? tema.cor);
  const tinta = primario ? textoSobreCor(tom) : corDeTexto(tom);
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={rotulo ?? titulo}
    accessibilityState={{ disabled: disabled || carregando, busy: carregando }} disabled={disabled || carregando}
    onPress={onPress} activeOpacity={0.8} style={[visual.botao, { borderColor: primario ? tom : cores.borda, backgroundColor: primario ? tom : cores.superficieElevada }, preencher && { flex: 1 }, (disabled || carregando) && { opacity: .45 }]}>
    {carregando ? <ActivityIndicator color={tinta} /> : <Text style={[visual.textoBotao, { color: tinta }]}>{titulo}</Text>}
  </TouchableOpacity>;
}
export function Campo({ rotulo, ajuda, erro, ...props }: TextInputProps & { rotulo: string; ajuda?: string; erro?: string }) {
  return <View style={visual.campo}><Text style={visual.rotulo}>{rotulo}</Text>
    <TextInput {...props} accessibilityLabel={props.accessibilityLabel ?? rotulo} placeholderTextColor={cores.discreto}
      style={[visual.input, erro ? { borderColor: cores.perigo } : undefined, props.style]} />
    {erro ? <Text accessibilityRole="alert" style={visual.erro}>{erro}</Text> : ajuda ? <Text style={visual.ajuda}>{ajuda}</Text> : null}
  </View>;
}
export const visual = StyleSheet.create({
  botao: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderRadius: 12, alignItems: "center", justifyContent: "center", minWidth: 44 },
  textoBotao: { fontSize: 15, fontWeight: "600", textAlign: "center", flexShrink: 1 },
  campo: { gap: 8, minWidth: 0 }, rotulo: { color: cores.texto, fontSize: 14, fontWeight: "600" },
  input: { minHeight: 48, borderWidth: 1, borderColor: cores.bordaCampo, backgroundColor: cores.campo, color: cores.texto, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, minWidth: 0 },
  ajuda: { color: cores.secundario, fontSize: 13, lineHeight: 20 }, erro: { color: cores.perigo, fontSize: 13, lineHeight: 20 },
});
