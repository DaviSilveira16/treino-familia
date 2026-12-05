// Mede CPU/serialização com armazenamento simulado; não mede o disco de um celular.
const { performance } = require("node:perf_hooks");
const { carregar, armazenamento } = require("../testes/suporte.cjs");
const amostras = [];
const storage = armazenamento();
let gravacoes = 0;
const setItem = storage.default.setItem;
storage.default.setItem = async (...args) => { gravacoes++; return setItem(...args); };
const repo = carregar("servicos/nutricaoRepositorio.ts", {
  "@react-native-async-storage/async-storage": storage,
  "../supabase": { supabase: {} },
  "./revisaoDados": { registrarMudancaDeDados() {} },
  "./performance": { medir: async (operacao, tarefa) => {
    const inicio = performance.now();
    try { return await tarefa(); }
    finally { amostras.push({ operacao, ms: performance.now() - inicio }); }
  } },
}, { navigator: { onLine: false } });
async function executar() {
  console.log("Benchmark local: dados fictícios; CPU/JSON com armazenamento em memória.");
  const resultados = [];
  for (const dias of [30, 365, 1095]) {
    const entradas = {};
    for (let i = 0; i < dias; i++) {
      const data = new Date(Date.UTC(2023, 0, i + 1)).toISOString().slice(0, 10);
      const documento = { id: `dia-${i}`, usuarioId: "benchmark", data, concluido: false,
        modeloOrigemId: null, modeloVersao: null, configuracao: null, alteradoEm: "2026-12-05T12:00:00Z",
        refeicoes: Array.from({ length: 4 }, (_, r) => ({ id: `ref-${r}`, nome: "Refeição de teste", horario: "12:00",
          itens: Array.from({ length: 5 }, (_, a) => ({ id: `item-${a}`, alimentoId: "alimento", nome: "Alimento de teste", marca: "", preparo: "",
            fonte: "Fixture", gramas: 100, baseGramas: 100, consumido: true,
            nutrientesBase: { kcal: 100, proteinas: 10, carboidratos: 10, gorduras: 2 } })) })) };
      entradas[`day:${data}`] = { tipo: "day", id: documento.id, documento, revision: 1, fila: [] };
    }
    const texto = JSON.stringify({ versao: 1, usuarioId: "benchmark", entradas, alimentos: {}, copias: [], erro: null, sincronizadoAte: {} });
    storage.dados.set("@treino-familia:nutricao:v1:benchmark", texto);
    amostras.length = 0; gravacoes = 0;
    for (let n = 0; n < 12; n++) {
      await repo.lerEstadoNutricaoLocal("benchmark", "2025-01-01", "2025-01-31");
      await repo.sincronizarNutricao("benchmark");
    }
    const p95 = (rotulo) => {
      const tempos = amostras.filter(a => a.operacao === rotulo).map(a => a.ms).sort((a,b) => a-b);
      return Number((tempos[Math.ceil(tempos.length * .95) - 1] ?? 0).toFixed(2));
    };
    resultados.push({ dias, megabytes: Number((Buffer.byteLength(texto) / 1048576).toFixed(2)),
      parseP95Ms: p95("nutricao.armazenamento.interpretar"), serializarP95Ms: p95("nutricao.armazenamento.serializar"), gravacoesSemMudanca: gravacoes });
  }
  console.table(resultados);
}
executar().catch(erro => { console.error(erro); process.exitCode = 1; });
