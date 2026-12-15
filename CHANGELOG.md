# Novidades do MotionMaker

## 0.3.1 (15/12/2026)

As bases melhores e a narração de graça.

- **Segunda volta nas bases** (`bases/`). Caso com números, explicativo de conceito, follow-up em conversa e oferta
  com fotos refeitas: a ação fica abaixo do texto, o terço de baixo não sobra vazio, a foto ocupa o quadro inteiro e
  cada prévia é a da versão nova.
- **Narração gratuita do computador** (`scripts/narrar.mjs`, `referencias/narracao.md`) entra em toda instalação, sem
  chave e sem mandar o texto para fora.
- **Três caminhos para o vídeo narrado**, pelo material que ela tem: o vídeo dela inteiro com motion e legenda por
  cima, ela recortada no cenário, ou só a voz com motion em tela cheia. Sem gravação, a voz gratuita entra no terceiro.
- **O `check` não trava por falso positivo**: o que não impede o vídeo vira aviso, e o render segue.

## 0.3.0 (15/12/2026)

O nível de um Reel de editor: movimento com peso, o vídeo que emenda no começo, a fala da pessoa mandando no tempo e a
entrega pronta para o celular.

- **Narração gratuita do computador** (`scripts/narrar.mjs`, `referencias/narracao.md`). Quem quer narração e não quer
  gravar ganha uma voz provisória de graça, sem chave e sem mandar texto para fora: o roteiro por batida vira a fala
  inteira, o início e o fim de cada batida e o tempo de cada palavra (o `transcript.json` que o `legenda.mjs` lê). Usa
  o melhor motor que a máquina tiver e cai para o seguinte: o `tts` do motor (Kokoro), Piper, `say` no Mac, a voz do
  Windows, espeak-ng no Linux; sem nenhum, explica como gravar no celular. A skill avisa antes que é voz de máquina e
  que a gravação dela fica melhor; a página "Como gravar a sua narração" diz como (celular a um palmo, lugar com
  tecido, frase curta, regravar só a batida ruim).
- **Cinco bases prontas** (`bases/`, `SKILL.md`). Sem vídeo de referência, o Claude lê as fichas, escolhe a base
  pela lógica do pedido (lançamento com pasta e laço, caso com números, follow-up em conversa, explicativo de conceito,
  oferta com fotos reais), diz qual escolheu e por quê, copia a estrutura e troca o tema inteiro. Cada base vem com
  `FICHA.md`, `index.html` e `previa.mp4`; base comprada colocada em `bases/` vale igual.
- **Movimento com peso e laço** (`biblioteca/estudio.js`, `biblioteca.md`). Entrada que antecipa, passa do ponto e
  volta (`S.chega`, `S.salta`, curvas `acab-passa` e `acab-peso`); objeto jogado em arco (`S.arco`); nada parado
  (`S.respira`); chicote entre itens da mesma cena (`S.chicote`); título digitado a 48 letras por segundo
  (`S.digita`); anel com brilhinhos (`S.anel`); ponto de luz atrás do objeto da vez (`S.foco`). O laço: `S.ciclo`
  (movimento contínuo em voltas inteiras do vídeo), `S.guarda`, `S.volta` e `S.trava` (o último quadro volta ao
  quadro 0). O objeto que guarda: `S.pasta` (desenha a pasta ou usa o desenho dela: caixa, sacola, envelope), com
  `S.leque` e `S.recolhe` para os cartões saírem e voltarem em arco.
- **Defeitos do teste narrado** (`scripts/hf.mjs`, `scripts/legenda.mjs`, `scripts/cortar.mjs`, `scripts/motor.mjs`,
  receita 2). A transcrição não falha mais calada: o `transcript.json` sai na pasta do projeto, o `hf.mjs` confere que
  saiu, instala o Parakeet se faltar e, se nada der, diz o motivo e o caminho; o `motor.mjs instalar` já baixa o
  Parakeet e o `conferir` mostra o transcritor. `legenda.mjs --ate` corta pela primeira palavra e encurta a última
  legenda até o corte. `cortar.mjs` tira um trecho da voz (e do vídeo) e acerta a transcrição junto. Receita 2 em três
  caminhos (vídeo dela inteiro como padrão, recortada, só a voz), regras de quadro cheio, rosto livre no quadro 0,
  legenda nunca junto da chamada e teto de duas voltas na autoconferência.
- **Narração presa à palavra** (`scripts/legenda.mjs`, `scripts/pessoa.mjs`). A gravação dela vira tempo por palavra
  (`hf.mjs transcribe`, modelo local) e legenda de 1 ou 2 palavras com cor nas palavras fortes, número falado em
  algarismo, chamada sem legenda; `S.fala` e `S.t("palavra")` no lugar dos segundos escritos à mão; `S.legenda`. A
  pessoa sai do fundo no computador dela (`pessoa.mjs recortar`, sem chave), o rosto é medido (`pessoa.mjs medir`) e
  `S.pessoa` troca entre ela de perto e o meio a meio (`P.trechos`, `S.meioAMeio`, `S.telaCheia`), com o texto sempre
  fora do rosto (`P.faixa`).
- **Som e fechos** (`scripts/sons.mjs`, `tecnicas.md` 21 a 25). Doze sons novos com o nome do gesto (`pasta-abre`,
  `pasta-fecha`, `papel`, `pulo`, `conquista`, `carimbo`, `check`, `mensagem`, `tecla`, `janela`, `virada`, `sino`),
  variação automática (o mesmo som repetido nunca sai igual) e efeito no meio de palavra baixado sozinho quando há
  narração. Blocos novos: `S.contador` (número preso aos itens), `S.risca` (pílula riscada), `S.parede` (parede de
  exemplos), `S.comenta` (a caixa de comentário com a palavra e o direct chegando) e `S.contagem` (3, 2, 1 do laço).
- **Receitas do vídeo inteiro** (`referencias/receitas.md`): o Reel de lançamento (o objeto que guarda, a lista, a
  prova, "comenta PALAVRA" e o laço) e o narrado com a pessoa (o que pedir antes de gravar, a tabela de enquadramentos,
  o rosto livre, a margem do Reels).
- **Entrega para o celular** (`scripts/render.mjs`, `scripts/lib/entrega.mjs`). Três arquivos: `<nome>.mp4`,
  `<nome>-leve.mp4` (abaixo de 15 MB, para WhatsApp e Instagram) e `<nome>-capa.jpg`. Opções novas: `--gente` (leve
  pensando em gente filmada), `--sem-leve`, `--reaproveitar` (refaz volume, leve e conferência sem renderizar de novo)
  e `--laco`.
- **Conferências novas** (`scripts/lib/conferencia.mjs`, também no `conferir.mjs`): quadro 0 só com fundo; laço que
  não emenda (último quadro contra o quadro 0, quando o projeto usa `S.trava`, `S.volta` ou `S.ciclo`, ou com
  `--laco`); cena que começa vazia depois de um corte; clarão; tela final de menos de 1,5 s depois da última palavra;
  pico verdadeiro acima de -1 dBTP (antes -0,5).
- **Direção:** o nome do negócio vem da pessoa, nunca da pasta onde ela abriu o assistente; título que mora no palco
  e chamada final grande; cena reprovada é refeita sozinha, conferida na prancha, com um render só no fim.
- O repertório de técnicas passou de 22 para 27.
- **Vídeo de referência** (`scripts/referencia.mjs`, `referencias/referencia.md`). Uma pergunta opcional no começo:
  "tem um vídeo de referência?" e "o que você mais gostou nele?" (se ela não souber, o assistente aponta 2 ou 3 coisas
  marcantes e pergunta qual). O script só mede: tira as pranchas (abertura, folha de 16 quadros, o meio de cada plano,
  com o tempo escrito), mede cortes, mudanças dentro do plano, trechos parados e as cores. Aceita qualquer formato e
  tamanho, com ou sem som; link de Instagram, TikTok ou YouTube baixa se houver o `yt-dlp`, e o que não dá sai com o
  caminho manual, nunca com erro. A ficha de estilo o assistente escreve, priorizando o que ela gostou, e a ficha vira
  blocos da skill (tabela em `referencia.md`), sem copiar arte, música ou personagem de quem fez.
- **O pedido** (`referencias/pedido.md`). Pedido de uma linha já faz um vídeo bom: sem interrogatório, a skill decide
  o que falta e diz o que assumiu. A página mostra o que mais muda o resultado, com dois pares de pedido simples e
  completo. Na entrega, no máximo três melhorias ligadas àquele vídeo, nunca uma lista genérica.
- **Ritmo e densidade** (depois da prova de comprador). Receita 1 reescrita: um acontecimento grande a cada 0,6 a 1 s,
  o gancho escrito no quadro 0 (o laço volta a ele), 16 a 24 s sem narração, cartão grande um por vez com `S.desfile`
  (sai do objeto, mostra o detalhe e encolhe para a pilha), a pasta e a pergunta em cena na chamada, o guia voando da
  pasta para o direct, `S.ciclo` de 4 a 6 s e `S.deriva` em toda cena. A carta da `S.contagem` ganhou papel, filete na
  cor de destaque e sombra; `S.recolhe` aceita parte da pilha.
- **Medidor de ritmo mais justo** (`scripts/lib/conferencia.mjs`): compara em cor (cor contra cor de mesmo brilho
  agora conta), tira o limiar do trecho mais calmo do vídeo, intervalo máximo sem acontecimento de 1 s, e duas medidas
  novas: topo vazio e quadro 0 sem gancho. Termina com "Abaixo da régua" e o que corrigir; avisa e aponta onde, não
  trava a entrega.

## 0.2.0 (14/12/2026)

O vídeo agora nasce de uma direção, não de um modelo de tela.

- **Direção antes do roteiro.** Seis decisões de diretor no topo do `ROTEIRO.md`: o objeto do negócio, o palco onde o
  vídeo inteiro acontece, uma ideia visual que passa no teste da troca, a técnica principal, a cor e a letra do
  negócio, e o fecho do conceito (`referencias/direcao.md`).
- **Repertório de 22 técnicas** com quando usar, os blocos e as medidas (`referencias/tecnicas.md`), no lugar dos seis
  estilos.
- **Composição de tela cheia:** peça principal com pelo menos 650 px de largura, no máximo 40% de área lisa, título de
  cartaz, texto que mora no palco e muda de lugar a cada cena, enquadramentos variados. A área segura vale só para o
  texto: o desenho passa da borda.
- **Ritmo na grade da batida:** um acontecimento a cada 0,5 a 1 s, `sons.mjs grade` para pôr as trocas nas batidas,
  regras de variedade de entrada e de troca.
- **Trilha sintetizada** (`{ som: "trilha", bpm, clima, quebras }`): bumbo, palma, chimbal, baixo e acorde, nos climas
  pulso, quente e tenso, com a quebra antes da revelação. Sem licença e sem crédito.
- **Autoconferência obrigatória:** lista de reprovação com nove sinais de modelo pronto, `conferencia/AUTOCONFERENCIA.md`
  com os 16 quadros da folha, e a entrega só com tudo em "passa".
- **Medidas novas no `render.mjs`:** parado até 2% (antes 15%), nenhum trecho parado de 0,5 s, o maior intervalo sem
  acontecimento, a área lisa de cada quadro, as letras pequenas do `index.html`, o fecho de modelo, e a folha do ritmo
  (4 quadros por segundo).
- **Acabamento de entrega:** rastro de movimento do motor (`data-motion-blur="on"`), `render.mjs --acabamento` (grão,
  vinheta e aberração de lente) e `scripts/pos.mjs` (camada de pós, rampa de velocidade com quadros inventados pelo
  movimento, quadros com grade para colar texto em quem se mexe).
- **Molde novo:** o projeto de partida mostra um palco em tela cheia com o objeto grande, o texto atrás do objeto e o
  fecho que nasce da ideia, no lugar do cartão no fundo escuro.

## 0.1.0 (12/12/2026)

Primeira versão: roteiro, marca, cenas para aprovar, montagem com som e conferência, no Claude Code e no Codex.
