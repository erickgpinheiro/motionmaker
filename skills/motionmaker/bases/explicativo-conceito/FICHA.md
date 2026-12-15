# Base 4: explicativo de conceito

Para quando a pessoa quer explicar um termo do ofício dela que o cliente ouve e não entende. Vertical, 19 s, sem
narração (o texto na tela faz o papel da fala), trilha a 112 bpm. Veja `previa.mp4` antes de começar.

**Não copie o tema, copie a lógica.** O exemplo é uma oficina inventada explicando convergência. Isso é só
ilustração: troque inteiro pelo negócio da pessoa. O que se aproveita é a edição.

## A. A lógica da edição (vale para qualquer negócio; não mexer)

- **As cinco batidas, nesta ordem:** o nome (a dor que o cliente sente, já escrita no quadro 0, e o termo batendo
  na 5ª batida), o que é (o objeto muda de estado a cada batida e o rótulo troca junto), por que estraga (a
  consequência em ação, um número que conta, a parte estragada crescendo, o título trocando no meio), como se acerta
  (o instrumento do ofício, grande, em três cliques até o certo, com o anel no acerto) e a chamada (o objeto volta
  bom, a marca é carimbada no lugar do negócio, a chamada diz o que fazer agora).
- **A grade:** tudo cai numa batida de 0,536 s (tabela `T`). Um acontecimento grande por batida; nunca mais de 1 s
  sem nada novo. Pulso, anel e círculo não contam como acontecimento para o medidor: junte cada um a algo que muda
  boa parte da tela (objeto que entra, gira ou troca, título que troca).
- **O título de cada cena já chega com a troca.** Cena nenhuma começa só com o fundo.
- **Cada cena com outro enquadramento** (de frente, visto de cima, de perto, o instrumento, o lugar). Duas cenas
  seguidas nunca repetem a planta.
- **Câmera em duas camadas:** o palco de cada cena (`#cN-in`) leva a câmera forte: aproxima até 1,4 na parte que
  importa (a borda gasta), gira e abre entre os estados, volta no fim da cena. Por baixo, `#cN-dv` desliza o tempo
  todo, em direção diferente a cada cena, para a imagem nunca parar entre as batidas. O texto (`#cN-tx`) fica fora
  dessa câmera e só desliza; o empurrão soma 1,03 no todo. Texto que mora no palco (o "só aqui", a placa) não ganha
  escala na deriva, só deslocamento.
- **Texto:** título com uma ou duas palavras por linha, quebra escrita à mão; cada `.linha` com `data-cabe` cresce até
  encher a coluna (x 180 a 850, a partir de y 410), com o teto em px no atributo (110 a 150). A palavra que muda
  (o estado, o termo, o número) é a maior da tela. Abaixo de y 840, texto só até x 780 (por isso o `data-largura`
  menor no contador de km). Destaque numa cor só.
- **Três quadros diferentes por cena:** começo, meio e fim de cada cena têm de parecer fotos diferentes (a câmera
  em outro lugar, o objeto em outro estado, o título trocado). Confira na `prancha.jpg`.
- **Som:** um som por acontecimento na tabela `SONS`, sintetizado pela skill. Trocas: sopro ou chicote; estados do
  objeto: clique; o termo: batida; a marca: carimbo.
- **O fecho** nasce do negócio (a placa da oficina, no exemplo), nunca nome numa pílula com "link abaixo".

## B. O tema do exemplo (só ilustração; troque tudo)

| No exemplo | No negócio da pessoa |
|---|---|
| "Pneu gasto num lado só?" e "convergência" | a dor que o cliente dela sente e o nome do termo |
| o pneu de frente, o carro visto de cima, as rodas que viram | o objeto do ofício dela e o estado que muda (a xícara, a planta da casa, o dente) |
| "a cada 10.000 km" e a borda que gasta | o número e o estrago que o termo explica |
| o medidor de graus | o instrumento que mede ou ajusta no ofício (a régua, a escala de cor, a balança) |
| a placa "Oficina Rumo Certo" e "Alinhamento na hora" | o lugar e a marca dela, e a chamada concreta dela |
| parede de chapa, piso com faixa, laranja | o palco e as cores dela (`node scripts/marca.mjs`) |

O `index.html` marca cada bloco com `[LÓGICA]` ou `[CONTEÚDO]`. Troque o que é conteúdo; nos tempos, só o que
acontece em cada um.

## Como usar

1. Copie esta pasta para a pasta de vídeos da pessoa e rode `node <skill>/scripts/novo.mjs --atualizar <pasta>`
   (põe a biblioteca em `assets/estudio/`).
2. Troque o conteúdo, depois `node <skill>/scripts/sons.mjs colocar <pasta>` (os sons) e
   `node <skill>/scripts/render.mjs <pasta>`.
3. Confira pela régua (`referencias/regua.md`) antes de entregar.
