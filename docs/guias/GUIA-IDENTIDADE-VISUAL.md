# Identidade visual e personalização

A interface usa a direção Essencial: fundo escuro, superfícies discretas, tipografia com menos peso, mais espaço entre elementos e ícones consistentes na navegação. A identidade organiza as telas; a pessoa continua escolhendo a cor no Perfil.

## Cores preservadas

As oito opções continuam com os mesmos nomes e valores: Verde, Azul escuro, Rosa, Roxo, Vermelho, Laranja, Ciano e Amarelo. A preferência continua salva em `user_metadata.tema_cor`. O Perfil permite visualizar a escolha antes de salvar.

`servicos/tema.ts` concentra a paleta, a escala e os cálculos de contraste. O preenchimento mantém a cor escolhida; o texto sobre botões alterna entre preto e branco, e a tinta usada em fundos escuros pode ser clareada para facilitar a leitura. `componentes/ui/Tema.tsx` distribui essa preferência.

## Padrões das telas

- O painel organiza os acessos em linhas com ícones e mantém os indicadores existentes.
- A listagem de treinos permite pesquisar por nome. “Novo treino” abre o cadastro; a primeira criação aparece diretamente quando a lista está vazia. Cardios também têm uma ação explícita de cadastro.
- O Perfil tem atalhos para Conta, Acompanhamento e Dados e suporte.
- Os controles compartilhados em `componentes/ui/` oferecem campos com rótulos, ajuda e erro, botões com estado de carregamento e avisos dispensáveis. Confirmações de ações mantêm seus diálogos.
- Campos usam fonte de pelo menos 16 para evitar o zoom automático ao focar no Safari. As áreas seguras nativas respeitam os recortes e as barras do aparelho.

As rotas, os dados existentes e a persistência dos treinos permanecem nos serviços atuais. A mudança não requer migração do banco nem novas dependências.

## Verificação local

`npm run check:ci` executa a bateria local usada pelo F5. Os cenários visuais em `scripts/cenarios-visual.cjs` verificam as oito cores, contraste dos botões, persistência ao recarregar, busca e abertura do cadastro em Chromium e WebKit, com larguras de 320, 390 e 430 pixels. Os testes de `testes/tema.test.js` verificam a paleta e os cálculos de contraste.

Os testes continuam locais. A exportação dos bundles Android e iOS verifica a compilação, mas a validação de recortes, teclado e leitores de tela em aparelhos reais deve ser feita em uma development build vinculada ao Expo/EAS.
