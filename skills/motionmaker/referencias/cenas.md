# Cenas: como escrever o index.html

O projeto que o `novo.mjs` cria já funciona: três cenas de um exemplo (uma padaria), com o palco desenhado em tela
cheia, sons, trilha e grão. Ele mostra a forma (camadas, objeto grande, texto atrás do objeto, fecho do conceito); o
conteúdo, as formas e a paleta são sempre os da direção do vídeo. Leia o arquivo inteiro antes da primeira cena e
apague o exemplo ao escrever a sua.

## O contrato do motor (o que não pode quebrar)

- A raiz é `<div id="root" data-composition-id="main" data-width data-height data-duration data-fps>`, direto no
  `<body>`. `data-duration` é a duração do vídeo: atualize quando mudar o roteiro.
- Uma linha do tempo GSAP pausada só, registrada no fim: `Estudio.iniciar()` cria, `S.fim()` registra. Tudo entre os
  dois, dentro de `document.fonts.ready.then(...)`.
- Cada quadro tem de sair igual a partir do tempo: nada de `Date.now()`, `Math.random()` sem semente, `setTimeout`,
  `requestAnimationFrame`, hover, rolagem, nem busca na internet durante o render. Todo arquivo fica em `assets/`.
- Fonte com nome precisa de `@font-face` no próprio arquivo (o `fonte.mjs` escreve). Archivo Black e Montserrat já
  vêm com o motor.
- `<audio>` sempre com `id` (sem `id` sai mudo). Nunca `crossorigin` em `<audio>` ou `<video>`.
- Nunca ponha `transform` no CSS de um elemento que o GSAP anima (o `check` acusa): o estado inicial vai na animação.
  Centralize com flex, grid ou `inset`, nunca com `translate(-50%, -50%)`.
- Sem `<br>` em texto corrido; deixe quebrar pela largura (`max-width`). Título com uma palavra por linha pode.
- Elemento que escala ou gira precisa ser bloco com tamanho de verdade (`display: block` ou `inline-block`).

## Estrutura das cenas

```html
<div id="tremor" class="camada">          <!-- câmera na mão (S.tremor); ninguém mais mexe nele -->
  <div id="camT" class="camada">           <!-- trancos (S.impacto) -->
    <div id="cam" class="camada">          <!-- empurrões de ênfase (S.empurrao) -->
      <div id="c1" class="cena">           <!-- a troca mexe aqui -->
        <div id="c1-in" class="cena-in">   <!-- a deriva e a câmera da cena mexem aqui -->
          <div class="parede"></div>       <!-- o palco, do fundo para a frente, maior que o quadro -->
          <svg id="c1-objeto">...</svg>    <!-- o objeto, grande, numa camada própria -->
          <div id="c1-titulo">...</div>    <!-- o texto, no palco (atrás, em cima ou na frente do objeto) -->
        </div>
      </div>
      <div id="c2" class="cena"> <div id="c2-in" class="cena-in"> ... </div> </div>
    </div>
  </div>
</div>
<div id="luzes" class="camada"></div>
<!-- sons:inicio --> ... <!-- sons:fim -->
```

- Um invólucro por tipo de movimento: duas animações no mesmo elemento e na mesma propriedade brigam.
- `S.cenas(["#c1", "#c2", ...])` no começo deixa só a primeira cena visível. Cada `S.troca(sai, entra, t, tipo)`
  mostra a que entra e esconde a que sai.
- A cena que entra já tem conteúdo na hora da troca: troca que revela tela vazia é desperdício. O que entra depois,
  dentro da cena, começa escondido com `S.esconder([...])`.
- Os ids são únicos no arquivo inteiro: prefixe com a cena (`#c2-titulo`).
- O palco se repete em cada cena (a mesma parede, mais perto ou mais longe), para a troca andar dentro do mesmo lugar.
- Desenho que passa da borda de propósito leva `data-layout-allow-overflow`; texto que fica atrás do objeto de
  propósito, `data-layout-allow-occlusion`; título que se sobrepõe durante a entrada, `data-layout-allow-overlap` no
  bloco do título.
- Texto por cima de uma faixa ou placa (a faixa antes no HTML, o texto depois, com `z-index` maior): o motor às vezes
  acusa `text_occluded` nas palavras soltas que o `S.entra(..., "palavra")` cria, porque elas não herdam a marca do
  bloco. Marque o bloco com `data-layout-allow-occlusion`: o `hf.mjs check` e o `render.mjs` passam a marca para as
  palavras dele e deixam de contar. Sem a marca, o achado vira aviso com o instante, nunca trava o render.

## As três tabelas no começo do script

```js
const T = { titulo: 0.2, chave: 1.05, troca1: 3.6, ..., fim: 15 };   // todos os instantes, em segundos
const CENAS = [ { nome: "Gancho", ini: 0, fim: 3.6 }, ... ];          // a janela de cada cena (fim = começo da troca)
const SONS = [ { som: "batida", em: "chave + 0.26" }, ... ];          // um som em cada movimento
```

Os scripts leem essas três tabelas do texto do arquivo: mantenha a forma (`const NOME = ...;` e quebra de linha no fim)
e use só números, textos e nomes de `T` dentro delas. Toda animação usa `T.algo`, nunca um número solto: mudar um
tempo muda o vídeo, a prancha e os sons juntos.

## Composição: a tela é ocupada

O quadro inteiro trabalha. Estas medidas valem para cada quadro da cena (no vertical; no quadrado e no horizontal,
proporcionais):

- **A peça principal** (o objeto, a tela do app, o número, a palavra gigante) tem pelo menos 650 px de largura e
  costuma passar de uma borda. Área lisa sem nada (fundo sem objeto nem texto) é no máximo 40% do quadro, fora de um
  respiro de cor feito de propósito.
- **Um elemento manda** em cada quadro, pela escala: o título de cartaz tem de 96 a 180 px (palavra única, até 420 px);
  texto de leitura, 40 px ou mais; rótulo, 30 px ou mais. Leitura menor que isso vira outra cena ou sai.
- **O texto mora no palco:** atrás do objeto, numa placa, no chão, na etiqueta, na tela do app. A cada cena ele muda de
  lugar e de escala; legenda fixa no alto em todas as cenas é o sinal mais forte de modelo pronto.
- **Enquadramentos variados:** plano aberto, detalhe, de cima, de lado, tela dividida, dentro da tela. Duas cenas
  seguidas com a mesma planta pedem outro enquadramento.
- **Profundidade:** pelo menos duas camadas em cada cena (fundo do palco e objeto; ou objeto e texto atrás), para a
  câmera ter o que separar.
- **O olho do quadro anterior:** o elemento principal da cena nova aparece perto de onde estava o da cena que saiu, ou
  é levado até lá dentro da cena antes do corte.
- **Ícones** só como apoio, em SVG com `fill="none" stroke="currentColor" stroke-width="1.75"`, nunca como o objeto da
  cena. Nada de emoji.
- **Cartão:** só quando o cartão é a coisa (um cartão de visita, um cupom, um ingresso), grande, com a matéria do
  palco. Tela de app, conversa e gráfico se desenham em HTML e CSS com as cores da marca, sem logo nem tela de outra
  empresa.
- Número sempre com `font-variant-numeric: lining-nums` (o molde já põe).

## Área segura do texto

O desenho (objeto, palco, formas, a logo grande de fundo) vai a qualquer lugar, inclusive para fora do quadro. Só o
**texto** respeita a faixa que Reels, TikTok e Shorts deixam livre:

**Vertical 1080x1920:** texto entre y 288 e 1248 e entre x 120 e 888; abaixo de y 840, só até x 780 (a coluna de
botões do TikTok). É a faixa que as três redes deixam livre ao mesmo tempo e a mesma que o `check` usa (ele confere
TikTok, Reels e Shorts um por um e avisa `outside_safe_zone` com o nome da rede). Só marque
`data-layout-allow-safe-zone` em texto que pode mesmo ficar sob os botões (nunca a chamada).

**O check mede o texto onde ele está em cada instante, não onde o HTML o põe.** A deriva, o empurrão, o `S.ciclo` e a
escala da cena crescem o quadro a partir do centro e levam o texto da borda para fora no fim da cena. Com a cena
crescendo até `s`, o texto fica dentro se começar em y de `960 - 672/s` para baixo, em x entre `540 - 420/s` e
`540 + 348/s` e, abaixo de y 840, até x `540 + 240/s`:

| A cena cresce até | Texto no alto a partir de y | Texto entre x | Abaixo de y 840, até x |
|---|---|---|---|
| 1 (parada) | 288 | 120 e 888 | 780 |
| 1,04 | 314 | 136 e 875 | 771 |
| 1,07 | 332 | 147 e 865 | 764 |
| 1,12 | 360 | 165 e 851 | 754 |

O aviso de área segura e o de texto coberto não seguram o render (o `render.mjs` mostra o instante e segue): olhe o
quadro naquele instante na folha e mova o texto se ele estiver mesmo saindo ou coberto.

**Quadrado 1080x1080:** texto entre x 90 e 990, y 90 e 990. **Horizontal 1920x1080:** texto entre x 160 e 1760,
y 90 e 990.

## Mídia da pessoa (opcional)

Foto ou vídeo que ela mandar vai para `assets/` e entra assim:
- `<img src="assets/foto.jpg">` com `object-fit: cover` dentro de uma caixa com tamanho.
- `<video id="v1" src="assets/clip.mp4" data-start="2" data-duration="3" muted playsinline>`: o `id` é obrigatório,
  e nenhum pai do vídeo pode ter `data-start`. Escala e movimento vão num invólucro em volta, nunca no `<video>`.

### A pessoa falando, recortada (narrado com a gravação dela)

É o formato do Reel narrado: a pessoa sem fundo, o motion em volta dela, e a câmera trocando entre dois enquadramentos.

1. **Recortar.** `node <skill>/scripts/pessoa.mjs recortar gravacao.mp4` tira o fundo no computador dela (modelo local,
   sem chave; o primeiro uso baixa o modelo) e escreve `assets/pessoa/pessoa.webm` com transparência. Pesa: um minuto
   de vídeo leva vários minutos. Avatar ou gravação que ela já tenha com fundo transparente (webm ou mov) pula este
   passo. Fundo liso e luz de frente recortam melhor.
2. **Medir o rosto.** `node <skill>/scripts/pessoa.mjs medir assets/pessoa/pessoa.webm` devolve `{ topo, queixo, x }`
   em px do vídeo dela (o alto da cabeça e o queixo, num quadro de 2 s; `--em 5` mede em outro). Se ela se mexe muito,
   meça em dois pontos e use o topo mais alto e o queixo mais baixo.
3. **HTML.** Do fundo para a frente:

```html
<div id="cheio"><div class="estudio"></div></div>            <!-- fundo da tela cheia -->
<div id="topo"> ...o motion da metade de cima... </div>      <!-- 1080 x 1240, z-index 10 -->
<div id="janela"><div class="estudio"></div></div>           <!-- o quadro atrás dela no meio a meio, z-index 5 -->
<div id="pessoa"><video id="pessoa-v" class="clip" src="assets/pessoa/pessoa.webm" muted playsinline
  data-start="0" data-duration="..." data-track-index="2"></video></div>   <!-- 1080 x 1920, z-index 20 -->
<audio id="voz" class="clip" src="assets/voz.mp3" data-start="0" data-duration="..." data-track-index="5"></audio>
```

   `#pessoa` e o vídeo dentro dele ocupam o quadro inteiro (`left: 0; top: 0; width: 1080px; height: 1920px`); quem
   move é o `#pessoa`. A `#janela` fica na metade de baixo (perto de `left: 71px; top: 1408px; width: 937px;
   height: 512px; border-radius: 38px`), para ela sair de dentro de um quadro.
4. **Script.**

```js
var P = S.pessoa({ rosto: { topo: 720, queixo: 1040 } });          // os números do pessoa.mjs medir
P.trechos([["meio", 0, S.t("primeiro")],
           ["cheio", S.t("primeiro"), S.t("voce", 2)],
           ["meio", S.t("voce", 2), S.DUR]], { laco: true });
```

   - **Meio a meio**: ela na metade de baixo, rosto perto de 70% da altura, o `#topo` e a `#janela` visíveis. É o
     enquadramento de quando a tela explica (número, lista, cartão).
   - **Tela cheia**: ela grande, rosto perto de 20% a 49% da altura, o `#topo` some e o `#cheio` aparece. É o de quando
     a fala pesa (a promessa, o resultado, o "pronto"): uma ou duas vezes num Reel de 30 s, nunca mais que 2 s cada.
   - A câmera anda nos dois (ela sobe e cresce devagar); `{ laco: true }` faz o último trecho ir e voltar, para o
     último quadro ser o primeiro.
   - Os enquadramentos saem sozinhos do rosto medido; para trocar a conta: `S.pessoa({ rosto, meio: { y, scale },
     cheio: { y, scale } })`. Se o fundo da tela cheia tiver outro id: `S.pessoa({ fundo: "#meuFundo" })` (`cheio` é
     o enquadramento, não o seletor).
   - Atalhos: `S.meioAMeio(ini, fim)` e `S.telaCheia(ini, fim)`.
5. **Onde o texto não entra.** `P.faixa("meio")` e `P.faixa("cheio")` dão `{ topo, queixo }` do rosto na tela: texto,
   cartão e selo nunca entram nessa faixa. Selo e cartão ficam ao lado do peito (x 760 em diante, abaixo do queixo),
   ou no `#topo`. `P.onde("meio", x, y)` diz onde um ponto do vídeo dela cai na tela (para o cartão nascer da mão).
6. **Margem do Reels com a pessoa.** O rosto fica entre y 300 e 1450 nos dois enquadramentos e fora da coluna de
   botões (x 960 a 1080). Ela pode ser cortada embaixo e nos lados; a cabeça, nunca.
7. **Quando a gravação acaba antes do vídeo** (a chamada final): `S.tl.to("#pessoa", { opacity: 0, duration: 0.3 },
   fimDaFala - 0.3)` e a janela sai junto; a chamada ocupa a tela.

## Armadilhas que já custaram tempo

- `fromTo` sem `immediateRender: false` aplica o estado inicial desde o quadro 0. Os blocos do `Estudio` já cuidam.
- `tl.set(..., 0)` não esconde o quadro 0: use `S.esconder` (ou `gsap.set`) antes da linha do tempo.
- `gsap.set` de opacidade dentro de uma função chamada no meio apaga o elemento desde o quadro 0: esconda tudo uma
  vez no começo.
- `fromTo` que só mostra o elemento nas variáveis de origem falha no render (o `check` acusa
  `gsap_cold_seek_hidden_fromto_missing_reveal`): ponha a opacidade também no destino.
- Inclinação em CSS vai num invólucro que o GSAP não anima.
- Número que muda por quadro: `S.conta` (um objeto auxiliar com `onUpdate`).
- O lint prefere `scaleX` e `scaleY` a animar `width` e `left`.
- Um `.html` a mais na pasta do projeto vira uma segunda composição: guarde rascunhos com outra extensão.
- Fim de animação: teste `u >= 0.999`, não `u >= 1`.
- Escala num `<video>` com tempo não pega: ponha o vídeo dentro de um `div` sem tempo.
- Texto que entra letra a letra fica quebrado por palavra (o `Estudio` cuida), mas a largura muda durante a entrada:
  dê ao bloco uma largura fixa.
- Aviso `gsap_tween_tail` do `check`: duas animações na mesma propriedade se cruzam. Termine a primeira antes ou
  ponha a segunda em outro invólucro.
