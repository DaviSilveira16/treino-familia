const assert = require("node:assert/strict");
const { carregar } = require("./suporte.cjs");
const { analisarHistorico } = carregar("servicos/analiseTreinos.ts");
const { montarGraficoEvolucao } = carregar("servicos/graficoEvolucao.ts");
const local = (valor) => JSON.parse(JSON.stringify(valor));
const sessoes = [1, 2].map(i => ({ id: `s${i}`, started_at: `2026-12-0${i}T12:00:00Z`, status: "concluido" }));
const serie = (sessao, numero, peso, reps, exercicio = "a") => ({ session_id: sessao, exercise_id: exercicio, exercise_name: "Remada", set_number: numero, reps, weight_kg: peso });
const analise = analisarHistorico(sessoes, [
  serie("s1", 2, 20, 12), serie("s1", 1, 25.5, 8), serie("s2", 1, 30, 6), serie("s2", 2, 0, 15),
  serie("s2", 1, 90, 5, "b"), serie("nao-existe", 1, 100, 1),
]);
const pontos = analise.porExercicio["exercicio:a"].pontos;
assert.deepEqual(local(pontos[0].series.map(s=>[s.numero,s.pesoKg,s.repeticoes])), [[1,25.5,8],[2,20,12]]);
const tempo = montarGraficoEvolucao(pontos,"sessoes");
assert.deepEqual(local(tempo.dados.map(p=>[p.sessaoId,p.pesoKg,p.repeticoes])), [["s1",25.5,8],["s2",30,6]]);
assert.equal(tempo.dados[0].x,0); assert.equal(tempo.dados[1].x,1);
assert.ok(tempo.dados[1].y < tempo.dados[0].y,"Cargas maiores ficam acima no eixo Y");
const xy = montarGraficoEvolucao(pontos,"repeticoes");
assert.equal(xy.dados.length,4,"Cada série real aparece sem juntar exercícios homônimos");
assert.deepEqual(local(xy.dados.map(p=>p.repeticoes)),[6,8,12,15]);
assert.ok(xy.dados.some(p=>p.pesoKg===0),"Carga zero permanece representada");
for(const modo of ["sessoes","repeticoes"]) {
  const vazio=montarGraficoEvolucao([],modo); assert.equal(vazio.dados.length,0); assert.ok(Number.isFinite(vazio.maxX));
  const unico=montarGraficoEvolucao([pontos[0]],modo);
  for(const p of unico.dados) assert.ok(Number.isFinite(p.x)&&p.x>=0&&p.x<=1&&Number.isFinite(p.y)&&p.y>=0&&p.y<=1);
}
assert.equal(montarGraficoEvolucao([pontos[0]],"sessoes").dados[0].x,0.5);
const invalidos=montarGraficoEvolucao([{...pontos[0],series:[{numero:1,repeticoes:NaN,pesoKg:20},{numero:2,repeticoes:5,pesoKg:-1}]}],"repeticoes");
assert.equal(invalidos.dados.length,0);
console.log("OK gráfico: eixos, séries reais, ordem, repetições na carga correta, homônimos, zero e histórico vazio");
