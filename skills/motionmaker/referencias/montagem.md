# Montagem: ritmo, câmera, trocas, som e acabamento

Com as cenas aprovadas, a montagem dá a vida: é aqui que o vídeo deixa de parecer slide.

## As quatro decisões antes de mexer

1. **Movimento com peso:** acelera, freia, antecipa e continua. Curva assimétrica em tudo (entra freando, sai
   acelerando). A curva simétrica igual em tudo é a primeira coisa que entrega edição feita por I.A.
2. **Luz com um ponto focal:** a luz vem de um lado do palco e o assunto está nela. Luz vazada da marca só nas viradas.
3. **Câmera sempre andando:** deriva em toda cena (`S.deriva`), tremor leve no filme inteiro (`S.tremor`), e um
   movimento de câmera de verdade por cena (empurrão, recuo, travelling, mergulho, giro de 2 a 4 graus).
4. **Um som em cada movimento,** com o pico no pico do movimento, sobre uma trilha que dá o pulso.

## Ritmo: a grade da batida

- Escolha o andamento da trilha pelo clima (`pulso` de 100 a 128 bpm; `quente` de 84 a 100; `tenso` de 120 a 140).
  A batida dura `60 / bpm` segundos: a 120 bpm, 0,5 s.
- `node <skill>/scripts/sons.mjs grade --bpm 112 --duracao 18` imprime os instantes de cada batida. Ponha nela as
  trocas de cena, as palavras que batem e os objetos que pousam: um acontecimento a cada batida ou a cada duas, isto é,
  algo muda a cada 0,5 a 1 s. Entre dois acontecimentos, a câmera anda.
- Acontecimento é o que o olho percebe como novo: entrada, palavra, troca, objeto que pousa, número que conta, traço
  que se desenha, luz que vira, câmera que muda de direção. Deriva sozinha não conta.
- O `render.mjs` mede: tempo parado até 2%, nenhum trecho parado de 0,5 s ou mais, e o maior intervalo sem
  acontecimento até 1,2 s, fora o último segundo do fecho.

## Variedade

- **Entradas:** cada cena usa pelo menos dois jeitos de entrada diferentes, e nenhum jeito se repete em três cenas
  seguidas (`foco`, `palavra`, `bate`, `sobe`, `maquina`, `pousa`, `cascata`, `desenha`, máscara, morfo).
- **Trocas:** num vídeo de 15 a 20 s, três ou quatro tipos diferentes, e pelo menos uma que carrega a ideia (corte
  casado, morfo ou mergulho, `tecnicas.md` 3, 21 e 22). A mesma troca três vezes seguidas tem cara de I.A.
- **Escala:** alterne detalhe e plano aberto; o vídeo respira quando a câmera vai do muito perto ao muito longe.

## Trocas de cena

| Tipo (`S.troca`) | Dura | Quando usar |
|---|---|---|
| `zoom` | 0,4 s | entrar num detalhe, ir mais fundo no assunto |
| `chicote` | 0,34 s | mudar de assunto com energia, na batida |
| `giro` | 0,38 s | virada, surpresa (uma vez por vídeo) |
| `empurra` | 0,5 s | sequência, passo seguinte, antes e depois |
| `glitch` | 1,1 s | erro, problema, algo que quebra (uma vez por vídeo) |
| `corte` | 0 | dentro do mesmo assunto, na batida, ou depois de uma troca forte |
| `E.matchCut`, `E.morfo`, `E.mergulho` | 0,2 a 0,5 s | a forma de uma cena continua na outra |
| `S.respiro` | 1,5 a 2,5 s | tela de cor com uma frase: abre item de lista, marca a ideia principal |

- Fusão (uma cena some enquanto a outra aparece) não é troca: é o que mais denuncia edição automática.
- A troca devolve o instante do pico: é ali que vai o som dela.

## Câmera

- `S.tremor(0, T.fim, 0.4 a 0.6)`: mão leve no filme inteiro. 0,8 a 1 só em vídeo de energia.
- `S.deriva("#cN-in", ini, fim, { escala: 1.03 a 1.07, y: -10 a -20 })` em toda cena, cobrindo até o fim da troca.
- Movimento de cena: `E.pullback`, `E.parallax`, `S.tl.to` no invólucro do palco (travelling em x), `S.empurrao(t)`
  (zoom curto de ênfase, no máximo um por frase), `S.impacto(t)` (tranco quando algo bate; o jeito `"bate"` já chama).

## Luz, textura e grão

- `var luz = S.luz(0, T.fim)` e `luz.clarao(S.tl, t, { pico: 0.3 a 0.45 })` só nas viradas grandes (uma ou duas).
- `S.grao(0, T.fim, 0.05 a 0.08)`: grão leve tira o liso digital. Estilo calmo: 0,04.
- `S.textura("#peca")` em superfície chapada grande (papel, cartão, parede).
- `S.brilho("#palavra", t)`: uma palavra por vídeo, no máximo.

## Som

O MotionMaker sintetiza os próprios sons e a trilha, por código: sem banco de terceiros, sem licença, sem crédito.
`node <skill>/scripts/sons.mjs lista` mostra tudo, com o volume de partida:

| Som | Para |
|---|---|
| `trilha` | a pulsação do vídeo inteiro (bumbo, chimbal, baixo e um acorde), no andamento e no clima pedidos |
| `sopro`, `sopro-curto` | troca de cena, elemento que atravessa, entrada rápida |
| `chicote` | chicote, câmera que corre |
| `estalo` | item de lista, ícone, selo |
| `toque` | objeto que pousa, frase que sobe |
| `clique` | cursor, botão |
| `tique` | número que conta, palavra-chave, placa que vira |
| `batida`, `grave` | palavra que bate, número grande, logo |
| `subida` | antes da revelação (acaba no instante pedido) |
| `brilho` | algo que acende, resultado (uma vez) |
| `notificacao` | mensagem que chega |
| `digitacao` | texto digitado (passe `dur`) |
| `picote` | glitch |

Como pôr:
1. Na tabela `SONS`, primeiro a trilha: `{ som: "trilha", bpm: 112, clima: "pulso", quebras: ["revela"] }`
   (`clima`: `pulso`, `quente` ou `tenso`; `quebras`: instantes de `T` em que a bateria para por uma batida antes,
   o respiro que antecede a revelação; `de` e `ate` opcionais). Ela já sai uns 10 dB abaixo dos efeitos.
2. Depois um item por movimento: `{ som: "batida", em: "chave + 0.26" }`. `em` é o instante do **pico do movimento**
   (onde ele bate ou passa mais rápido), não o começo. Para entrada com `"bate"`, o pico é o começo mais uns 85% da
   duração; para `S.troca`, use o instante que ela devolve; para a cascata, os instantes que `S.cascata` devolve.
3. `vol` opcional; `dur` muda a duração de `digitacao` e `subida`.
4. `node <skill>/scripts/sons.mjs colocar <projeto>`: gera os arquivos em `assets/sons/` e escreve os `<audio>`. Rode
   de novo sempre que mudar `T` ou `SONS`.

Regras: um som por movimento, nunca dois sons iguais em seguida no mesmo volume; nada de som em movimento que a pessoa
não vê; o vídeo inteiro fica entre -15 e -13 LUFS (o `render.mjs` acerta em -14).

## Música da pessoa

Com arquivo dela, com direito de uso (comprado, livre de direitos, ou dela), ela substitui a trilha: copie para
`assets/` e use `{ som: "musica", arquivo: "assets/musica.mp3", vol: 0.3 }` em `SONS` (com `de` e `ate` opcionais). Com
música, baixe os efeitos uns 20% e ponha as trocas nas batidas dela (`node <skill>/scripts/hf.mjs beats` acha as
batidas do arquivo).

## Narração (quando ela tem a gravação)

O MotionMaker não gera voz. Se ela gravar a própria voz (celular serve, lugar quieto):
1. Copie para `assets/voz.mp3` e acrescente `<audio id="voz" src="assets/voz.mp3" data-start="0" data-volume="1">` no
   bloco de sons, fora das marcas `sons:`.
2. `node <skill>/scripts/hf.mjs transcribe assets/voz.mp3` dá o tempo de cada palavra; preencha `T` com o início de
   cada frase.
3. Cada cena começa na palavra que a nomeia; o texto de tela não repete a fala, resume.
4. Com voz, a trilha fica uns 18 dB abaixo dela e os efeitos longe das palavras.

## Acabamento de entrega (opcional, pesa mais)

- **Rastro de movimento no quadro inteiro:** `data-motion-blur="on"` na raiz (`<div id="root" ...>`) e
  `S.A.borraoPorElemento(false)` logo depois do `Estudio.iniciar`. O motor soma várias amostras por quadro: zoom, giro
  e trocas ganham rastro de verdade. O render leva umas duas a três vezes mais; use só no render final.
- **Camada de pós:** `node <skill>/scripts/render.mjs <projeto> --acabamento` passa, depois do render, grão de filme,
  vinheta leve e aberração de lente na borda. Os valores e as outras passadas (rampa de velocidade em vídeo dela,
  brilho só no que é claro, quadros para colar texto em quem se mexe) estão em `node <skill>/scripts/pos.mjs`.
