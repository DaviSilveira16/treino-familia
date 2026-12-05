import { Icone } from "../componentes/ui/Icone";
import { corDeTexto, cores, tipografia } from "../servicos/tema";
import React from "react";
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import TreinoDoDia from "./TreinoDoDia";
import ResumoSemanal from "./ResumoSemanal";

const COR_PADRAO = "#35D07F";

const telas = [
  {
    id: "treinos",
    titulo: "Meus treinos",
    descricao: "Acesse seus treinos e exercícios",
    icone: "treino",
  },
  {
    id: "cardios",
    titulo: "Meus Cardios",
    descricao: "Cadastre e acompanhe seus cardios",
    icone: "cardio",
  },
  {
    id: "evolucao",
    titulo: "Evolução física",
    descricao: "Acompanhe seu peso e suas medidas",
    icone: "evolucao",
  },
  {
    id: "evolucaoTreinos",
    titulo: "Evolução dos treinos",
    descricao: "Compare cargas, repetições e volume por exercício",
    icone: "grafico",
  },
  {
    id: "historico",
    titulo: "Histórico",
    descricao: "Consulte seus treinos anteriores",
    icone: "historico",
  },
  {
    id: "frequencia",
    titulo: "Frequência",
    descricao: "Veja sua frequência de treinamento",
    icone: "calendario",
  },
] as const;

type Props = {
  nomeUsuario: string;
  fotoUrl: string | null;
  corTema: string;
  onSair: () => void;
  onNavegar: (rota: (typeof telas)[number]["id"] | "perfil") => void;
  onAbrirTreino: (plano: { planId: string; planName: string }) => void;
};

export default function PainelInicial({ nomeUsuario, fotoUrl, corTema, onSair, onNavegar, onAbrirTreino }: Props) {
  return (
    <View style={estilos.container}>
      <ScrollView
        contentContainerStyle={estilos.conteudoHome}
        showsVerticalScrollIndicator={false}
      >
        <View style={estilos.topoHome}>
          <View style={estilos.informacoesUsuario}>
            <Text style={[estilos.marcaPequena, { color: corDeTexto(corTema) }]}>
              TREINO FAMÍLIA
            </Text>

            <Text
              style={estilos.tituloHome}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              Olá, {nomeUsuario}!
            </Text>

            <Text style={estilos.subtituloHome}>
              Vamos treinar hoje?
            </Text>
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Abrir perfil"
            style={[
              estilos.avatar,
              {
                backgroundColor: `${corTema}30`,
                borderColor: corTema,
              },
            ]}
            onPress={() => onNavegar("perfil")}
            activeOpacity={0.8}
          >
            {fotoUrl ? (
              <Image
                source={{ uri: fotoUrl }}
                style={estilos.imagemAvatar}
              />
            ) : (
              <Text style={[estilos.avatarTexto, { color: corDeTexto(corTema) }]}>
                {nomeUsuario.charAt(0).toUpperCase()}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <TreinoDoDia
          onAbrirFrequencia={() => onNavegar("frequencia")}
          onAbrirTreino={(plano) =>
            plano
              ? onAbrirTreino(plano)
              : onNavegar("treinos")
          }
          corTema={corTema}
        />

        <ResumoSemanal corTema={corTema} />

        <Text style={estilos.tituloSecao}>Seu espaço de treino</Text>

        <View style={estilos.listaCartoes}>
          {telas.map((tela) => (
            <TouchableOpacity
              key={tela.id}
              style={estilos.cartaoHome}
              onPress={() => onNavegar(tela.id)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  estilos.iconeCartao,
                  { backgroundColor: `${corTema}20` },
                ]}
              >
                <Icone nome={tela.icone} cor={corDeTexto(corTema)} tamanho={24} />
              </View>

              <View style={estilos.textoCartao}>
                <Text style={estilos.tituloCartao}>
                  {tela.titulo}
                </Text>

                <Text style={estilos.descricaoCartao}>
                  {tela.descricao}
                </Text>
              </View>

              <Text style={[estilos.setaCartao, { color: corDeTexto(corTema) }]}>
                ›
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={estilos.botaoSair}
          onPress={onSair}
          activeOpacity={0.8}
        >
          <Text style={estilos.textoBotaoSair}>Sair da conta</Text>
        </TouchableOpacity>

        <Text style={estilos.rodapeHome}>
          Treino Família · Evoluindo juntos
        </Text>
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundo },
  conteudoHome: {
    paddingHorizontal: 22,
    paddingTop: 32,
    paddingBottom: 30,
  },
  topoHome: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
    gap: 12,
  },
  informacoesUsuario: {
    flex: 1,
    minWidth: 0,
  },
  marcaPequena: {
    color: COR_PADRAO,
    fontSize: tipografia.legenda,
    fontWeight: "700",
    letterSpacing: 2,
    marginBottom: 8,
  },
  tituloHome: {
    color: cores.texto,
    fontSize: 27,
    fontWeight: "700",
  },
  subtituloHome: {
    color: cores.secundario,
    fontSize: 14,
    marginTop: 7,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: cores.superficieElevada,
    borderWidth: 1,
    borderColor: COR_PADRAO,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
  },
  imagemAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarTexto: {
    color: COR_PADRAO,
    fontSize: 22,
    fontWeight: "700",
  },
  tituloSecao: {
    color: cores.texto,
    fontSize: 19,
    fontWeight: "700",
    marginBottom: 16,
  },
  listaCartoes: {
    gap: 0,
  },
  cartaoHome: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "transparent",
    borderBottomWidth: 1,
    borderBottomColor: cores.borda,
    paddingVertical: 18,
  },
  iconeCartao: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: cores.superficieElevada,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  emojiCartao: {
    fontSize: 23,
  },
  textoCartao: {
    flex: 1,
  },
  tituloCartao: {
    color: cores.texto,
    fontSize: tipografia.campo,
    fontWeight: "700",
  },
  descricaoCartao: {
    color: cores.secundario,
    fontSize: tipografia.legenda,
    marginTop: 5,
    lineHeight: 17,
  },
  setaCartao: {
    color: COR_PADRAO,
    fontSize: 28,
    marginLeft: 8,
  },
  botaoSair: {
    borderWidth: 1,
    borderColor: "#454D48",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 28,
  },
  textoBotaoSair: {
    color: "#D6DDD8",
    fontWeight: "600",
    fontSize: 14,
  },
  rodapeHome: {
    color: cores.discreto,
    fontSize: tipografia.legenda,
    textAlign: "center",
    marginTop: 22,
  },
});
