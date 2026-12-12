# Cenas: como escrever o index.html

O projeto que o `novo.mjs` cria já funciona: três cenas de exemplo, sons, luz e grão. Use-o como molde e troque o
conteúdo pelo roteiro aprovado. Leia o arquivo inteiro antes da primeira cena.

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
      <div id="fundo" class="camada"></div>
      <div id="c1" class="cena">           <!-- a troca mexe aqui -->
        <div id="c1-in" class="cena-in">   <!-- a deriva mexe aqui -->
          ...conteúdo da cena 1...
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

## As três tabelas no começo do script

```js
const T = { titulo: 0.2, chave: 1.05, troca1: 3.6, ..., fim: 15 };   // todos os instantes, em segundos
const CENAS = [ { nome: "Gancho", ini: 0, fim: 3.6 }, ... ];          // a janela de cada cena (fim = começo da troca)
const SONS = [ { som: "batida", em: "chave + 0.26" }, ... ];          // um som em cada movimento
```

Os scripts leem essas três tabelas do texto do arquivo: mantenha a forma (`const NOME = ...;` e quebra de linha no fim)
e use só números, textos e nomes de `T` dentro delas. Toda animação usa `T.algo`, nunca um número solto: mudar um
tempo muda o vídeo, a prancha e os sons juntos.

## Área segura

**Vertical 1080x1920** (Reels, TikTok e Shorts ao mesmo tempo, com folga para a câmera andar):
- texto entre x 160 e 850, e y 300 e 840;
- abaixo de y 840, texto só até x 760 e até y 1200;
- grafismo sem texto (formas, linhas, a logo grande de fundo) pode ir a qualquer lugar.
O `check` avisa `outside_safe_zone` com o nome da rede: mova o texto. Só marque `data-layout-allow-safe-zone` em texto
que pode mesmo ficar sob os botões (nunca a chamada).

**Quadrado 1080x1080:** texto entre x 90 e 990, y 90 e 990. **Horizontal 1920x1080:** texto entre x 160 e 1760,
y 90 e 990.

## Tipografia e quadro

- Título de 96 a 130 px no vertical (até 8 caracteres por linha nesse tamanho), apoio de 40 a 52 px, nada abaixo de
  28 px. Título com espaço entre letras fechado (`letter-spacing: -0.02em`).
- Número com `font-variant-numeric: lining-nums` (o molde já põe).
- Hierarquia: um elemento manda em cada quadro. Se dois disputam, um diminui ou espera.
- Nem tudo no centro: alinhe à esquerda na área segura e use o centro para o fecho.
- O olho do quadro anterior: o elemento principal da cena nova aparece perto de onde estava o da cena que saiu, ou é
  levado até lá dentro da cena antes do corte.
- Ícones: SVG desenhado com `fill="none" stroke="currentColor" stroke-width="1.75"`. Nada de emoji.
- Cartão: cor de apoio, canto arredondado, borda fina de 2 px na tinta a 12%, textura (`S.textura`). Nunca branco com
  sombra.
- Tela de app, conversa, gráfico: desenhe em HTML e CSS com as cores da marca. Não use logo nem tela de outra empresa.

## Mídia da pessoa (opcional)

Foto ou vídeo que ela mandar vai para `assets/` e entra assim:
- `<img src="assets/foto.jpg">` com `object-fit: cover` dentro de uma caixa com tamanho.
- `<video id="v1" src="assets/clip.mp4" data-start="2" data-duration="3" muted playsinline>`: o `id` é obrigatório,
  e nenhum pai do vídeo pode ter `data-start`. Escala e movimento vão num invólucro em volta, nunca no `<video>`.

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
