# Biblioteca de animação

Três arquivos em `assets/estudio/` de cada projeto (o `novo.mjs` copia; `novo.mjs --atualizar <projeto>` atualiza):

- `estudio.js` (`window.Estudio`): os gestos de um editor em chamadas curtas. Comece sempre por aqui.
- `acabamento.js` (`window.Acab`): o acabamento de After Effects (curvas, borrão de movimento, tremor, brilho, grão,
  luz vazada, transições com borrão, partículas).
- `efeitos.js` (`window.Efeitos`): termos de motion (máscara, escada, respiro de cor, wipe, glitch, morfo, recuo,
  parallax, palavra-janela, círculo à mão).

Tudo é determinístico (ruído com semente) e recebe tempos absolutos, em segundos.

## Estudio (`var S = Estudio.iniciar({ fps: 30 })`)

| Chamada | O que faz | Valores típicos |
|---|---|---|
| `S.cenas([...])` | só a primeira cena visível | uma vez, no começo |
| `S.esconder([...])` | o que entra depois começa escondido | uma vez, no começo |
| `S.entra(sel, t, jeito, o)` | texto que entra: `"foco"`, `"palavra"`, `"bate"`, `"sobe"`, `"maquina"` | foco: 0,5 s por letra, passo 0,03; bate: `{ dy: -120 }` |
| `S.palavras(sel, [t1, t2...])` | palavra por palavra em tempos dados | |
| `S.sai(sel, t, jeito)` | `"acelera"` (sobe, borra, some) ou `"escada"` (lista saindo para o lado) | 0,22 s |
| `S.pousa(sel, t, o)` | cartão que sobe freando, com borrão | `{ y: 110, escala: 0.94, dur: 0.55 }` |
| `S.cascata([...], t, o)` | vários em sequência; devolve os instantes | `{ passo: 0.14 }` |
| `S.conta(sel, t, o)` | número que conta | `{ de: 0, ate: 1200, dur: 1.2, prefixo: "R$ ", casas: 0 }` |
| `S.barra(sel, t, o)` | barra de gráfico que cresce | `{ dur: 0.8, eixo: "x" }` |
| `S.desenha(sel, t, o)` | traço de SVG que se desenha (ícone, seta, sublinhado) | `{ dur: 0.6 }` |
| `S.cursor(pai, pontos, o)` | cursor que anda e clica; `pontos = [[t, x, y, clica], ...]`; devolve os cliques, e o elemento em `.el` | `{ sai: 1.0 }` (o instante em que some) |
| `S.acende(sel, t)` | botão ou pílula que acende | |
| `S.circular(sel, t)` | círculo feito à mão em volta da palavra | |
| `S.pulso(sel, t)` | ênfase curta na palavra | uma por frase |
| `S.brilho(sel, t)` | brilho na palavra | uma por vídeo |
| `S.troca(sai, entra, t, tipo)` | troca de cena; devolve o pico | `zoom`, `chicote`, `giro`, `empurra`, `glitch`, `corte` |
| `S.respiro(tela, t, o)` | tela de cor lisa com uma frase | `{ dur: 1.8, palavra: "#frase" }` |
| `S.deriva(sel, ini, fim, o)` | câmera andando dentro da cena | `{ escala: 1.05, y: -14 }` |
| `S.tremor(ini, fim, forca)` | câmera na mão no `#tremor` | 0,4 a 0,6 |
| `S.impacto(t, forca)` | tranco no `#camT` | |
| `S.empurrao(t, o)` | zoom de ênfase no `#cam` | `{ escala: 1.08 }` |
| `S.luz(ini, fim)` | luz vazada da marca; `.clarao(S.tl, t)` na virada | |
| `S.grao(ini, fim, op)` | grão de filme | 0,05 a 0,08 |
| `S.textura(sel)` | textura de papel no cartão | |
| `S.cor("destaque")` | lê uma cor da marca | |
| `S.fim()` | registra a linha do tempo | sempre a última chamada |

### Peso, laço e o objeto que guarda (0.3.0)

É o que separa o movimento "de editor" do genérico: quem tem massa antecipa, passa do ponto e volta; nada fica parado;
o último quadro é o primeiro.

| Chamada | O que faz | Valores típicos |
|---|---|---|
| `S.chega(sel, t, o)` | entrada com peso (arranca, passa uns 8% e volta, borrão no pico). A entrada padrão de cartão, selo, ícone, mensagem | `{ de: { y: 60, scale: 0.9 }, dur: 0.42 }`; do lado: `{ de: { x: 120 } }` |
| `S.salta(sel, t, para, o)` | o que JÁ está na tela muda de lugar ou tamanho: recua um pouco antes de ir e passa do ponto | `S.salta("#k1", t, { scale: 1.12 })` |
| `S.arco(sel, t, dur, de, para, o)` | objeto jogado de um lugar a outro: x em linha suave, y sobe freando e cai acelerando, escala e giro assentam | `de/para = { x, y, s, r }` (0 = repouso), `{ altura: 140 }` |
| `S.respira(sel, ini, fim, o)` | o grupo na tela sobe e cresce devagar em linha reta até sair | `{ escala: 1.04, y: -14 }` |
| `S.chicote(sai, entra, t)` | chicote entre itens da mesma cena (um exemplo dá lugar ao outro), 0,32 s; devolve o pico | |
| `S.digita(sel, t, o)` | título que se digita a 48 letras por segundo, cada letra acendendo; linhas em `<div class="linha">`; devolve o fim | `{ linhas: [t1, t2] }` faz a 2ª linha esperar |
| `S.anel(t, alvo, o)` | anel que abre com brilhinhos de quatro pontas em volta: a chegada de algo importante | `alvo`: seletor ou `[x, y]`; `{ dy: -60, tam: 300 }` |
| `S.foco(pai, pontos, o)` | um ponto de luz quente atrás do objeto da vez; anda com peso e pulsa em voltas inteiras | `pontos = [[t, "#k1"], [t2, x, y]]`; `pai` = a camada da cena |
| `S.ciclo(sel, o)` | movimento contínuo num número inteiro de voltas do vídeo (respiro, câmera de ida e volta) | `{ periodo: 1.3, escala: 0.012 }`; câmera: `{ periodo: S.DUR, escala: 0.006, y: 12, origem: "50% 50%" }` |
| `S.guarda(sels, props)` | anota o estado do quadro 0 (chame logo depois de montar o estado inicial) | `["x", "y", "scale", "rotationX", "opacity"]` |
| `S.volta(t, o)` | leva o que foi guardado de volta ao estado do quadro 0, com movimento | `{ dur: 0.5 }` |
| `S.trava(t)` | crava o estado guardado (rede de segurança do laço); padrão 0,1 s antes do último quadro | sempre perto do fim |
| `S.pasta(tras, frente, o)` | o objeto que guarda: desenha a pasta da skill nas duas camadas vazias (ou usa o seu desenho) e devolve `{ abre, fecha, pula, boca, camadas, sombra }`. `sombra: true` põe a sombra de contato no chão, que encolhe a cada pulo | `{ abre: -42, respira: true, sombra: true }` |
| `S.leque(cartoes, origem, t, o)` | os cartões saem da boca em arco, um a um, para o lugar do HTML; devolve os inícios | `{ passo: 0.11, giros: [-4, -1, 3.5], altura: 140 }` |
| `S.recolhe(cartoes, origem, t, o)` | voltam em arco para a boca, de fora para dentro, e somem; `aoChegar(t)` em cada chegada; devolve as chegadas. `de`: de onde cada um parte (a `pilha` do `S.desfile`) | `{ de: D.pilha, aoChegar: function (t) { P.pula(t); } }` |
| `S.desfile(cartoes, origem, tempos, o)` | um cartão GRANDE por vez sai da boca para o meio da tela (todos no mesmo lugar do HTML), a faixa `detalhe` entra na metade da vez, e quando o próximo sai ele encolhe para a pilha em leque por cima do objeto. É o "o que tem dentro" sem narração: cada vez é um acontecimento grande. Na pilha fica a miniatura de cada cartão: `naPilha: "desenho"` (padrão) mantém o desenho (`.est-vis`, `.vis`, `[data-pilha]`, `img`, `svg`, `canvas`, `video`) e apaga o texto, inclusive a letra dentro do desenho; `"nada"` apaga tudo, `"tudo"` não apaga nada, ou um seletor seu. Devolve `{ entradas, detalhes, pousos, pilha }` | `{ ate: T.ate, detalhe: ".detalhe", aoPousar: function (t) { P.pula(t); }, pilhaEscala: 0.34 }` |
| `S.cartao(sel, o)` | enche um cartão VAZIO com o conteúdo de verdade em cima (`vis`: SVG ou HTML em texto, caminho de imagem do projeto ou um elemento) e `n`, `nome` e `detalhe` embaixo; devolve a caixa `.est-vis` (para animar o que tem dentro). Cartão com filhos não é mexido | `S.cartao("#k0", { vis: '<svg viewBox="0 0 700 330">...</svg>', n: "01", nome: "O vaso certo", detalhe: "Furo e brita" })`; `vis: "assets/ficha.jpg"`; `altura: 0.56` |
| `S.carimbo(sel, t, o)` | o selo cai grande (2,4) girando e bate com tranco; devolve o instante da batida (para o som). Selo de uma linha com `line-height: 1` corta o acento de maiúscula (GRÁTIS): uns 34 px de padding em cima | `{ de: 2.4, giro: -16, para: -8, forca: 0.9 }` |
| `S.sombra(sel, o)` | sombra de contato no chão, sob o objeto que pousa (no mesmo pai, por baixo dele); devolve `{ el, sobe(t, dur), desce(t, dur), some(t) }` para ela encolher quando o objeto sobe | `{ largura: 0.86, forca: 0.45, em: t }` |
| `S.paralaxe(camadas, ini, fim, o)` | camadas da cena andam em velocidades diferentes enquanto a câmera deriva: o palco ganha fundo. `camadas = [[sel, prof], ...]`, prof de -1 (fundo, anda ao contrário) a 1 (frente). Use em invólucros só dela e dê sobra ao fundo (inset de uns -40 px) | `S.paralaxe([["#fundo", -0.6], ["#mesa", 0.3], ["#frente", 0.8]], 0, 6, { x: -34, y: -14 })` |

`S.DUR` é a duração do vídeo e `S.ULT` o instante do último quadro (depois dele vem o quadro 0). `S.centro(sel)` dá o
centro de repouso de um elemento.

**A pasta no HTML** (duas camadas do mesmo tamanho e no mesmo lugar; a de trás ANTES dos cartões, a da frente DEPOIS,
para o cartão sair de dentro; os cartões no mesmo pai):

```html
<div id="pasta-tras" class="peca" style="left: 290px; top: 1080px; width: 500px; height: 375px;" data-layout-allow-overflow></div>
<div id="k0" class="cartao peca" style="left: 120px; top: 560px;">...</div>   <!-- os cartões, no lugar onde pousam -->
<div id="pasta-frente" class="peca" style="left: 290px; top: 1080px; width: 500px; height: 375px;" data-layout-allow-overflow></div>
```

**O gesto inteiro, do quadro 0 ao último** (o fim emenda no começo):

```js
var P = S.pasta("#pasta-tras", "#pasta-frente");
S.guarda(P.camadas, ["x", "y", "scale", "rotationX", "opacity"]);
S.ciclo("#c1-in", { periodo: S.DUR, escala: 0.006, y: 12, origem: "50% 50%" });   // câmera que vai e volta
S.digita("#titulo", T.titulo);
P.abre(T.abre);
S.leque(["#k0", "#k1", "#k2"], P.boca, T.abre + 0.04, { giros: [-4, -1, 3.5], altura: 60 });
P.fecha(T.abre + 0.6);
S.respira(["#k0", "#k1", "#k2"], T.abre + 0.6, T.recolhe);
S.foco("#c1-in", [[0, P.camadas[0]], [T.abre + 0.3, "#k1"], [T.recolhe + 0.4, P.camadas[0]]]);
S.anel(T.destaque, "#k1", { dy: -60 });
P.abre(T.recolhe - 0.05);
var ch = S.recolhe(["#k0", "#k1", "#k2"], P.boca, T.recolhe, { giros: [-4, -1, 3.5], aoChegar: function (t) { P.pula(t); } });
P.fecha(ch[ch.length - 1] + 0.1);
S.sai("#titulo", T.sai);
S.volta(T.sai + 0.2);
S.trava();
```

Regras do laço: o quadro 0 é o estado de repouso (só o objeto, sem título nem legenda); todo movimento contínuo vai
em `S.ciclo` ou em ida e volta (nunca `S.deriva` ou `S.tremor` que terminam noutro lugar); no fim, `S.volta` e
`S.trava`. O objeto que guarda é o do negócio quando houver (caixa, sacola, gaveta, envelope: ponha o seu SVG dentro
das camadas); a pasta é o padrão para produto digital.

**Cartão rico.** O cartão do desfile mostra o conteúdo de verdade (a tela, a lista, a foto do material dela), nunca
uma etiqueta com o nome: `S.cartao` monta, ou escreva o HTML à mão com o desenho numa caixa `.vis` ou `.est-vis`. O
desenho em SVG fica vivo na pilha como miniatura; lista ou tela só em texto HTML vira caixa lisa na pilha (a letra
some), então ponha nela um ícone, uma barra ou a foto. Letra dentro do SVG: 28 a 30 px ou mais (o piso do check).

Cuidados: o alto do arco não passa por cima do título (baixe `altura` quando há texto acima dos cartões); o ponto de
luz vai atrás de objeto, nunca atrás de texto (derruba o contraste); um ponto de luz e um anel por gesto, não em tudo;
`S.ciclo` escreve escala, y e giro a cada quadro, então vai num invólucro só dele (a `S.pasta` já põe no desenho, e
o pulo mexe na camada).

### Narração presa à palavra e a pessoa recortada (0.3.0)

Receita inteira em `montagem.md` (Narração) e `cenas.md` (A pessoa falando, recortada).

| Chamada | O que faz | Valores típicos |
|---|---|---|
| `S.fala()` | carrega o `assets/fala.js` que o `scripts/legenda.mjs` escreveu | logo depois do `Estudio.iniciar` |
| `S.t("palavra", n)` | o instante em que a palavra começa; `n` = a vez que ela aparece (2, 3) | sem acento; número: `S.t("45")`; avisa no console a palavra que não está na fala |
| `S.legenda(null, o)` | as legendas de 1 ou 2 palavras, troca seca, cor nas palavras marcadas | `{ y: 1226, tam: 60, grande: 120, ate: <início da chamada> }` |
| `S.pessoa(o)` | a pessoa recortada; devolve `P` com `meio`, `cheio`, `trechos`, `faixa`, `onde` | `{ rosto: { topo, queixo } }` do `pessoa.mjs medir`; `fundo: "#cheio"` |
| `P.trechos(lista, o)` | a câmera trocando de enquadramento na fala | `[["meio", 0, S.t("a")], ["cheio", S.t("a"), S.t("b")], ...]`, `{ laco: true }` |
| `P.faixa(enq)` | `{ topo, queixo }` do rosto na tela, para o texto ficar fora | `"meio"` ou `"cheio"` |
| `P.onde(enq, x, y)` | onde um ponto do vídeo dela cai na tela | o cartão nascer da mão |
| `S.meioAMeio(ini, fim)`, `S.telaCheia(ini, fim)` | atalhos da última `S.pessoa` | |

Scripts: `scripts/legenda.mjs <transcript.json> --escrever-t` (tabela `T` e legendas) e `scripts/pessoa.mjs recortar
<gravação>` / `medir <pessoa.webm>`.

`S.tl` é a linha do tempo GSAP: para o que o `Estudio` não cobre, use `S.tl.to(...)`, `S.tl.fromTo(...)` com
`immediateRender: false` e tempos de `T`.

### Contador, risco e os fechos (0.3.0)

Receitas 21 a 25 em `tecnicas.md`; sons em `montagem.md` (Som).

| Chamada | O que faz | Valores típicos |
|---|---|---|
| `S.contador(sel, tempos, o)` | número que vira 01, 02, 03 no instante de cada item, com pulo; nunca corre sozinho nem volta | `tempos` = o que `S.cascata` devolve; `{ barra: "#barra", digitos: 2, total: 5 }` |
| `S.risca(sel, t, o)` | risco que cruza a pílula da esquerda para a direita e apaga a pílula; devolve o fim | `{ grossura: 9, giro: -4, apaga: 0.55, cor }` |
| `S.parede(pai, t, o)` | grade de telas maior que a tela, entra do meio para fora, as escolhidas acendem, escurece no fim | `{ n: 24, colunas: 5, itens: [fotos ou HTML], acesas: [6, 8, 12], acende: t2, escurece: t3 }`; devolve `{ telas, entradas, acende }` |
| `S.contagem(pai, o)` | 3, 2, 1 que termina no último quadro; o 1 se desfaz | `{ material: "holograma" \| "carta", de: 3, passo: 0.5, tam: 440 }` (a carta vem com papel, filete na cor de destaque, número de canto e sombra de contato; `fundo` e `tinta` mudam o papel e o número); instantes: `S.ULT - de * passo + k * passo` |
| `S.comenta(pai, t, o)` | caixa de comentário com a foto, a palavra digitada grande, envio, direct com o que recebe, visto | `{ palavra: "ROTEIRO", recebe: ["linha 1", "linha 2"], perfil: "@voce", foto, tam: 180, ritmo: 9, direita: 780 }` |

Instantes do `S.comenta` para a tabela `SONS`: letras em `t + 0.42 + i / ritmo`; `enviado` = fim da última letra +
`segura` (0,7); `mensagem` = `enviado + 0.42`; `visto` = `mensagem + 0.42 + 0.32` por balão além do primeiro. A
palavra encolhe sozinha até caber na caixa (nunca abaixo de `minimo`, 120 px); a caixa fica entre x 130 e 930, fora da
margem das redes.

## Curvas com nome (use em `ease:`)

| Curva | Para |
|---|---|
| `acab-chegada-longa` | entrada de texto e cartão: arranca e pousa devagar |
| `acab-desacelera` | palavra que bate: entra rápida e assenta |
| `acab-acelera` | saída: some ganhando velocidade |
| `acab-enfatizada` | mudança de enquadramento e de cena |
| `acab-gaveta` | painel que sobe |
| `acab-expo-saida` | zoom que pousa, número que cresce |
| `acab-pancada` | número ou selo que passa e volta (um por cena) |
| `acab-chicote` | chicote |
| `acab-circ-chegada`, `acab-circ-saida`, `acab-circ-camera` | explicador de produto (medidas: entra freando, sai acelerando, câmera desliza) |
| `efe-acelera-freia` | tudo que vai de um lugar a outro no estilo editorial |
| `efe-revela`, `efe-esconde` | máscara que revela e esconde |
| `acab-passa` | o que entra: arranca, passa 8% do ponto e volta (padrão do `S.chega`) |
| `acab-peso` | o que já está na tela e se move: recua 4%, dispara, passa 7% e volta (padrão do `S.salta`) |
| `acab-easy-ease` | não use como padrão (é a curva simétrica) |

## Acab (blocos avançados)

`A = S.A`. `A.mover(tl, el, de, para, t, dur, { curva, obturador: 180 })` (movimento com borrão pela velocidade),
`A.textoFoco`, `A.brilho`, `A.aberracao("#tremor").pico(tl, t)`, `A.boil(tl, els)` (borda tremida de desenho à mão),
`A.turbulento(tl, el, t)` (distorção de transição), `A.eco`, `A.particulas(tl, pai, { tipo: "poeira" | "estouro" })`,
`A.saber(tl, svg, d, t)` (traço de luz), `A.profundidade(tl, camadas)` (desfoque por distância). `A.colar(tl, el, [[t, x, y], ...])` cola um rótulo num ponto que se mexe num vídeo dela (os pontos saem de
`node <skill>/scripts/pos.mjs quadros <video>`, olhando a grade). `A.borraoPorElemento(false)` desliga o borrão por
elemento quando a raiz tem `data-motion-blur="on"` (o rastro de verdade do motor; `montagem.md`). Valores típicos nos
comentários de `acabamento.js`.

## Efeitos (termos de motion)

`E = S.E`. `E.mascara`, `E.escada`, `E.respiro`, `E.wipe`, `E.glitch`, `E.morfo` (uma forma vira outra),
`E.pullback` (recuo de câmera de um detalhe ao todo), `E.parallax` (camadas em velocidades diferentes),
`E.mergulho` (zoom que entra numa letra), `E.matchCut`, `E.alinharOlhar` (corte no olhar), `E.textoJanela` (a palavra
vira janela para outra cena), `E.splitText`, `E.acende`, `E.circular`. `E.sons` diz o som do MotionMaker que combina com
cada um. Medidas e uso nos comentários de `efeitos.js`.
