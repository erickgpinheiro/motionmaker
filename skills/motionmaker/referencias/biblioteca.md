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
| `S.cursor(pai, pontos)` | cursor que anda e clica; `pontos = [[t, x, y, clica], ...]`; devolve os cliques | |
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

`S.tl` é a linha do tempo GSAP: para o que o `Estudio` não cobre, use `S.tl.to(...)`, `S.tl.fromTo(...)` com
`immediateRender: false` e tempos de `T`.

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
