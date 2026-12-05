const assert = require("node:assert/strict");
const { carregar } = require("./suporte.cjs");
function ambiente() {
  let conta = "u1", uploads = 0, atualizacoes = 0;
  const bytes = new Uint8Array([255,216,255,0]).buffer;
  let aoPreparar = () => {};
  const { enviarFotoPerfil } = carregar("servicos/fotoPerfil.ts", {
    "./fotoExercicio": { prepararFotoExercicio: async () => {
      aoPreparar(); return { arquivoImagem: bytes, contentType: "image/jpeg", extensao: "jpg" };
    } },
    "../supabase": { supabase: {
      auth: { getSession: async () => ({ data: { session: { user: { id: conta } } }, error: null }),
        updateUser: async ({ data }) => { atualizacoes++; assert.match(data.foto_url,/avatar.jpg/); return { error: null }; } },
      storage: { from: bucket => { assert.equal(bucket,"avatars"); return {
        upload: async (path, data, options) => {
          uploads++; assert.equal(path,"u1/avatar.jpg"); assert.equal(data,bytes); assert.equal(options.contentType,"image/jpeg"); return { error: null };
        }, getPublicUrl: () => ({ data: { publicUrl: "https://fixture.invalid/avatar.jpg" } }),
      }; } },
    } },
  });
  return { enviarFotoPerfil, trocarConta: () => { conta = "u2"; }, aoPreparar: fn => { aoPreparar = fn; }, contagens: () => ({ uploads, atualizacoes }) };
}
(async () => {
  let a = ambiente();
  assert.match(await a.enviarFotoPerfil("u1",{ uri:"content://foto" },async dados => dados),/avatar.jpg\?v=/);
  assert.deepEqual(a.contagens(),{ uploads: 1, atualizacoes: 1 });
  a = ambiente(); a.aoPreparar(a.trocarConta);
  await assert.rejects(() => a.enviarFotoPerfil("u1",{},async d=>d),/conta ativa mudou/);
  assert.deepEqual(a.contagens(),{ uploads: 0, atualizacoes: 0 });
  a = ambiente();
  await assert.rejects(() => a.enviarFotoPerfil("u1",{},async d=>{a.trocarConta(); return d;}),/conta ativa mudou/);
  assert.equal(a.contagens().atualizacoes,0);
  console.log("OK avatar: bytes e MIME preparados, troca de conta bloqueia upload e alteração de metadados");
})().catch(e=>{console.error(e);process.exitCode=1;});
