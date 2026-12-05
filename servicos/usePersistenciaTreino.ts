import { useCallback, useEffect } from "react";
import { gravarRascunho, type TreinoRascunho, type SerieRascunho } from "./treinoLocal";

/** Mantém o disco como primeira etapa de cada operação e do autosave. */
export function usePersistenciaTreino({ montarRascunho, series, sessao, exercicios, intensidade, esforco, descanso, finalizacao, onErro }: {
  montarRascunho: (series?: SerieRascunho[]) => TreinoRascunho | null;
  series: TreinoRascunho["series"]; sessao: TreinoRascunho["sessao"] | null;
  exercicios: TreinoRascunho["exercicios"]; intensidade: TreinoRascunho["intensidade"];
  esforco: TreinoRascunho["esforco"]; descanso: TreinoRascunho["descanso"];
  finalizacao: TreinoRascunho["finalizacao"]; onErro: (mensagem: string) => void;
}) {
  const salvarLocal = useCallback(async (novasSeries?: SerieRascunho[]) => {
    const rascunho = montarRascunho(novasSeries);
    if (rascunho) await gravarRascunho(rascunho);
  }, [montarRascunho]);
  useEffect(() => {
    if (!sessao) return;
    void salvarLocal().catch(() => onErro("Não foi possível salvar o rascunho no aparelho. Verifique o armazenamento."));
  }, [series, sessao, exercicios, intensidade, esforco, descanso, finalizacao, salvarLocal, onErro]);
  return salvarLocal;
}
