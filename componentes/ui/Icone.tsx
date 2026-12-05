import React, { memo } from "react";
import { View } from "react-native";
import { cores } from "../../servicos/tema";

export type NomeIcone = "treino" | "cardio" | "evolucao" | "grafico" | "historico" | "calendario" | "familia" | "nutricao";
type Forma = { x: number; y: number; w: number; h: number; raio?: number; giro?: number; cheio?: boolean };
const formas: Record<NomeIcone, Forma[]> = {
  treino: [{ x: 3, y: 8, w: 4, h: 12 }, { x: 21, y: 8, w: 4, h: 12 }, { x: 7, y: 12, w: 14, h: 4 }, { x: 0, y: 11, w: 3, h: 6 }, { x: 25, y: 11, w: 3, h: 6 }],
  cardio: [{ x: 0, y: 13, w: 7, h: 2, cheio: true }, { x: 5, y: 9, w: 10, h: 2, giro: -65, cheio: true }, { x: 9, y: 14, w: 13, h: 2, giro: 65, cheio: true }, { x: 17, y: 16, w: 9, h: 2, giro: -55, cheio: true }, { x: 22, y: 13, w: 6, h: 2, cheio: true }],
  evolucao: [{ x: 3, y: 18, w: 22, h: 2, giro: -40, cheio: true }, { x: 17, y: 5, w: 9, h: 2, cheio: true }, { x: 24, y: 5, w: 2, h: 9, cheio: true }],
  grafico: [{ x: 3, y: 16, w: 5, h: 10 }, { x: 12, y: 10, w: 5, h: 16 }, { x: 21, y: 3, w: 5, h: 23 }],
  historico: [{ x: 3, y: 3, w: 22, h: 22, raio: 12 }, { x: 13, y: 7, w: 2, h: 8, cheio: true }, { x: 14, y: 13, w: 6, h: 2, cheio: true }],
  calendario: [{ x: 3, y: 5, w: 22, h: 21, raio: 4 }, { x: 8, y: 1, w: 2, h: 8, cheio: true }, { x: 19, y: 1, w: 2, h: 8, cheio: true }, { x: 4, y: 11, w: 20, h: 2, cheio: true }, { x: 8, y: 17, w: 4, h: 4, cheio: true }],
  familia: [{ x: 10, y: 1, w: 8, h: 8, raio: 5 }, { x: 1, y: 6, w: 6, h: 6, raio: 4 }, { x: 21, y: 6, w: 6, h: 6, raio: 4 }, { x: 7, y: 14, w: 14, h: 12, raio: 6 }, { x: 0, y: 16, w: 5, h: 9, raio: 3 }, { x: 23, y: 16, w: 5, h: 9, raio: 3 }],
  nutricao: [{ x: 4, y: 8, w: 20, h: 18, raio: 8 }, { x: 14, y: 1, w: 9, h: 5, raio: 4, giro: -25 }, { x: 12, y: 5, w: 2, h: 6, cheio: true }],
};
/** Uma família de traços nativos, sem fontes ou bibliotecas adicionais. */
export const Icone = memo(function Icone({ nome, cor = cores.secundario, tamanho = 24 }: { nome: NomeIcone; cor?: string; tamanho?: number }) {
  const escala = tamanho / 28;
  return <View accessible={false} importantForAccessibility="no" style={{ width: tamanho, height: tamanho }}>
    {formas[nome].map((f, i) => <View key={i} style={{ position: "absolute", left: f.x * escala, top: f.y * escala, width: f.w * escala, height: f.h * escala,
      borderRadius: (f.raio ?? 1) * escala, borderWidth: f.cheio ? 0 : 1.7, borderColor: cor, backgroundColor: f.cheio ? cor : "transparent", transform: [{ rotate: `${f.giro ?? 0}deg` }] }} />)}
  </View>;
});
