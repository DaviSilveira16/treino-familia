const assert = require("node:assert/strict");
const path = require("node:path");
function luminancia(rgb) {
  const c = rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
  return c[0]*.2126+c[1]*.7152+c[2]*.0722;
}
async function executar({ page, output }) {
  await page.screenshot({ path: path.join(output,"essencial-dashboard.png") });
  const temas = ["Verde","Azul escuro","Rosa","Roxo","Vermelho","Laranja","Ciano","Amarelo"];
  for (const [indice, nome] of temas.entries()) {
    await page.getByRole("button",{name:"Abrir perfil",exact:true}).click();
    const opcao=page.getByRole("button",{name:`Selecionar tema ${nome}`,exact:true});
    await opcao.click();
    const salvar=page.getByText("Salvar tema",{exact:true});
    await salvar.click();
    await page.getByText("Sua cor de tema foi salva.",{exact:true}).waitFor();
    const cores=await salvar.evaluate(e=>({texto:getComputedStyle(e).color,fundo:getComputedStyle(e.closest('[role="button"]')).backgroundColor}));
    const a=luminancia(cores.texto),b=luminancia(cores.fundo);
    assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,`Contraste do botão em ${nome}`);
    await page.setViewportSize({width:[320,390,430][indice%3],height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    await salvar.scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(output,`essencial-cor-${indice}.png`)});
    await page.getByRole("button",{name:"Ir para treinos",exact:true}).click();
    await page.getByText("Meus treinos",{exact:true}).click();
    const novo=page.getByRole("button",{name:"Novo treino",exact:true});
    assert.equal(await novo.evaluate(e=>getComputedStyle(e).backgroundColor),cores.fundo,`Cor ${nome} aplicada fora do Perfil`);
    if(indice===1){
      const busca=page.getByRole("textbox",{name:"Pesquisar treinos",exact:true});
      await busca.fill("inexistente-para-teste");
      await page.getByText("Nenhum treino encontrado. Tente outro nome.",{exact:true}).waitFor();
      await busca.fill("");
      await novo.click();
      await page.getByRole("textbox",{name:"Nome do novo treino",exact:true}).waitFor();
      await page.screenshot({path:path.join(output,"essencial-listagem-cadastro.png")});
    }
    await page.getByRole("button",{name:"Ir para treinos",exact:true}).click();
    if(indice===7){
      const antes=await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--tf-accent-ink'));
      await page.reload();
      await page.getByText("Olá, Conta de!",{exact:true}).waitFor();
      await page.waitForFunction(valor=>getComputedStyle(document.documentElement).getPropertyValue('--tf-accent-ink')===valor,antes);
    }
  }
  console.log("OK identidade Essencial: oito cores, contraste, persistência ao reabrir, busca e cadastro; larguras 320/390/430");
}
module.exports={executar};
