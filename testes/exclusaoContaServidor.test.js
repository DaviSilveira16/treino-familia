const assert = require("node:assert/strict");
const { carregar } = require("./suporte.cjs");
function ambiente(opcoes = {}) {
  let handler;
  let excluiu = false, gravacoes = 0;
  const cliente = {
    auth: {
      getUser: async () => ({ data: { user: opcoes.semUsuario ? null : { id: "u1", email: "teste@example.invalid" } }, error: null }),
      verifyOtp: async () => ({ data: { user: { id: opcoes.outroUsuario ? "u2" : "u1" } }, error: opcoes.otpInvalido ? new Error("OTP") : null }),
      admin: { deleteUser: async id => { assert.equal(id,"u1"); excluiu = true; return { error: null }; } },
    },
    rpc(nome) {
      if (nome === "tf_arquivos_proprios_conta") return { range: async () => ({ data: [], error: null }) };
      gravacoes++;
      return Promise.resolve({ error: opcoes.impedimento ? new Error("TF_FAMILIA_COMPARTILHADA") : null });
    },
  };
  carregar("supabase/functions/excluir-conta/index.ts", {
    "@supabase/supabase-js": { createClient: () => cliente },
  }, { Deno: { serve: fn => { handler = fn; }, env: { get: () => "fixture" } }, Response, Request });
  return { enviar: (corpo, auth = true, method = "POST") => handler(new Request("http://local.invalid", {
    method, headers: auth ? { authorization: "Bearer fixture" } : {},
    ...(method === "POST" ? { body: JSON.stringify(corpo) } : {}),
  })), estado: () => ({ excluiu, gravacoes }) };
}
(async () => {
  const corpo = { confirmacao: "EXCLUIR", codigo: "123456" };
  for (const opcoes of [{ outroUsuario: true }, { otpInvalido: true }, { semUsuario: true }]) {
    const a = ambiente(opcoes); assert.equal((await a.enviar(corpo)).status,401);
    assert.deepEqual(a.estado(), { excluiu: false, gravacoes: 0 });
  }
  let a=ambiente(); assert.equal((await a.enviar(corpo,false)).status,401);
  assert.equal((await a.enviar({ confirmacao: "EXCLUIR", codigo: "x" })).status,400);
  assert.equal((await a.enviar(null,true,"GET")).status,405);
  assert.deepEqual(a.estado(), { excluiu: false, gravacoes: 0 });
  a=ambiente({ impedimento: true }); assert.equal((await a.enviar(corpo)).status,409); assert.equal(a.estado().excluiu,false);
  a=ambiente(); assert.equal((await a.enviar(corpo)).status,200); assert.equal(a.estado().excluiu,true);
  console.log("OK servidor: exclusão exige sessão, OTP da mesma conta e conferência dos vínculos");
})().catch(e=>{console.error(e);process.exitCode=1;});
