# Testes antes do push

## Fluxo com dois cliques no Windows

Abra `publicar.bat` na raiz do projeto. Ele usa a pasta do próprio arquivo,
confere Node/npm, Git e dependências e inicia o mesmo fluxo do F5:
`git add`, mensagem do commit,
confirmação do push e bateria completa de testes antes do envio.

Digite `editar` na confirmação para corrigir a mensagem antes de enviar, ou
`n` para cancelar o push. Uma falha nos testes bloqueia o envio e preserva o
commit local. A janela permanece aberta ao terminar para consultar o resultado.
A instalação inicial de dependências e navegadores abaixo é feita uma vez.

## Fluxo com F5 no VS Code

Abra esta pasta no VS Code e aperte F5. A configuração **Commit e push com testes**
abre o terminal integrado, mostra os arquivos e pede uma mensagem como
`fix: corrigir sincronização`. Todos os arquivos alterados e novos não ignorados
entram no commit. O próprio fluxo executa os testes antes do envio.

Na confirmação, digite `s` para enviar, `n` ou Enter para manter apenas o commit
local, ou `editar` para corrigir sua mensagem antes de enviar. Só o commit criado
nessa execução pode ter a mensagem corrigida automaticamente. Mensagens vazias,
tipos inválidos, títulos com mais de 100 caracteres e múltiplas linhas são
recusados; erros de sentido ou ortografia precisam da sua revisão nessa tela.

Sem alterações, o fluxo oferece enviar os commits já existentes, sem criar um
commit vazio. Conflitos, operações Git em andamento, HEAD destacado ou identidade
ausente interrompem o fluxo com orientação. Falhas de teste, rede, autenticação
ou rejeição remota preservam o commit local. Nenhum push forçado, reset ou pull
automático é feito. Após corrigir o problema, aperte F5 novamente.

O mesmo fluxo está disponível com `npm run publicar`. Se o VS Code já estiver em
outra sessão de depuração, encerre-a e selecione **Commit e push com testes** em
Executar e Depurar. A instalação inicial abaixo continua necessária por clone.

## Instalação inicial

Execute uma vez por clone, na raiz do projeto:

```sh
npm ci --ignore-scripts
npm run test:browsers
```

Use a versão de Node indicada em `.nvmrc`. No Linux, instale também as dependências
dos navegadores com `npx playwright install --with-deps chromium webkit`.

O `.bat`, F5 e `npm run publicar` executam `npm run check:ci` antes do push.
Uma falha interrompe a bateria e bloqueia o envio. Os testes completos podem
levar alguns minutos. Um `git push` manual usa o comportamento padrão do Git,
sem executar os testes locais automaticamente.

Os testes rodam localmente, sem repetição no GitHub Actions. A lista fica em
`scripts/verificar-ci.cjs`: TypeScript, lint, testes unitários e SQL, build web,
interface geral, fotos, nutrição, painel/CSV, rolagem, comunidade, avanço dos
exercícios, gráficos de evolução e offline, com cenários Chromium/WebKit.

Para executar manualmente ou consultar as etapas:

```sh
npm run check:ci
npm run check:ci -- --listar
```

O runner fixa o backend fictício e limpa opções `SMOKE_*` herdadas para impedir
que uma execução parcial seja confundida com a bateria completa. Não publica o
site nem aplica migrações remotas. O `dist/` gerado usa configuração de teste.

Os testes verificam os arquivos do checkout local. Faça o commit das alterações
antes do push e mantenha a árvore limpa para testar a mesma revisão enviada.
O GitHub Actions apenas publica na Vercel após um push na `main`, ou por
execução manual com a opção de publicação marcada. Não executa os testes.

## Verificações mobile e das funções

O lint agora exige zero avisos e inclui `app.config.ts`. As exceções locais de
`PanResponder.create` documentam callbacks que só leem refs durante o gesto.
As refs de treino e navegação são atualizadas após o commit da interface.

O fluxo de avatar usa o mesmo preparo de bytes, MIME e limites das fotos de
exercícios. Testes cobrem troca de conta durante o preparo e antes da alteração
dos metadados. Os cenários de interface conferem campos com pelo menos 16px,
foco sem alteração de escala e ausência de overflow em 320, 390 e 430px.
O viewport e o controle de gestos evitam zoom acidental na versão web.

A verificação Deno é local e separada da bateria do F5.
Com Deno 2 instalado, execute `npm run check:edge`. O mapa de dependências e o
lock ficam junto da função, para manter o mesmo ambiente no deploy Supabase.
Os testes de autorização da função também rodam em `npm test`.

### Android e iOS na nuvem — configuração preparada

Os workflows `.eas/workflows/e2e-test-android.yml` e `e2e-test-ios.yml` são
manuais, sem gatilho automático. Usam builds de teste sem credenciais de lojas,
backend fictício e Maestro. Os dois fluxos cobrem abertura, teclado, reinício,
cadastro e recuperação de senha sem enviar credenciais ou criar contas.

A vinculação foi deixada pendente por escolha do responsável pelo projeto.
Após definir o projeto Expo e os identificadores:

1. Entre no EAS com `npx eas-cli@latest login` e vincule o projeto. Com configuração
   dinâmica, preserve o `extra.eas.projectId` no `app.json` ou `app.config.ts`.
2. Defina `NATIVE_TEST_APP_ID` como variável de texto no ambiente `preview` do
   EAS. Use o identificador Android/iOS aprovado para os builds de teste. O mesmo
   valor é aplicado pelo `app.config.ts` somente no perfil `e2e-test` e enviado
   ao Maestro como `APP_ID`.
3. Execute `npx eas-cli@latest workflow:run .eas/workflows/e2e-test-android.yml`
   e o comando equivalente para `e2e-test-ios.yml`.
4. Consulte resultados e capturas no EAS. Após disponibilizar um backend de
   homologação, amplie os fluxos autenticados para galeria, câmera, botão Voltar,
   suspensão e retomada do treino. Esses comportamentos não são comprovados
   pelos fluxos de abertura e formulários.

### Medição da nutrição

Execute `npm run benchmark:nutricao` para medir parse e serialização de 30, 365 e
1.095 dias fictícios. O armazenamento é simulado em memória: os tempos medem CPU
neste computador, não o disco ou a memória de um celular.

O repositório evita gravações de conteúdo idêntico. O snapshot usado na comparação
existe somente durante a operação serializada e é descartado ao terminar,
inclusive em falhas. Leituras continuam consultando o disco para observar outras
abas. Filas, recibos, conflitos e o formato já instalado permanecem compatíveis.
O benchmark não deve ser interpretado como limite de latência em aparelhos reais;
históricos longos ainda precisam de perfilamento mobile antes de uma migração
para armazenamento particionado.

## Validação da automação

Em 05/12/2026, após as melhorias mobile, `npm run check:ci` passou nas 17 etapas:
TypeScript, lint sem erros nem avisos, 37 arquivos de testes, SQL, build web,
interface Chromium/WebKit e abertura/atualização offline. Os cenários de
responsividade incluíram fonte dos campos, foco sem zoom e larguras de 320,
390 e 430px. O Deno também aprovou os tipos e o lint da função de exclusão.
Os workflows nativos foram preparados, mas não executados no EAS.
A exportação local de bundles Hermes para Android e iOS também passou; ela
verifica o empacotamento, sem substituir testes em emuladores ou aparelhos.

Os testes do fluxo de commit/push cobrem validação da mensagem, edição antes do
envio, cancelamento, commits locais pendentes e preservação após falhas.
Falhas dos testes ou do processo que os inicia impedem a chamada de `git push`.

Na execução local de `npm run check:ci` em 23/11/2026, todas as 17 etapas
passaram: TypeScript, lint (sem erros, com 58 avisos existentes), os 35 arquivos
de testes, SQL, build e todos os cenários Chromium/WebKit, incluindo offline.
O log está em `.test-results/check-ci-webkit-corrigido.log`.

A falha anterior em `rpc/tf_resumo_semanal` ocorria ao recarregar a página:
o WebKit rejeitava uma requisição durante o descarregamento do documento com
`TypeError`, sem abortar o sinal nem emitir `requestfailed`. A instrumentação
agora registra `beforeunload`/`pagehide` e só aceita esse caso quando a falha
corresponde à mesma URL e acontece a menos de um segundo do aviso nativo.
Não há exceção específica para essa RPC. O teste do diagnóstico confirma que
falhas online e eventos de outra URL ou fora desse intervalo continuam
bloqueando a bateria.
