/** Aguarda também o fim da rolagem do RN Web antes do toque automatizado. */
async function clicarAposRolagem(locator) {
  // Uma troca de mês desmonta e recria o calendário durante o carregamento.
  // Reencontre o alvo somente na preparação; nunca repita um clique enviado.
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    try {
      await locator.scrollIntoViewIfNeeded();
      await locator.evaluate(elemento => new Promise((resolve, reject) => {
        const ancestrais = [];
        for (let atual = elemento.parentElement; atual; atual = atual.parentElement) ancestrais.push(atual);
        const inicio = performance.now();
        let posicao = "", paradoDesde = inicio;
        function conferir() {
          const agora = performance.now();
          if (agora - inicio > 5000) { reject(new Error("A rolagem não estabilizou antes do clique.")); return; }
          const proxima = ancestrais.map(el => `${el.scrollTop},${el.scrollLeft}`).join(";");
          if (proxima !== posicao) { posicao = proxima; paradoDesde = agora; }
          // ScrollViewBase encerra a rolagem 100 ms após o último evento.
          if (agora - paradoDesde >= 200) resolve();
          else requestAnimationFrame(conferir);
        }
        requestAnimationFrame(conferir);
      }));
      break;
    } catch (erro) {
      if (tentativa === 2 || !/not attached|detached/i.test(erro.message)) throw erro;
    }
  }
  await locator.click();
}
module.exports = { clicarAposRolagem };
