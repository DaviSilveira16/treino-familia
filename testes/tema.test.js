const assert = require("node:assert/strict");
const { carregar } = require("./suporte.cjs");
const { TEMAS, cores, obterCorTema, contraste, corDeTexto, textoSobreCor } = carregar("servicos/tema.ts");
assert.equal(TEMAS.length,8);
for(const tema of TEMAS){
  assert.equal(obterCorTema(tema.cor),tema.cor,"A cor persistida deve ser preservada");
  assert.ok(contraste(textoSobreCor(tema.cor),tema.cor)>=4.5,tema.nome+" preenchimento");
  assert.ok(contraste(corDeTexto(tema.cor),cores.superficie)>=4.5,tema.nome+" texto");
  assert.ok(contraste(corDeTexto(tema.cor),cores.superficieElevada)>=4.5,tema.nome+" texto em botões secundários");
}
assert.equal(obterCorTema("#badbad"),TEMAS[0].cor);
assert.equal(obterCorTema(null),TEMAS[0].cor);
console.log("OK tema: oito opções preservadas, contraste em textos e botões e fallback seguro");
