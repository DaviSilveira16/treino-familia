const assert = require("node:assert/strict");
const path = require("node:path");

async function executar({ page, output }) {
  await page.getByText("Evolução dos treinos", { exact: true }).click();
  const grafico = page.getByTestId("grafico-evolucao-exercicio");
  await grafico.getByText("35 kg × 8 reps", { exact: true }).waitFor();
  await grafico.getByText("30 kg × 12 reps", { exact: true }).waitFor();
  assert.equal(await grafico.getByRole("img").count(), 1);
  assert.match(await grafico.getByRole("img").getAttribute("aria-label"), /12 sessões/);
  assert.equal(await grafico.getByText(/999 kg/).count(), 0, "Sessão em andamento não aparece no gráfico");
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await grafico.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const bloco = document.querySelector('[data-testid="blocos-evolucao"]');
      return bloco && bloco.children[1].getBoundingClientRect().top - bloco.children[0].getBoundingClientRect().bottom >= 23;
    });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    await page.screenshot({ path: path.join(output, `evolucao-sessoes-${width}.png`) });
  }
  await grafico.getByRole("button", { name: "Repetições × peso", exact: true }).click();
  await grafico.getByText("X · Repetições", { exact: true }).waitFor();
  assert.match(await grafico.getByRole("img").getAttribute("aria-label"), /24 séries registradas/);
  await grafico.scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(output, "evolucao-repeticoes-peso.png") });
  await grafico.getByRole("button", { name: "Ver sessões anteriores", exact: true }).click();
  await grafico.getByText("23 kg × 8 reps", { exact: true }).waitFor();
  await grafico.getByRole("button", { name: /Ver sessão de 01\/11\/2026/ }).click();
  await grafico.getByText("21 kg × 8 reps", { exact: true }).waitFor();
  await grafico.getByRole("button", { name: "Ver sessões recentes", exact: true }).click();
  await grafico.getByText("35 kg × 8 reps", { exact: true }).waitFor();
  const pesquisa = page.getByRole("textbox", { name: "Pesquisar exercício", exact: true });
  await pesquisa.fill("Remada");
  await grafico.getByText("5 kg × 10 reps", { exact: true }).waitFor();
  assert.equal(await grafico.getByText("35 kg × 8 reps", { exact: true }).count(), 0);
  await pesquisa.fill("nenhum-exercicio");
  await page.getByText("Nenhum exercício encontrado para essa pesquisa.", { exact: true }).waitFor();
  await pesquisa.fill("");
  await grafico.getByText("35 kg × 8 reps", { exact: true }).waitFor();
  console.log("OK evolução: espaçamento, eixos X/Y, séries reais, seleção por exercício, paginação e larguras 320/390/430");
}
module.exports = { executar };
