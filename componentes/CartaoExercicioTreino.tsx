import { cores, corDeTexto, tipografia } from "../servicos/tema";
import React, { memo, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import RepetirCarga from "./RepetirCarga";
import {
  ActivityIndicator,
  type LayoutChangeEvent,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { PlanoExercicio, SerieRascunho } from "../servicos/treinoLocal";
import type { RecordeExercicio } from "../servicos/maioresSeriesTreino";

type Props = {
  exercicio: PlanoExercicio;
  series: SerieRascunho[];
  chaveRecolhimento?: string;
  acoesFoto?: React.ReactNode;
  recorde?: RecordeExercicio;
  cor: string;
  proximaChave?: string;
  envioEmCurso?: boolean;
  bloqueado: boolean;
  chaveSalvando: string | null;
  onCampo: (chave: string, campo: "reps" | "weight_kg", valor: string) => void;
  onRepetirCarga: (
    exercicioId: string,
    carga: string,
    cargasAnteriores?: Record<string, string>,
  ) => void;
  onAlternar: (serie: SerieRascunho) => void;
  onCopiar: (id: string) => void;
  onEditar?: (id: string) => void;
  onRetirar?: (id: string) => void;
  onAdicionarSerie?: (id: string) => void;
  onRetirarSerie?: (serie: SerieRascunho) => void;
  onLayout?: (evento: LayoutChangeEvent) => void;
  onConcluido?: (exercicioId: string) => void;
  referencia?: React.Ref<React.ComponentRef<typeof View>>;
};

const ControleSerie = memo(function ControleSerie({
  serie,
  cor,
  proxima,
  bloqueado,
  salvando,
  onCampo,
  onAlternar,
}: {
  serie: SerieRascunho;
  cor: string;
  proxima: boolean;
  bloqueado: boolean;
  salvando: boolean;
  onCampo: Props["onCampo"];
  onAlternar: Props["onAlternar"];
}) {
  const desabilitado = bloqueado || salvando;
  const rotulo = `${serie.exercise_name}, série ${serie.set_number}`;
  const ajustar = (campo: "reps" | "weight_kg", delta: number) => {
    const atual = Number(serie[campo].replace(",", "."));
    const valor = Math.max(
      campo === "reps" ? 1 : 0,
      Math.min(
        campo === "reps" ? 1000 : 2000,
        Math.round(((Number.isFinite(atual) ? atual : 0) + delta) * 10) / 10,
      ),
    );
    onCampo(serie.chave, campo, String(valor));
  };
  return (
    <View
      style={[
        estilos.serie,
        (serie.concluida || proxima) && { borderColor: cor },
      ]}
    >
      <Text style={estilos.rotulo}>Série {serie.set_number}</Text>
      <View style={estilos.campos}>
        {(["reps", "weight_kg"] as const).map((campo) => (
          <View key={campo} style={estilos.campo}>
            <Text style={estilos.ajuda}>
              {campo === "reps" ? "Repetições realizadas" : "Carga (kg)"}
            </Text>
            <TextInput
              accessibilityLabel={`${rotulo}, ${campo === "reps" ? "repetições realizadas" : "carga em quilos"}`}
              style={estilos.input}
              value={serie[campo]}
              onChangeText={(valor) => onCampo(serie.chave, campo, valor)}
              keyboardType={campo === "reps" ? "number-pad" : "decimal-pad"}
              editable={!serie.concluida && !desabilitado}
            />
            <View style={estilos.campos}>
              {[-1, 1].map((sinal) => (
                <TouchableOpacity
                  key={sinal}
                  accessibilityRole="button"
                  accessibilityLabel={`${sinal < 0 ? "Diminuir" : "Aumentar"} ${campo === "reps" ? "repetições" : "carga em 2,5 kg"}, ${rotulo}`}
                  disabled={serie.concluida || desabilitado}
                  style={estilos.ajuste}
                  onPress={() =>
                    ajustar(campo, sinal * (campo === "reps" ? 1 : 2.5))
                  }
                >
                  <Text style={estilos.texto}>
                    {sinal < 0 ? "−" : "+"}
                    {campo === "reps" ? "1" : "2,5"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${serie.concluida ? "Desmarcar" : "Concluir"} ${rotulo}`}
        accessibilityState={{
          disabled: desabilitado,
          selected: serie.concluida,
        }}
        disabled={desabilitado}
        onPress={() => onAlternar(serie)}
        style={[
          estilos.concluir,
          { backgroundColor: serie.concluida ? "#26342B" : cor },
        ]}
      >
        {salvando ? (
          <ActivityIndicator color={cor} />
        ) : (
          <Text
            style={[
              estilos.texto,
              { color: serie.concluida ? cor : cores.fundo, textAlign: "center" },
            ]}
          >
            {serie.pendente
              ? serie.pendente === "salvar"
                ? "✓ Concluída · aguardando envio"
                : "↻ Desmarcada · aguardando envio"
              : serie.concluida
                ? "✓ Série concluída · desfazer"
                : "Marcar série concluída"}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
});

export const CartaoExercicioTreino = memo(function CartaoExercicioTreino({
  exercicio,
  series,
  chaveRecolhimento,
  acoesFoto,
  recorde,
  cor,
  proximaChave,
  bloqueado,
  envioEmCurso,
  chaveSalvando,
  onCampo,
  onRepetirCarga,
  onAlternar,
  onCopiar,
  onEditar,
  onRetirar,
  onAdicionarSerie,
  onRetirarSerie,
  onLayout,
  onConcluido,
  referencia,
}: Props) {
  const concluidas = series.filter((serie) => serie.concluida).length;
  const completo = series.length > 0 && concluidas === series.length;
  const [estadoCartao, setEstadoCartao] = useState<{
    completo: boolean;
    recolhido: boolean | null;
  }>({ completo, recolhido: null });
  const [preferenciaLida, setPreferenciaLida] = useState(false);
  if (estadoCartao.completo !== completo) {
    setEstadoCartao({ completo, recolhido: null });
  }
  const recolhido = estadoCartao.recolhido ?? completo;
  const completoAnterior = useRef(completo);
  useEffect(() => {
    const acabouDeConcluir = completo && !completoAnterior.current;
    completoAnterior.current = completo;
    if (acabouDeConcluir) onConcluido?.(exercicio.id);
  }, [completo, exercicio.id, onConcluido]);

  useEffect(() => {
    if (!chaveRecolhimento) return;
    let ativo = true;
    void AsyncStorage.getItem(chaveRecolhimento)
      .then((valor) => {
        if (!ativo || !valor) return;
        const salvo = JSON.parse(valor) as typeof estadoCartao;
        if (typeof salvo?.recolhido !== "boolean") return;
        setEstadoCartao((atual) => atual.recolhido === null && atual.completo === salvo.completo ? salvo : atual);
      })
      .catch(() => {})
      .finally(() => { if (ativo) setPreferenciaLida(true); });
    return () => { ativo = false; };
  }, [chaveRecolhimento]);

  useEffect(() => {
    if (!chaveRecolhimento || !preferenciaLida) return;
    const gravacao = estadoCartao.recolhido === null
      ? AsyncStorage.removeItem(chaveRecolhimento)
      : AsyncStorage.setItem(chaveRecolhimento, JSON.stringify(estadoCartao));
    void gravacao.catch(() => {});
  }, [chaveRecolhimento, estadoCartao, preferenciaLida]);
  const [repetir, setRepetir] = useState(false);
  const cargasAntesDeRepetir = useRef<Record<string, string>>({});
  const mudarCampo: Props["onCampo"] = (chave, campo, valor) => {
    if (campo === "weight_kg" && repetir) onRepetirCarga(exercicio.id, valor);
    else onCampo(chave, campo, valor);
  };
  return (
    <View ref={referencia} collapsable={false} style={estilos.cartao} onLayout={onLayout}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${recolhido ? "Expandir" : "Recolher"} ${exercicio.name}`}
        accessibilityState={{ expanded: !recolhido }}
        onPress={() => setEstadoCartao({ completo, recolhido: !recolhido })}
        style={{
          minHeight: 44,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <Text style={[estilos.titulo, { flex: 1 }]}>{exercicio.name}</Text>
        <Text style={{ color: corDeTexto(cor), fontSize: 24 }}>
          {recolhido ? "⌄" : "⌃"}
        </Text>
      </TouchableOpacity>
      <Text style={estilos.ajuda}>
        {concluidas}/{series.length}{" "}
        séries concluídas
      </Text>
      {!recolhido ? (
        <>
          {acoesFoto}
          {exercicio.avulso ? (
            <Text style={[estilos.ajuda, { color: corDeTexto(cor) }]}>
              Adaptado nesta sessão
            </Text>
          ) : null}
          {onEditar || onRetirar ? (
            <View style={estilos.campos}>
              {onEditar ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Editar ${exercicio.name}`}
                  disabled={bloqueado}
                  onPress={() => onEditar(exercicio.id)}
                  style={estilos.copiar}
                >
                  <Text style={{ color: corDeTexto(cor) }}>Editar exercício</Text>
                </TouchableOpacity>
              ) : null}
              {onRetirar ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Retirar ${exercicio.name} desta sessão`}
                  disabled={bloqueado}
                  onPress={() => onRetirar(exercicio.id)}
                  style={estilos.copiar}
                >
                  <Text style={{ color: "#FCA5A5" }}>Retirar da sessão</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
          <Text style={estilos.ajuda}>
            {series.filter((serie) => serie.concluida).length}/{series.length}{" "}
            séries concluídas · {exercicio.reps_goal} repetições previstas
          </Text>
          {recorde ? (
            <View style={estilos.referencia}>
              <Text style={estilos.texto}>
                Maior carga por série
              </Text>
              <Text style={estilos.ajuda}>
                Recorde de cada série entre os treinos concluídos. As datas podem ser diferentes.
              </Text>
              {recorde.series.map((serie) => <Text key={serie.set_number} style={estilos.ajuda}>
                {serie.set_number}ª série: {serie.reps} × {serie.weight_kg.toLocaleString("pt-BR")} kg · {new Date(serie.data).toLocaleDateString("pt-BR")}
              </Text>)}
              {recorde.desatualizado ? <Text style={estilos.ajuda}>Sem conexão: recordes da última consulta neste aparelho. Conecte-se para conferir alterações em outros aparelhos.</Text> : null}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Usar maiores cargas de ${exercicio.name} nas séries não concluídas`}
                disabled={
                  bloqueado ||
                  Boolean(envioEmCurso) ||
                  chaveSalvando !== null ||
                  !series.some((serie) => !serie.concluida && !serie.pendente)
                }
                style={estilos.copiar}
                onPress={() => { setRepetir(false); cargasAntesDeRepetir.current = {}; onCopiar(exercicio.id); }}
              >
                <Text style={{ color: corDeTexto(cor), fontWeight: "700" }}>
                  Usar maiores cargas nas séries abertas
                </Text>
              </TouchableOpacity>
              <Text style={estilos.ajuda}>
                A cópia substitui apenas os campos das séries abertas deste
                rascunho, pelo número de cada série. Ao finalizar e salvar, as
                séries realizadas passam a ser o padrão do treino.
              </Text>
            </View>
          ) : null}
          <RepetirCarga
            marcado={repetir}
            cor={cor}
            bloqueado={bloqueado}
            rotulo={`Repetir carga nas séries abertas de ${exercicio.name}`}
            onAlterar={(valor) => {
              if (valor) {
                const abertas = series.filter(
                  (s) => !s.concluida && !s.excluida && !s.pendente,
                );
                cargasAntesDeRepetir.current = Object.fromEntries(
                  abertas.map((s) => [s.chave, s.weight_kg]),
                );
                onRepetirCarga(exercicio.id, abertas[0]?.weight_kg ?? "");
              } else
                onRepetirCarga(exercicio.id, "", cargasAntesDeRepetir.current);
              setRepetir(valor);
            }}
          />
          {series.map((serie) => (
            <View key={serie.chave}>
              <ControleSerie
                serie={serie}
                cor={cor}
                proxima={proximaChave === serie.chave}
                bloqueado={
                  bloqueado || Boolean(envioEmCurso) || chaveSalvando !== null
                }
                salvando={chaveSalvando === serie.chave}
                onCampo={mudarCampo}
                onAlternar={onAlternar}
              />
              {onRetirarSerie ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Retirar série ${serie.set_number} de ${exercicio.name}`}
                  disabled={bloqueado || series.length <= 1}
                  style={estilos.copiar}
                  onPress={() => onRetirarSerie(serie)}
                >
                  <Text style={estilos.ajuda}>Retirar esta série</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ))}
          {onAdicionarSerie ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Adicionar série em ${exercicio.name}`}
              disabled={bloqueado || series.length >= 20}
              style={estilos.copiar}
              onPress={() => onAdicionarSerie(exercicio.id)}
            >
              <Text style={{ color: corDeTexto(cor), fontWeight: "700" }}>
                + Adicionar série
              </Text>
            </TouchableOpacity>
          ) : null}
        </>
      ) : null}
    </View>
  );
});
const estilos = StyleSheet.create({
  cartao: {
    backgroundColor: cores.superficie,
    borderColor: cores.borda,
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
    gap: 16,
  },
  serie: {
    backgroundColor: cores.superficie,
    borderColor: cores.borda,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  titulo: { color: cores.texto, fontWeight: "700", fontSize: 17 },
  rotulo: { color: cores.secundario, fontWeight: "700", fontSize: tipografia.legenda },
  ajuda: { color: cores.secundario, fontSize: tipografia.legenda, lineHeight: 19 },
  texto: { color: cores.texto, fontWeight: "700" },
  campos: { flexDirection: "row", gap: 10 },
  campo: { flex: 1, minWidth: 0, gap: 6 },
  input: {
    color: cores.texto,
    backgroundColor: cores.fundo,
    borderColor: "#38423B",
    borderWidth: 1,
    borderRadius: 9,
    padding: 10,
    minWidth: 0,
  },
  ajuste: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  concluir: {
    borderRadius: 9,
    padding: 12,
    minHeight: 44,
    justifyContent: "center",
  },
  referencia: {
    backgroundColor: "#1C2720",
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  copiar: { minHeight: 44, justifyContent: "center" },
});
