# Treino adaptável — versão web 1.2.0

## Usar em outra academia

1. Abra um plano em **Meus treinos** e inicie a sessão normalmente. O cronômetro continua enquanto você adapta o treino.
2. Use **Adicionar exercício** para registrar o aparelho disponível, séries, repetições e carga inicial.
3. No cartão, use **Editar exercício**, **Retirar da sessão**, **Adicionar série** ou **Retirar esta série**. Cargas/repetições das séries abertas continuam editáveis.
4. Para corrigir valores de uma série concluída, desmarque-a, edite e marque novamente. Ao retirar uma série/exercício já realizado, o app pede confirmação e retira esses registros somente da sessão atual.
5. Ao terminar, toque **Finalizar e salvar treino**. A tela de revisão mostra tempo, intensidade, esforço opcional, séries, repetições, volume e calorias ativas estimadas.

Ao concluir a última série de um exercício, seu cartão se recolhe e a tela desce
até o próximo exercício com séries abertas. A rolagem considera a posição depois
do recolhimento. No último exercício, a tela apresenta a área de finalizar e
revisar; a conclusão do treino continua dependendo da sua confirmação. É possível
reabrir um cartão para conferir ou desmarcar séries.

### Escolha ao concluir

- **Criar novo treino**: informe outro nome. Cria um plano com os exercícios visíveis e as referências de carga/repetições desta sessão. A conclusão fica vinculada ao novo plano; o original permanece preservado.
- **Adicionar novos exercícios ao original**: acrescenta os exercícios criados na sessão. As séries, repetições e cargas realizadas dos exercícios cadastrados passam a ser o padrão do próximo treino. Retirar um exercício da sessão não o exclui do plano.
- **Usar só nesta sessão**: mantém as adaptações de exercícios apenas no histórico. As séries, repetições e cargas realizadas dos exercícios já cadastrados passam a ser o padrão do próximo treino. É a opção inicialmente selecionada.

Essa atualização automática depende da migração [202610290001_ultimas_cargas_treino.sql](../../supabase/migrations/202610290001_ultimas_cargas_treino.sql). Veja [GUIA-CARGAS-ULTIMA-SESSAO.md](GUIA-CARGAS-ULTIMA-SESSAO.md) para aplicar e conhecer a proteção contra reenvios antigos.

Exercícios avulsos ficam guardados com seu nome e valores no histórico. Para trocar o nome/aparelho depois de registrar séries, adicione outro exercício: isso preserva a identificação do que já foi realizado.

## Registrar musculação pela Frequência

Selecione a data e o plano. Confira as cargas sugeridas e marque as séries que realmente fez. É possível usar **Marcar todas as séries do plano como realizadas**, ou selecionar individualmente. Para editar valores já marcados, desmarque a série antes.

O registro pela Frequência também recolhe cada exercício quando suas séries estão
concluídas e avança para o próximo. Ao marcar todas, os cartões concluídos se
recolhem e a tela vai ao resumo para informar duração e intensidade. Desmarcar ou
adicionar uma série reabre o exercício. Nada é registrado no histórico até tocar
em **Confirmar treino realizado**.

Use também **Adicionar série** ou **Retirar esta série** se a quantidade realizada foi diferente do plano. Esses ajustes pertencem ao registro do calendário, preservando o plano salvo.

Informe **duração em minutos**, **intensidade** e, se desejar, como se sentiu. A estimativa aparece antes da confirmação e fica salva com a sessão; a Frequência também exibe tempo, intensidade e calorias dos registros novos.

Esse registro usa meio-dia como referência do calendário e a duração informada; não inventa uma leitura de cronômetro. Não altera as referências do plano. O app conserva a regra existente de um treino de musculação por dia e confere duplicidade antes do envio.

## Calorias e perfil

O mesmo motor de estimativa é usado no treino ativo e no registro da Frequência. Ele utiliza peso, altura, idade, sexo, duração e intensidade. A cópia desses dados fica na sessão; alterar o perfil depois não recalcula o histórico.

Exercícios, séries, repetições e cargas descrevem o treino e seu volume. A carga de uma máquina, por si só, não informa o gasto energético nem equivale à de outro aparelho. A estimativa usa intensidade/MET e tempo, com desconto aproximado do gasto de repouso. Não é uma medição nem um cálculo de calorias por quilo levantado.

O motor anterior de MET foi preservado: leve 2,5, moderada 3,5 e intensa 6. O [Compêndio de Atividades Físicas](https://pacompendium.com/conditioning-exercise/) apresenta 3,5 para musculação com vários exercícios e 6 para esforço vigoroso; a categoria leve é uma aproximação conservadora do aplicativo. A intensidade declarada e os descansos afetam a interpretação da estimativa.

Se o perfil estiver incompleto, ainda é possível salvar o treino. As calorias ficam sem estimativa, em vez de inventar um valor.

## Sem internet e reenvio

As adaptações, a conclusão e a escolha de criar/adicionar um modelo ficam no rascunho do aparelho. A sincronização usa IDs estáveis e confere o que já chegou ao servidor, inclusive se uma resposta se perder. O rascunho permanece enquanto faltarem séries, métricas ou o modelo escolhido.

Mantenha o app aberto quando recuperar a conexão. Não desinstale nem limpe os dados enquanto houver pendências. O novo modelo pode aparecer parcialmente enquanto os itens ainda estão sendo enviados; aguarde a pendência desaparecer antes de editá-lo em outra tela/aparelho. Conflitos preservam o registro local para revisão.

O registro manual também é guardado antes do envio. Se já existir outro treino ou rascunho pendente, conclua/sincronize-o primeiro. Se outro aparelho registrar um treino na mesma data, o app informa o conflito e preserva o rascunho.

## Gráficos por exercício

Em **Evolução dos treinos**, os cartões do exercício têm 24px de separação.
O gráfico **Por sessão** usa a data no eixo X e a maior carga da sessão no Y.
Em **Repetições × peso**, cada ponto representa uma série real: repetições
no eixo X e peso em kg no Y. Toque em uma data para destacar a sessão e
consultar cada série no formato `40 kg × 10 reps`.

O gráfico mostra até 12 sessões por página. Use **Anteriores** e **Recentes**
para percorrer o histórico, sem descartar registros antigos. Os exercícios
continuam separados pelo cadastro, mesmo quando têm o mesmo nome. As sessões
em andamento não entram na comparação e nenhum registro é alterado.

O cenário `SMOKE_EVOLUCAO_ONLY=1` verifica os gráficos, a paginação, a busca e
as larguras de 320, 390 e 430px em Chromium e WebKit. Ele também foi incluído
na bateria de `npm run check:ci`.

## Publicação e testes

Esta atualização é do site: chega após publicar a versão web e recarregar/reabrir no APK existente e no Safari. **Não precisa gerar outro APK.** A atualização automática das cargas exige aplicar a migração SQL indicada acima no projeto Supabase.

```sh
npm run check
npm run build:web
npm run test:ui
```

Para conferir somente o recolhimento e o avanço automático nos dois fluxos,
execute `npm run test:ui` com `SMOKE_AVANCO_ONLY=1`. O mesmo cenário roda no
WebKit com `SMOKE_BROWSER=webkit` e verifica também reabertura, desmarcação,
séries adicionadas e a ausência de salvamento automático.

Os testes cobrem exercícios avulsos e remoções, numeração de séries sem reutilizar itens pendentes, criação/reenvio de modelo sem duplicar, preservação do plano original, registro manual com duração/métricas e respostas perdidas. O roteiro de interface usa dados fictícios e testa edição, adaptação offline, recuperação, criação de plano, Frequência com calorias e os fluxos anteriores. Não foram realizadas gravações com uma conta real durante a implementação.
