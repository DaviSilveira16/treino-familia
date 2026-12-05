import { useCallback, useEffect, useRef, type ComponentRef, type RefObject } from "react";
import { Platform, ScrollView, View } from "react-native";

type Pendente = { exercicioId: string; destino: string; sessaoId: string; layoutConfirmado: boolean; ultimoY: number | null };
type Referencias = {
  sessaoRef: RefObject<{ id: string } | null>;
  finalizacaoRef: RefObject<unknown>;
  bloqueioRef: RefObject<boolean>;
};

/** Mede o destino após o recolhimento do cartão, inclusive após respostas da rede. */
export function useAvancoExercicio({ estaEmFoco, sessaoId, sincronizando, sessaoRef, finalizacaoRef, bloqueioRef }: Referencias & {
  estaEmFoco: boolean; sessaoId?: string; sincronizando: boolean;
}) {
  const rolagemRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const conteudoRef = useRef<ComponentRef<typeof View>>(null);
  const cartoesExerciciosRef = useRef(new Map<string, ComponentRef<typeof View>>());
  const avancoPendenteRef = useRef<Pendente | null>(null);
  const quadroAvancoRef = useRef<number | null>(null);
  const emFocoRef = useRef(estaEmFoco);
  useEffect(() => { emFocoRef.current = estaEmFoco; }, [estaEmFoco]);

  const cancelarAvancoExercicio = useCallback(() => {
    avancoPendenteRef.current = null;
    if (quadroAvancoRef.current !== null) cancelAnimationFrame(quadroAvancoRef.current);
    quadroAvancoRef.current = null;
  }, []);
  const agendarAvancoExercicio = useCallback(() => {
    if (!avancoPendenteRef.current || quadroAvancoRef.current !== null) return;
    quadroAvancoRef.current = requestAnimationFrame(() => {
      quadroAvancoRef.current = null;
      const pendente = avancoPendenteRef.current;
      if (!pendente) return;
      if (!emFocoRef.current || sessaoRef.current?.id !== pendente.sessaoId || finalizacaoRef.current || bloqueioRef.current) {
        avancoPendenteRef.current = null;
        return;
      }
      const destino = cartoesExerciciosRef.current.get(pendente.destino);
      const conteudo = conteudoRef.current;
      if (!pendente.layoutConfirmado || !destino || !conteudo) return;
      destino.measureLayout(conteudo, (_x, y) => {
        if (avancoPendenteRef.current !== pendente || !emFocoRef.current ||
            sessaoRef.current?.id !== pendente.sessaoId || finalizacaoRef.current || bloqueioRef.current ||
            !Number.isFinite(y) || !rolagemRef.current) return;
        const posicao = Math.max(0, y - 12);
        if (pendente.ultimoY !== null && Math.abs(pendente.ultimoY - posicao) < 1) return;
        const primeiroAvanco = pendente.ultimoY === null;
        pendente.ultimoY = posicao;
        rolagemRef.current.scrollTo({ y: posicao, animated: primeiroAvanco && Platform.OS !== "web" });
      });
    });
  }, [sessaoRef, finalizacaoRef, bloqueioRef]);
  const confirmarLayoutAvanco = useCallback(() => {
    if (avancoPendenteRef.current) avancoPendenteRef.current.layoutConfirmado = true;
    agendarAvancoExercicio();
  }, [agendarAvancoExercicio]);
  const aoRedimensionarExercicio = useCallback((id: string) => {
    if (avancoPendenteRef.current?.exercicioId === id) confirmarLayoutAvanco();
  }, [confirmarLayoutAvanco]);
  const aoConcluirExercicio = useCallback((id: string) => {
    if (avancoPendenteRef.current?.exercicioId === id) agendarAvancoExercicio();
  }, [agendarAvancoExercicio]);
  useEffect(() => { agendarAvancoExercicio(); }, [sincronizando, agendarAvancoExercicio]);
  useEffect(() => cancelarAvancoExercicio, [estaEmFoco, sessaoId, cancelarAvancoExercicio]);
  return { rolagemRef, conteudoRef, cartoesExerciciosRef, avancoPendenteRef,
    cancelarAvancoExercicio, confirmarLayoutAvanco, aoRedimensionarExercicio, aoConcluirExercicio };
}
