# Base 1: lançamento com pasta e laço

Para quando a pessoa quer entregar um material de graça (guia, planilha, modelo, lista, aula) e colher comentário:
"comenta PALAVRA que eu te mando". Vertical, 21,6 s, sem narração (o texto na tela e o desenho dos cartões fazem o papel
da fala), trilha a 112 bpm, termina no quadro 0 (o vídeo roda em laço sem emenda). Veja `previa.mp4` antes de começar.

**Não copie o tema, copie a lógica.** O exemplo é uma loja inventada de horta em vaso ("Varanda Verde", comenta HORTA).
Isso é só ilustração: troque inteiro pelo negócio da pessoa. O que se aproveita é a edição.

## A. A lógica da edição (vale para qualquer negócio; não mexer)

- **As oito batidas, nesta ordem:** (1) o gancho escrito já no quadro 0, com a pasta fechada e o objeto do negócio em
  cena, e a segunda linha prometendo o material "no fim"; (2) um toque (cursor) abre a pasta e uma amostra de três
  cartões sai em leque, o carimbo GRÁTIS bate por cima com tranco de câmera, e a amostra volta; (3) o desfile: um
  cartão grande por vez sai da pasta para o meio, a faixa do detalhe entra na metade da vez e um pedaço do desenho
  mexe (gotas caem, o sol sobe, o certo pula, o aviso chega); quem já passou vira pilha em cima da pasta; (4) a virada:
  "você não vai precisar de" e duas pílulas riscadas (o que ela achava que precisava); (5) a prova: parede de
  resultados que entra do meio, três acendem, escurece e a frase bate; (6) o guarda: volta para o palco e todos os
  cartões voltam para a pasta, que fecha; (7) a chamada: pergunta no topo, comentário com a palavra, direct com o
  que ela recebe e a pasta jogando o material como anexo; (8) o laço: contagem 3, 2, 1 em carta e o fim igual ao
  quadro 0.
- **A grade:** um acontecimento grande a cada 0,6 a 1 s (tabela `T`). Cada vez do desfile tem três: a chegada do
  cartão, a faixa do detalhe e o pedaço do desenho que mexe. Medido nesta base: 70 acontecimentos, maior intervalo
  0,87 s, parado 0%.
- **O cartão é uma tela, não uma etiqueta.** 780 x 610 px no meio da tela: o desenho em cima (330 px de altura), o
  número e o nome em 88 px, a faixa do detalhe embaixo. Desenho de verdade: o produto em corte, a tela do celular, o
  calendário, a lista, a foto dela. Cartão só com texto reprova.
- **O meio da tela nunca fica vazio.** O objeto do negócio mora no palco ao lado da pasta (aqui, o vaso grande) e
  respira no vento (`S.ciclo`); com a gravação dela, a vaga `#vaga` toma o lugar dele (`COM_PESSOA = true`).
- **A pasta segue em cena** do quadro 0 à chamada; na chamada ela manda o material. O fecho é a contagem sobre o
  mesmo palco, nunca uma tela de logo.
- **Câmera:** a cena 1 vai e volta em ciclo (cinco voltas no vídeo, para o laço emendar); as outras andam com
  `S.deriva`. Trocas: chicote para a prova, zoom para voltar, empurra para a chamada (nunca a mesma três vezes).
- **Texto:** coluna de x 132 a 892, título em Anton de 104 a 112 px em duas linhas com quebra marcada, a partir de
  y 340. Palavra do comentário sem acento e em maiúsculas.
- **Som:** um som por acontecimento na tabela `SONS`, sintetizado pela skill: clique no toque, papel na saída de
  cada cartão, estalo no pouso, carimbo e grave no GRÁTIS, virada nos riscos, conquista nas que acendem, teclas no
  comentário, sino no anexo, virada na contagem.

## B. O tema do exemplo (só ilustração; troque tudo)

| No exemplo | No negócio da pessoa |
|---|---|
| "Sua horta morre no primeiro mês?" e "Te mando o guia no fim" | a dor do cliente dela e o que ela entrega |
| o vaso de manjericão ao lado da pasta | o objeto do ofício dela (o bolo, a câmera, a planilha aberta) ou a gravação dela |
| a amostra: vaso em corte, calendário, celular com o lembrete | três telas do material de verdade, menores |
| os 4 cartões: vaso, sol, o que plantar, rega | as 3 a 5 partes do material, cada uma com um desenho ou print dela |
| "Adubo caro" e "Regar todo dia" riscados | as duas coisas que o cliente acha que precisa e não precisa |
| a parede de vasinhos e "Cabe em meio metro de varanda" | os resultados dela (fotos, prints) e a frase que prova |
| comenta HORTA, "@varandaverde", "Te mandei o guia" | a palavra, o perfil e o que ela responde no direct |
| parede ripada verde, piso de lajota | o palco e as cores dela (`node scripts/marca.mjs`) |

O `index.html` marca cada bloco com `[LÓGICA]` ou `[CONTEÚDO]`. Os desenhos ficam em `VIS` (um por cartão,
`data-vis` diz qual), `plantaGrande()` e `vasinho()`: troque por SVG do negócio dela ou por `<img>` com o print dela.
Nos tempos, mude só o que acontece em cada um; se o material tiver 3 ou 5 partes, mude `K`, os `i0..` e os sons.

## Como usar

1. Copie esta pasta para a pasta de vídeos da pessoa e rode `node <skill>/scripts/novo.mjs --atualizar <pasta>`
   (põe a biblioteca em `assets/estudio/`; a base não leva).
2. Troque o conteúdo, depois `node <skill>/scripts/sons.mjs colocar <pasta>` (a base não leva os sons) e
   `node <skill>/scripts/render.mjs <pasta>`.
3. Confira pela régua (`referencias/regua.md`) antes de entregar. Avisos que esta base já dá e pode deixar: o gancho
   passa da borda durante a troca de 15,6 s (a câmera empurra) e as linhas do calendário ficam pouco tempo na tela
   (são desenho, a faixa do detalhe é o que se lê).
