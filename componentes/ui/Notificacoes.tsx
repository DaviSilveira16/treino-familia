import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { receberNotificacoes, type Notificacao } from "../../servicos/notificacoes";
import { cores } from "../../servicos/tema";
import { useTema } from "./Tema";

export default function Notificacoes() {
  const [aviso, setAviso] = useState<Notificacao | null>(null);
  const tema = useTema();
  useEffect(() => receberNotificacoes(setAviso), []);
  useEffect(() => {
    if (!aviso) return;
    const tempo = setTimeout(() => setAviso(null), 8000);
    return () => clearTimeout(tempo);
  }, [aviso]);
  if (!aviso) return null;
  return <View style={[s.aviso, { borderLeftColor: tema.tinta }]} accessibilityLiveRegion="polite">
    <View style={s.conteudo}><Text style={s.titulo}>{aviso.titulo}</Text><Text style={s.texto}>{aviso.mensagem}</Text></View>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Dispensar aviso" onPress={() => setAviso(null)} style={s.fechar}><Text style={s.titulo}>×</Text></TouchableOpacity>
  </View>;
}
const s = StyleSheet.create({
  aviso: { marginHorizontal: 12, marginTop: 8, padding: 14, borderRadius: 12, borderLeftWidth: 3, backgroundColor: cores.superficieElevada, flexDirection: "row", gap: 8 },
  conteudo: { flex: 1, gap: 4 }, titulo: { color: cores.texto, fontSize: 15, fontWeight: "600" },
  texto: { color: cores.secundario, fontSize: 13, lineHeight: 20 }, fechar: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
});
