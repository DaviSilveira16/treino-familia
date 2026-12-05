import { Botao, Campo } from "../ui/Controles";
import { cores, tipografia } from "../../servicos/tema";
import React from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { useVoltarDoModal } from "../../servicos/voltarModal";

export const estilosNutricao = StyleSheet.create({
  card: { backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.borda, padding: 16, borderRadius: 16, gap: 16 },
  titulo: { color: cores.texto, fontSize: 18, fontWeight: "700" },
  texto: { color: cores.secundario, fontSize: 14, lineHeight: 21 },
  pequeno: { color: cores.secundario, fontSize: tipografia.legenda, lineHeight: 18 },
  linha: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  campo: { minWidth: 130, flexGrow: 1, gap: 6 },
  input: { color: cores.texto, borderWidth: 1, borderColor: cores.bordaCampo, backgroundColor: cores.fundo, borderRadius: 10, minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, fontSize: tipografia.campo },
  botao: { minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, alignItems: "center", justifyContent: "center" },
  botaoTexto: { fontWeight: "700", fontSize: 13, textAlign: "center" },
});
export function BotaoNutricao({ titulo, onPress, cor = "#35D07F", primario = false, disabled = false }: { titulo: string; onPress: () => void; cor?: string; primario?: boolean; disabled?: boolean }) {
  return <Botao titulo={titulo} onPress={onPress} cor={cor} primario={primario} disabled={disabled} />;
}
export function CampoNutricao({ titulo, valor, onChange, numerico = false, placeholder, disabled = false, maxLength = 200 }: { titulo: string; valor: string; onChange: (v: string) => void; numerico?: boolean; placeholder?: string; disabled?: boolean; maxLength?: number }) {
  return <Campo rotulo={titulo} value={valor} onChangeText={onChange} placeholder={placeholder} keyboardType={numerico ? "decimal-pad" : "default"} autoCapitalize={numerico ? "none" : "sentences"} editable={!disabled} maxLength={maxLength} />;
}
export function ModalNutricao({ visivel, titulo, onFechar, children, cor, bloqueado = false, aviso }: { visivel: boolean; titulo: string; onFechar: () => void; children: React.ReactNode; cor?: string; bloqueado?: boolean; aviso?: string }) {
  const fechar = () => { if (!bloqueado) onFechar(); };
  useVoltarDoModal(visivel, fechar);
  return <Modal visible={visivel} transparent animationType="fade" onRequestClose={fechar}><View style={{ flex: 1, backgroundColor: "#000B", justifyContent: "center", padding: 12 }}><View style={{ width: "100%", maxWidth: 760, maxHeight: "90%", alignSelf: "center", backgroundColor: cores.fundo, borderRadius: 18, borderWidth: 1, borderColor: cores.borda, overflow: "hidden" }}><View style={{ padding: 14, gap: 10 }}><Text style={estilosNutricao.titulo}>{titulo}</Text><BotaoNutricao titulo={bloqueado ? "Guardando…" : "Fechar"} onPress={fechar} disabled={bloqueado} cor={cor} /></View><ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 16, gap: 14 }}>{aviso ? <Text accessibilityRole="alert" style={{ color: "#FFD090", lineHeight: 21 }}>{aviso}</Text> : null}{children}</ScrollView></View></View></Modal>;
}
export const numeroKcal = (valor: number) => Math.round(valor).toLocaleString("pt-BR");
