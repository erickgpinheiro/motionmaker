# Base 2: caso com números

Para quando a pessoa quer contar um caso de antes e depois que se prova pela conta: quanto se perdia, a conta que
mostra o tamanho do problema, o que mudou e quanto sobrou. Vertical, 16,7 s, sem narração (o texto na tela faz o
papel da fala), trilha a 120 bpm. Veja `previa.mp4` antes de começar.

**Não copie o tema, copie a lógica.** O exemplo é uma padaria inventada que jogava pão fora no fim do dia. Isso é só
ilustração: troque inteiro pelo caso da pessoa. O que se aproveita é a edição.

## A. A lógica da edição (vale para qualquer caso; não mexer)

- **As cinco batidas, nesta ordem:**
  1. *O prejuízo:* o número do caso já no quadro 0 (é a capa), maior que tudo na tela, e o prejuízo acontecendo
     em ação embaixo, de novo e de novo, até um selo que dá nome a ele.
  2. *A conta:* um papel chega com o título; uma linha da conta por batida, o papel sobe um pouco a cada linha, o
     total conta e bate, a frase do total fecha a cena.
  3. *O que mudou:* o jeito antigo escrito numa pílula e riscado (`S.risca`); o novo chega item por item, um por
     batida, cada um grande; a frase do resultado fica no lugar da pílula riscada.
  4. *A comparação:* antes e depois em barras que começam do mesmo tamanho; o depois encolhe, o número velho é
     riscado e o novo bate; o dinheiro vem por último, o valor velho riscado e o novo grande.
  5. *O fecho:* o lugar do negócio cai na tela (toldo e placa, no exemplo; nunca o nome numa pílula), o ganho conta
     (`S.conta`), a chamada bate como carimbo e diz o que o cliente encontra lá.
- **A grade:** tudo cai numa batida de 0,5 s (tabela `T`). Um acontecimento grande por batida; nunca mais de 1 s
  sem nada novo. Anel e círculo não contam para o medidor: sempre juntos de algo que muda boa parte da tela.
- **Números que se conferem:** a conta da cena 2 tem de fechar com a da cena 4 e com o ganho do fecho
  (42 x 1,00 x 30 = 1.260; 6 x 1,00 x 30 = 180; 1.260 - 180 = 1.080). Quem vê faz a conta de cabeça.
- **Cada cena num palco diferente** (parede e balcão, papel sobre o balcão, o forno, o quadro de giz, a fachada) e
  sem topo liso: o terço de cima sempre tem textura, madeira ou o objeto da cena.
- **A tela inteira trabalha:** o número do caso enche a coluna (no exemplo, o 42 em 460 px ocupa uns 600 dos 680 px)
  e o objeto da cena desce até y 1490 (lixeira e balcão, o recibo comprido, as barras altas, o cesto). Nada de
  terço de baixo só com fundo. Abaixo de y 1500 entram só o chão e o fundo (ali ficam a legenda e os botões).
- **O número também desenhado:** quando a conta diz "42 pães", os 42 aparecem (os pãezinhos no pé do recibo) e
  apagam quando a conta diz "no lixo". A pessoa vê a quantidade, não só lê.
- **Objeto em movimento nunca passa por cima da letra:** a ação mora abaixo do texto e o arco do que é jogado
  (`S.arco`, `altura` pequena) não sobe além da linha de baixo do texto; o que entra no balcão entra pelo lado.
- **Profundidade:** `S.paralaxe` com o fundo, o balcão e a frente em invólucros próprios (o texto fica fora deles) e
  `S.sombra` sob o que pousa (a lixeira, a assadeira, o cesto, que sobe e a sombra encolhe). Selo e chamada batem
  com `S.carimbo` (já leva o tranco; o som de carimbo vai no instante que ele devolve).
- **Câmera:** a cena sempre anda (`S.deriva`) até 1,04, e o empurrão soma 1,03. Trocas: chicote, empurra (entre
  um palco claro e um escuro, para não dar clarão), zoom.
- **Texto:** coluna de x 170 a 850 a partir de y 390; título de 100 px com até 10 letras por linha; abaixo de
  y 840, texto só até x 780. A frase que fecha o vídeo fica 2 s na tela; frase de 4 palavras, 1,3 s.
- **Som:** um som por acontecimento na tabela `SONS`, sintetizado pela skill: papel em cada linha da conta, tique
  no número que conta e batida quando ele para, carimbo no selo e na chamada, grave quando a barra encolhe.

## B. O tema do exemplo (só ilustração; troque tudo)

| No exemplo | No caso da pessoa |
|---|---|
| "Jogávamos fora 42 pães por dia" | o prejuízo dela, com o número que dói |
| os pães indo para a lixeira | o prejuízo em ação, desenhado (a mesa vazia, a ligação perdida, a hora parada) |
| o recibo com 42 x R$ 1,00 x 30 | a conta dela, linha por linha |
| "Tudo às 5h" riscado e as três fornadas | o jeito antigo e o jeito novo, item por item |
| as barras 42 e 6, R$ 1.260 e R$ 180 | o antes e o depois dela |
| o toldo, a placa "Forno da Esquina", "Pão quente até as 19h" | o lugar e a marca dela, e o que o cliente encontra lá |
| tijolo, amarelo e creme | o palco e as cores dela (`node scripts/marca.mjs`) |

Números com cara de exemplo e redondos o bastante para a conta de cabeça. Nada de número de cliente sem a permissão
dele. O `index.html` marca cada bloco com `[LÓGICA]` ou `[CONTEÚDO]`. Troque o que é conteúdo; nos tempos, só o que
acontece em cada um.

## Como usar

1. Copie esta pasta para a pasta de vídeos da pessoa e rode `node <skill>/scripts/novo.mjs --atualizar <pasta>`
   (põe a biblioteca em `assets/estudio/`).
2. Troque o conteúdo, depois `node <skill>/scripts/sons.mjs colocar <pasta>` (os sons) e
   `node <skill>/scripts/render.mjs <pasta>`.
3. Confira pela régua (`referencias/regua.md`) antes de entregar.
