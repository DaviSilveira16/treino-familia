import React, { memo } from "react";
import { Text, View } from "react-native";
import { CronometroTreino } from "./ContadoresTreino";
import { estilos } from "../telas/TreinoAtivo.estilos";

export const ResumoTreinoAtivo = memo(function ResumoTreinoAtivo({ inicio, fim, estaEmFoco, corTema, totalSeriesConcluidas, totalSeries, progressoPercentual, proximaSerie, volumeTotal }: {
  inicio: string; fim?: string; estaEmFoco: boolean; corTema: string;
  totalSeriesConcluidas: number; totalSeries: number; progressoPercentual: number;
  proximaSerie?: { exercise_name: string; set_number: number } | null; volumeTotal: number;
}) {
  return (            <View style={[estilos.cartaoResumo, { borderColor: corTema }]}>
              <Text style={estilos.rotulo}>TEMPO DE TREINO</Text>
              <CronometroTreino
                inicio={inicio}
                fim={fim}
                ativo={estaEmFoco}
                cor={corTema}
              />
              <Text style={estilos.progressoTexto}>
                {totalSeriesConcluidas} de {totalSeries} séries ·{" "}
                {progressoPercentual}% concluído
              </Text>
              <View
                style={estilos.trilhaProgresso}
                accessibilityRole="progressbar"
                accessibilityValue={{
                  min: 0,
                  max: 100,
                  now: progressoPercentual,
                }}
              >
                <View
                  style={[
                    estilos.preenchimentoProgresso,
                    {
                      width: `${progressoPercentual}%`,
                      backgroundColor: corTema,
                    },
                  ]}
                />
              </View>
              {proximaSerie ? (
                <Text style={estilos.proximaSerie}>
                  Próxima: {proximaSerie.exercise_name} · série{" "}
                  {proximaSerie.set_number}
                </Text>
              ) : (
                <Text style={estilos.proximaSerie}>
                  Todas as séries foram concluídas! 🎉
                </Text>
              )}
              <View style={estilos.linhaIndicadores}>
                <View style={estilos.indicador}>
                  <Text style={estilos.indicadorNumero}>
                    {totalSeriesConcluidas}
                  </Text>
                  <Text style={estilos.secundario}>séries</Text>
                </View>
                <View style={estilos.indicador}>
                  <Text style={estilos.indicadorNumero}>
                    {Math.round(volumeTotal).toLocaleString("pt-BR")}
                  </Text>
                  <Text style={estilos.secundario}>kg × reps</Text>
                </View>
              </View>
            </View>
);
});
