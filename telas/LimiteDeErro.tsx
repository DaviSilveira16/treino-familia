import { cores } from "../servicos/tema";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";

import Diagnostico from "../componentes/Diagnostico";
import { registrarDiagnostico } from "../servicos/diagnostico";

type Props = { children: React.ReactNode };
type Estado = { houveErro: boolean };

/** Mantém uma alternativa visível caso alguma tela lance um erro ao renderizar. */
export default class LimiteDeErro extends React.Component<Props, Estado> {
  state: Estado = { houveErro: false };

  static getDerivedStateFromError(): Estado {
    return { houveErro: true };
  }

  componentDidCatch(erro: Error) {
    registrarDiagnostico("interface", "FALHA");
    // Não envia dados de conta ou de saúde a serviços externos.
    console.error("Falha ao renderizar o Treino Família:", erro);
  }

  render() {
    if (!this.state.houveErro) return this.props.children;

    return (
      <ScrollView contentContainerStyle={[estilos.tela, { flexGrow: 1 }]}>
        <Text style={estilos.icone}>⚠️</Text>
        <Text style={estilos.titulo}>Não foi possível abrir esta tela</Text>
        <Text style={estilos.texto}>
          Ocorreu um problema inesperado na interface. Seus treinos já
          confirmados permanecem registrados na sua conta.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          style={estilos.botao}
          onPress={() => this.setState({ houveErro: false })}
        >
          <Text style={estilos.textoBotao}>Tentar novamente</Text>
        </TouchableOpacity>
        <Diagnostico />
        {Platform.OS === "web" && typeof window !== "undefined" ? (
          <TouchableOpacity
            accessibilityRole="button"
            style={estilos.botaoSecundario}
            onPress={() => window.location.reload()}
          >
            <Text style={estilos.textoSecundario}>Recarregar aplicativo</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    );
  }
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
    minHeight: 0,
    backgroundColor: cores.fundo,
    justifyContent: "center",
    alignItems: "center",
    padding: 26,
    gap: 14,
  },
  icone: { fontSize: 34 },
  titulo: {
    color: "#F1F5F2",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
  },
  texto: {
    color: cores.secundario,
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    maxWidth: 400,
  },
  botao: {
    marginTop: 8,
    backgroundColor: "#1689E7",
    borderRadius: 12,
    minHeight: 48,
    minWidth: 210,
    alignItems: "center",
    justifyContent: "center",
  },
  textoBotao: { color: "#0C151E", fontWeight: "700" },
  botaoSecundario: { padding: 12, minHeight: 44, justifyContent: "center" },
  textoSecundario: { color: "#B0CBE1", fontWeight: "700" },
});
