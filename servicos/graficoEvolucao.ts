import type { PontoEvolucao } from "./analiseTreinos";

export type ModoGraficoEvolucao = "sessoes" | "repeticoes";

function tetoEscala(valor: number) {
  if (valor <= 0) return 1;
  const base = 10 ** Math.floor(Math.log10(valor));
  return Math.ceil(valor / base / 0.5) * base * 0.5;
}

/** Coordenadas normalizadas: X cresce à direita e Y cresce para baixo. */
export function montarGraficoEvolucao(pontos: PontoEvolucao[], modo: ModoGraficoEvolucao) {
  const dados = pontos.flatMap((ponto) => modo === "sessoes"
    ? [{ sessaoId: ponto.id, x: Date.parse(ponto.data), pesoKg: ponto.cargaMaxima, repeticoes: ponto.repsNaMaiorCarga }]
    : (ponto.series ?? []).map((serie) => ({ sessaoId: ponto.id, x: serie.repeticoes, pesoKg: serie.pesoKg, repeticoes: serie.repeticoes })))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.pesoKg) && p.pesoKg >= 0 && Number.isFinite(p.repeticoes) && p.repeticoes > 0)
    .sort((a, b) => a.x - b.x);
  const maxPeso = tetoEscala(Math.max(0, ...dados.map((p) => p.pesoKg)));
  const minX = modo === "repeticoes" || !dados.length ? 0 : Math.min(...dados.map((p) => p.x));
  const maxX = modo === "repeticoes"
    ? Math.max(1, Math.ceil(Math.max(0, ...dados.map((p) => p.x)) / 4) * 4)
    : dados.length ? Math.max(...dados.map((p) => p.x)) : 0;
  return { maxPeso, maxX, dados: dados.map((p) => ({ ...p,
    x: maxX === minX ? 0.5 : (p.x - minX) / (maxX - minX),
    y: 1 - p.pesoKg / maxPeso,
  })) };
}
