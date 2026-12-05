import { Botao, Campo } from "../ui/Controles";
import { cores, tipografia } from "../../servicos/tema";
import React from "react";
import { StyleSheet,  } from "react-native";
import type { TextInputProps } from "react-native";
import { Alert } from "../../servicos/alerta";

export function erroNutricional(erro: unknown): string {
  return erro && typeof erro === "object" && "message" in erro && typeof erro.message === "string"
    ? erro.message
    : "Não foi possível guardar a alteração. Seus registros anteriores continuam disponíveis.";
}
export function confirmarNutricao(titulo: string, mensagem: string): Promise<boolean> {
  return new Promise((resolve) => Alert.alert(titulo, mensagem, [
    { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
    { text: "Confirmar", style: "destructive", onPress: () => resolve(true) },
  ], { cancelable: true, onDismiss: () => resolve(false) }));
}
export const numeroNutricao = (valor: number, casas = 1) => valor.toLocaleString("pt-BR", { maximumFractionDigits: casas });

export function BotaoNutricional({ texto, onPress, cor, desabilitado = false, primario = false, perigo = false, carregando = false, pequeno = false, rotulo }: {
  texto: string; onPress: () => void; cor: string; desabilitado?: boolean; primario?: boolean; perigo?: boolean; carregando?: boolean; pequeno?: boolean; rotulo?: string;
}) {
  return <Botao titulo={texto} onPress={onPress} cor={cor} disabled={desabilitado} primario={primario} perigo={perigo} carregando={carregando} rotulo={rotulo} />;
}
export function CampoNutricional({ rotulo, ...props }: TextInputProps & { rotulo: string }) {
  return <Campo {...props} rotulo={rotulo} />;
}
export const n = StyleSheet.create({
  pilha: { gap: 12 },
  linha: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  crescer: { flex: 1, minWidth: 130 },
  cartao: { backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.borda, borderRadius: 16, padding: 18, gap: 16 },
  titulo: { color: cores.texto, fontWeight: "700", fontSize: 19 },
  subtitulo: { color: cores.texto, fontWeight: "700", fontSize: 16 },
  texto: { color: cores.secundario, fontSize: 14, lineHeight: 21 },
  secundario: { color: cores.secundario, fontSize: 13, lineHeight: 20 },
  erro: { color: cores.perigo, fontSize: 13, lineHeight: 21, backgroundColor: cores.fundoPerigo, padding: 10, borderRadius: 8 },
  campo: { gap: 6, marginBottom: 8 },
  rotulo: { color: cores.secundario, fontSize: 13, fontWeight: "600" },
  input: { color: cores.texto, backgroundColor: cores.fundo, borderColor: cores.bordaCampo, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, minHeight: 46, fontSize: tipografia.campo },
  botao: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, minHeight: 44, alignItems: "center", justifyContent: "center" },
  botaoPequeno: { minWidth: 44, paddingHorizontal: 10 },
  textoBotao: { fontSize: 13, fontWeight: "700", textAlign: "center" },
  desabilitado: { opacity: 0.4 },
  fundoModal: { flex: 1, backgroundColor: "#000000B8", alignItems: "center", justifyContent: "center", padding: 14 },
  modal: { width: "100%", maxWidth: 760, maxHeight: "90%", backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.borda, borderRadius: 18, overflow: "hidden" },
  cabecalhoModal: { padding: 14, borderBottomWidth: 1, borderBottomColor: cores.borda, flexDirection: "row", alignItems: "center", gap: 12 },
  corpoModal: { padding: 16, gap: 12 },
  divisoria: { height: 1, backgroundColor: cores.borda, marginVertical: 4 },
});
