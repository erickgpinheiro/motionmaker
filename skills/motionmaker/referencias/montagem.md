# Montagem: trocas, câmera, luz e som

Com as cenas aprovadas, a montagem dá a vida: é aqui que o vídeo deixa de parecer slide.

## As quatro decisões antes de mexer

1. **Movimento com peso:** acelera, freia, antecipa e continua. Curva assimétrica em tudo (entra freando, sai
   acelerando). A curva simétrica igual em tudo é a primeira coisa que entrega edição feita por I.A.
2. **Luz com um ponto focal:** o fundo tem uma área mais clara onde está o assunto. Luz vazada da marca só nas viradas.
3. **Câmera sempre andando:** deriva lenta em toda cena (`S.deriva`), tremor leve no filme inteiro (`S.tremor`).
4. **Um som em cada movimento:** cada coisa que entra, bate ou troca tem o seu som, com o pico no pico do movimento.

## Trocas de cena

| Tipo (`S.troca`) | Dura | Quando usar |
|---|---|---|
| `zoom` | 0,4 s | entrar num detalhe, ir mais fundo no assunto |
| `chicote` | 0,34 s | mudar de assunto com energia, na batida |
| `giro` | 0,38 s | virada, surpresa (uma vez por vídeo) |
| `empurra` | 0,5 s | sequência, passo seguinte, antes e depois |
| `glitch` | 1,1 s | erro, problema, algo que quebra (uma vez por vídeo) |
| `corte` | 0 | dentro do mesmo assunto, ou depois de uma troca forte |
| `S.respiro` | 1,5 a 2,5 s | tela de cor com uma frase: abre item de lista, marca a ideia principal |

- Varie: a mesma troca três vezes seguidas tem cara de I.A. Num vídeo de 15 s, duas ou três trocas diferentes.
- Fusão (uma cena some enquanto a outra aparece) não é troca: é o que mais denuncia edição automática.
- A troca devolve o instante do pico: é ali que vai o som dela.

## Câmera

- `S.tremor(0, T.fim, 0.4 a 0.6)`: mão leve no filme inteiro. 0,8 a 1 só em vídeo de energia.
- `S.deriva("#cN-in", ini, fim, { escala: 1.03 a 1.07, y: -10 a -20 })` em toda cena, cobrindo até o fim da troca.
- `S.empurrao(t)`: zoom curto de ênfase, no máximo um por frase. Zoom em todo corte é cara de I.A.
- `S.impacto(t)`: tranco quando algo bate. O jeito `"bate"` já chama.

## Luz, textura e grão

- `var luz = S.luz(0, T.fim)` e `luz.clarao(S.tl, t, { pico: 0.3 a 0.45 })` só nas viradas grandes (uma ou duas).
- `S.grao(0, T.fim, 0.05 a 0.08)`: grão leve tira o liso digital. Estilo calmo: 0,04.
- `S.textura("#cartao")` em todo cartão chapado.
- `S.brilho("#palavra", t)`: uma palavra por vídeo, no máximo. Brilho em tudo é cara de I.A.

## Som

O MotionMaker sintetiza os próprios sons, por código: sem banco de terceiros, sem licença, sem crédito. Cada som tem
variações, e o `sons.mjs` troca a variação quando o mesmo som se repete.

`node <skill>/scripts/sons.mjs lista` mostra os sons e o volume de partida:

| Som | Para |
|---|---|
| `sopro`, `sopro-curto` | troca de cena, elemento que atravessa, entrada rápida |
| `chicote` | chicote, câmera que corre |
| `estalo` | item de lista, ícone, selo |
| `toque` | cartão que pousa, frase que sobe |
| `clique` | cursor, botão |
| `tique` | número que conta, palavra-chave |
| `batida`, `grave` | palavra que bate, número grande, logo |
| `subida` | antes da revelação (acaba no instante pedido) |
| `brilho` | algo que acende, resultado (uma vez) |
| `notificacao` | mensagem que chega |
| `digitacao` | texto digitado (passe `dur`) |
| `picote` | glitch |

Como pôr:
1. Na tabela `SONS`, um item por movimento: `{ som: "batida", em: "chave + 0.26" }`. `em` é o instante do **pico do
   movimento** (onde ele bate ou passa mais rápido), não o começo. Para entrada com `"bate"`, o pico é o começo mais
   uns 85% da duração; para `S.troca`, use o instante que ela devolve; para a cascata, os instantes que `S.cascata`
   devolve.
2. `vol` opcional (o padrão de cada som já está equilibrado); `dur` muda a duração de `digitacao` e `subida`.
3. `node <skill>/scripts/sons.mjs colocar <projeto>`: gera os arquivos em `assets/sons/` e escreve os `<audio>` com o
   pico no instante pedido. Rode de novo sempre que mudar `T` ou `SONS`.

Regras: um som por movimento, nunca dois sons iguais em seguida no mesmo volume; nada de som em movimento que a pessoa
não vê; o vídeo inteiro com som fica entre -15 e -13 LUFS (o `render.mjs` acerta em -14).

## Música

Só com arquivo da pessoa, com direito de uso (comprado, livre de direitos, ou dela). Copie para `assets/` e acrescente
`{ som: "musica", arquivo: "assets/musica.mp3", vol: 0.3 }` em `SONS` (com `de` e `ate` opcionais). Ela entra e sai
suave sozinha. Com música, baixe os efeitos uns 20%. Sem música, os efeitos seguram o vídeo: não invente uma.

## Narração (quando ela tem a gravação)

O MotionMaker não gera voz. Se ela gravar a própria voz (celular serve, lugar quieto):
1. Copie para `assets/voz.mp3` e acrescente `<audio id="voz" src="assets/voz.mp3" data-start="0" data-volume="1">` no
   bloco de sons, fora das marcas `sons:`.
2. Ouça os tempos com ela ou peça que diga a frase de cada cena; preencha `T` com o início de cada frase.
3. Cada cena começa na palavra que a nomeia; o texto de tela não repete a fala, resume.
4. Com voz, os efeitos ficam uns 20% mais baixos e longe das palavras.
