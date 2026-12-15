# Receitas: o vídeo inteiro, do quadro 0 ao último

As técnicas (`tecnicas.md`) são peças; a receita é a ordem delas num formato que já deu certo. Use uma receita quando o
pedido cair num destes formatos. A direção (`direcao.md`) continua valendo: o objeto, o palco e a ideia visual são do
negócio dela; a receita só dá a ordem, os tempos e os blocos.

| Receita | Quando | Duração |
|---|---|---|
| 1. Reel de lançamento | ela entrega algo pelo direct ou pela página (material, guia, lista, cardápio, catálogo, aula) e quer comentário | 16 a 24 s sem narração; narrado, o tempo da fala |
| 2. Narrado com a pessoa | ela gravou a própria fala (ou tem um avatar dela em vídeo) e quer o motion em volta | 30 a 60 s |

As duas se juntam: o Reel de lançamento narrado por ela é a receita 2 por baixo e a 1 por cima.

## 1. Reel de lançamento (a pasta, a lista, a prova, a chamada e o laço)

O vídeo promete no começo ("e eu te mando no final"), mostra o que tem dentro, prova que funciona, pede a palavra no
comentário e emenda no começo: quem assiste até o fim vê o quadro 0 de novo e assiste outra vez.

**Padrões que mudam** (o resto do `roteiro.md` vale): laço sempre; a chamada é "comenta PALAVRA"; o objeto que guarda é
o do negócio (caixa da loja, sacola, envelope, gaveta, marmita) e a pasta só para produto digital. Duração: sem
narração, 16 a 24 s (o tempo de cada coisa é o de ler, não mais); narrado, o tempo da fala (receita 2 por baixo).

**Ritmo: alguma coisa nova a cada 0,6 a 1 s.** O Reel que serve de régua troca a legenda a cada 0,4 s e o cartão a
cada 1 s. Sem narração, quem faz esse papel é a coisa grande que muda: um cartão que chega, uma faixa que entra no
cartão, uma pílula riscada, uma troca de cena. Movimento pequeno (pulso, anel, respira, brilho) é acabamento e **não
conta**: o medidor do `render.mjs` só vê mudança que cobre boa parte de um sexto da tela, e reprova intervalo acima de
1 s e tempo parado acima de 2%. Monte a grade antes: escreva em `T` um instante a cada 0,6 a 1 s, do 0 ao fim, e
ponha um acontecimento grande em cada um.

| Batida | Tempo (sem narração) | O que acontece | Blocos | Sons |
|---|---|---|---|---|
| 0. Quadro 0 | 0 | o palco, o objeto fechado e **o gancho já escrito** em cima (título grande, 120 px ou mais). É a miniatura do Reel no feed e o último quadro volta a ele | `S.pasta`, `S.guarda`, `S.ciclo` na câmera | |
| 1. Promessa | 0,3 a 0,9 s | a segunda linha se digita embaixo do gancho: a promessa de entregar no fim | `S.digita` só na linha 2 | `digitacao` com `dur` |
| 2. O que tem dentro | 0,9 s a uns 5 s | o objeto abre e sai **um cartão grande por vez** para o meio da tela (a largura útil, o nome do item em 72 px ou mais, o número grande); na metade da vez entra a faixa com o detalhe; quando o próximo sai, ele encolhe para a pilha em leque por cima do objeto, que pula | `P.abre`, `S.desfile` com `detalhe` e `aoPousar: P.pula`, `P.fecha` | `pasta-abre`, `papel` em cada cartão, `estalo` na faixa, `pulo` na pilha |
| 3. O que sai (se couber) | 1,5 a 2 s | o jeito antigo em pílulas grandes no meio da tela, riscadas uma a uma | `S.cascata`, `S.risca`, `S.sai` | `estalo` na entrada, `virada` por risco |
| 4. Prova | 2,5 a 3,5 s | a parede de exemplos (as telas ou fotos dela) entra do meio para fora, as melhores acendem, escurece e a frase entra | `S.parede`, `S.entra`, `S.deriva` | `subida` até o `acende`, `conquista`, `carimbo` na frase |
| 5. Guarda | 1,2 s | a pilha volta para dentro do objeto, que pula a cada cartão e fecha | `P.abre`, `S.recolhe` com `de: D.pilha` e `aoChegar: P.pula`, `P.fecha` | `papel`, `pulo` em cada chegada, `pasta-fecha` |
| 6. Chamada | 4 a 5 s | **o objeto segue em cena** embaixo; em cima, a pergunta da cena (o topo nunca fica vazio); a caixa de comentário com a palavra grande, o envio, o direct chegando; depois do visto, um cartão sai do objeto e voa para o direct (o que ela recebe) | `S.pasta` da cena 3, `S.comenta`, `S.arco` do cartão, `S.deriva` | `sopro-curto`, `tecla` por letra, `mensagem` por balão, `check`, `papel` no voo |
| 7. Laço | último 1,5 s | de volta ao palco do quadro 0 (com o gancho escrito), a contagem 3, 2, 1 em carta com matéria; o 1 se desfaz no último quadro | `S.troca` para a cena 1, `S.volta`, `S.contagem` com `material: "carta"`, `S.trava` | `virada` por número, `pulo` no 1 |

Regras do formato:
- **O gancho está escrito no quadro 0.** O laço não impede: o título fica na tela do começo ao fim da cena 1, e o fim
  volta a ela com ele. Só a linha 2 (a promessa) entra depois e sai antes da guarda.
- **A promessa e a chamada falam da mesma coisa.** O que sai do objeto na batida 2 é o que ela manda no direct na
  batida 6. A palavra é curta, em maiúsculas e sem acento.
- **Os cartões são o conteúdo de verdade e são grandes**: um por vez, ocupando a largura útil (uns 740 px), o nome do
  item em 72 px ou mais, o detalhe em 40 px ou mais, a cor de apoio da marca com borda e sombra de papel. Quatro
  cartões pequenos lado a lado (320 px) reprovam: viram etiqueta e deixam o meio da tela vazio.
- **Nada de topo vazio.** Em toda cena o terço de cima tem o título, a pergunta da cena ou o objeto; o medidor acusa o
  terço de cima com mais de 70% só de fundo.
- **O laço só fecha se o fim voltar ao quadro 0.** A contagem acontece em cima do palco da cena 1, já de volta ao
  repouso. A carta da contagem leva papel, filete na cor da marca e sombra (o `material: "carta"` já desenha); um
  retângulo branco liso reprova.
- **Prova honesta.** A parede usa o que ela já fez (telas, fotos, prints dela); sem material, a parede mostra o próprio
  conteúdo dos cartões em variações, nunca resultado inventado.
- **A câmera nunca para.** `S.ciclo` na cena 1 com período de uns 4 a 6 s (nunca o vídeo inteiro: uma volta só em 20 s
  fica parada nos extremos e o medidor conta como tempo parado) e `S.deriva` em toda outra cena, da entrada à saída.

Esqueleto (os instantes são a grade sem narração; com narração, `S.t` da palavra). É um ponto de partida, não um molde:
adapte ao material que ela tem (três itens ou seis, foto no lugar do cartão, sem pílulas, sem parede), mantendo o
ritmo da grade, o gancho no quadro 0, o cartão grande e o objeto na chamada.

```js
// a grade: um acontecimento grande a cada 0,6 a 1 s
var T = { linha2: 0.15, abre: 0.4, itens: [0.45, 1.45, 2.45, 3.45], ate: 4.45, pilulas: 4.7, nunca1: 5.2, nunca2: 5.7,
  prova: 6.3, acende: 6.6, frase: 7.3, guarda: 9.0, chamada: 10.4, voo: 0, volta: 0 };
// o acende da parede vem depois da última tela entrar (início da parede + n x passo + 0,1), senão as opacidades brigam
var S = Estudio.iniciar({ fps: 30 });
S.cenas(["#c1", "#c2", "#c3"]);
S.esconder(["#linha2", "#p1", "#p2", "#frase", "#envio"]);   // o #gancho NÃO se esconde: está no quadro 0
var P = S.pasta("#pasta-tras", "#pasta-frente");
S.guarda(P.camadas, ["x", "y", "scale", "rotationX", "opacity"]);
S.ciclo("#c1-in", { periodo: 4.8, escala: 0.012, y: 10, origem: "50% 50%" });

S.digita("#linha2", T.linha2);
P.abre(T.abre - 0.1);
// os cartões #k0 a #k3 estão TODOS no mesmo lugar do HTML (o meio da tela, largura útil), entre as camadas da pasta
var D = S.desfile(["#k0", "#k1", "#k2", "#k3"], P.boca, T.itens, { ate: T.ate, detalhe: ".detalhe", aoPousar: function (t) { P.pula(t); } });
P.fecha(T.ate + 0.3);
S.cascata(["#p1", "#p2"], T.pilulas, { passo: 0.2 });
S.risca("#p1", T.nunca1); S.risca("#p2", T.nunca2);
S.sai(["#p1", "#p2"], T.prova - 0.3, "escada");

S.troca("#c1", "#c2", T.prova, "chicote");
S.deriva("#c2-in", T.prova, T.guarda, { escala: 1.06, y: -20 });
// a parede começa 0,3 s antes da troca: a cena entra já cheia (parede vazia na troca é área lisa e topo vazio)
S.parede("#c2-in", T.prova - 0.3, { n: 24, colunas: 5, passo: 0.02, acesas: [6, 8, 12], acende: T.acende, escurece: T.frase });
S.entra("#frase", T.frase + 0.1, "bate");
S.troca("#c2", "#c1", T.guarda - 0.3, "zoom");

P.abre(T.guarda - 0.05);
var ch = S.recolhe(["#k0", "#k1", "#k2", "#k3"], P.boca, T.guarda, { de: D.pilha, passo: 0.14, aoChegar: function (t) { P.pula(t); } });
P.fecha(ch[ch.length - 1] + 0.1);
S.sai("#linha2", ch[ch.length - 1]);

S.troca("#c1", "#c3", T.chamada, "empurra");
var P3 = S.pasta("#c3-tras", "#c3-frente");                  // o objeto segue em cena na chamada
S.deriva("#c3-in", T.chamada, S.DUR, { escala: 1.05, y: -16 });
var cm = S.comenta("#c3-in", T.chamada + 0.1, { palavra: "LISTA", recebe: ["Te mandei a lista", "Começa pelo 1"] });
T.voo = cm.visto + 0.45;                                       // o que ela recebe sai do objeto e voa para o direct
P3.abre(T.voo - 0.05);
S.mostrar("#envio", T.voo);
S.arco("#envio", T.voo, 0.55, { x: 0, y: 0, s: 0.2, r: -10 }, { x: 0, y: -560, s: 0.55, r: 6 }, { altura: 60 });
P3.fecha(T.voo + 0.3);
// a última linha do direct fica 0,5 s + 0,3 s por palavra (o check cobra)
T.volta = Math.max(T.voo + 0.75, cm.mensagem + 0.32 + 0.5 + 0.3 * 3);
S.troca("#c3", "#c1", T.volta, "zoom");
S.volta(T.volta + 0.1);
S.contagem("#c1-in", { material: "carta", de: 3, passo: 0.5 });   // o data-duration é T.volta + 0,3 + 1,5
S.trava();
S.fim();
```

Antes do render: passe os instantes que os blocos devolvem (`D.entradas`, `D.detalhes`, `D.pousos`, `ch`, `cm`, os da
contagem) para `T` e para a tabela `SONS` (`montagem.md`, Som; a conta do `S.comenta` está em `biblioteca.md`). O
`render.mjs` vê o `S.trava` e confere a emenda sozinho; laço que não emenda volta com o tamanho da diferença. O
`data-duration` sai da conta: `T.volta + 0,3 + 1,5` (a contagem termina no último quadro).

Cuidados: título e cartões não dividem a mesma faixa; dois acontecimentos grandes não caem no mesmo instante (um por
vez, espaçados); a prova não passa de 3,5 s sem narração; o último item não fica embaixo da chamada.

- **Área segura.** Todo texto (título, cartões, pílulas, frase da prova, balões) fica entre y 288 e 1248 e entre x 120
  e 888; abaixo de y 840 o limite da direita cai para 780 (a coluna de botões do TikTok). Deixe uns 12 px de folga
  dessas linhas (x 132 a 876, ou 768 abaixo de 840): a câmera em `S.ciclo` aumenta o quadro e o check acusa o texto
  que encosta no limite. O objeto que guarda pode passar disso, o texto não. Na tela de 1080 x 1920 o palco da cena 1
  fica, de cima para baixo: gancho (y 300, 120 a 140 px) e promessa (logo abaixo, 48 a 56 px), cartão grande (y 600 a
  1100, x 160 a 920, texto dentro de x 210 a 870; o detalhe do cartão acima de y 840 ou dentro de x 780), pílulas no
  lugar do cartão (y 640 a 900), objeto (y 1230 em diante, passa da borda de baixo). A pilha em leque fica na boca do
  objeto. A `.parede` de fundo que sobra da tela leva `data-layout-allow-overflow`.
- **O cartão desenhado.** `.cartao` com `width: 760px; min-height: 460px`, a cor de apoio, `border` de 6 px um tom
  acima, `box-shadow` de papel (uma sombra curta e escura embaixo e uma longa e suave), um número grande da fonte do
  título no canto e o `.detalhe` como faixa na cor de destaque com o texto escuro (40 px ou mais). Na pilha ele aparece
  a 34%: o desenho tem de se reconhecer pequeno (cor e número), não só pelo texto.
- **Na cena da prova a parede é o fundo.** O `S.parede` entra como primeiro filho da cena: um fundo opaco de tela
  cheia escrito no HTML dessa cena cobre a parede inteira (só as acesas aparecem). A cor de fundo vai no próprio
  `#c2-in` (`style="background: ..."`).
- **A cena 3 tem o próprio objeto** (`#c3-tras`, `#c3-frente`, o mesmo desenho na boca de baixo da tela) e o `#envio`
  (um cartão igual aos da cena 1, entre as duas camadas, no lugar da boca). A pergunta da cena (`Quer os 4 passos?`)
  fica no topo, y 300, no tamanho do gancho.
- **Voltar à cena 1 é normal** (prova para a guarda e chamada para a contagem): o `S.troca` zera na cena que entra o
  que a troca de saída deixou nela. Nunca use `gsap.set` numa cena que ainda vai entrar; mexa nela só pela linha do
  tempo.
- **O check avisa `line_unread` do "1" da contagem.** É o último texto do vídeo e dura meio segundo de propósito (o
  laço). Esse aviso é esperado; qualquer outro `line_unread` não é.

## 2. Narrado (a fala dela manda no vídeo)

A fala manda no vídeo: cada coisa entra na palavra que a nomeia, a legenda acompanha palavra por palavra e a câmera
troca entre ela de perto e ela dividindo a tela com o motion. Nada é escrito em segundos à mão.

**Qual caminho.** Pelo material que ela mandou, sem perguntar:

| Ela mandou | Caminho | Tempo de máquina |
|---|---|---|
| Vídeo dela falando, pedindo "legenda e uns motions" (ou sem dizer) | **2a. O vídeo dela inteiro**, motion e legenda por cima (o padrão) | minutos |
| Vídeo dela e pediu "ela dentro do cenário", "sem fundo", "meio a meio" | **2b. Recortada**, a tabela de enquadramentos abaixo | uns 20 s por segundo de vídeo sem placa de vídeo (38 s levaram 12 min) |
| Só o áudio, sem vídeo dela | **2c. Só a voz**, motion em tela cheia | minutos |

No 2a, ofereça o 2b numa linha na entrega ("dá para recortar você e pôr dentro do cenário; leva uns N minutos de
máquina"), nunca como pergunta antes. Se o recorte falhar ou sair com a borda ruim (fundo mexendo, cabelo comido),
volte para o 2a com o mesmo roteiro e diga isso a ela numa linha: o vídeo sai do mesmo jeito, só sem o meio a meio.

**O que pedir a ela antes de gravar** (uma mensagem só):
- celular em pé, na altura dos olhos, do peito para cima, com um palmo de espaço acima da cabeça;
- luz de frente (janela na frente dela, nunca atrás), fundo liso e quieto;
- um segundo em silêncio antes de começar e outro depois de terminar;
- a fala inteira de uma vez; errou, repete a frase e segue (o corte é feito depois).

**A fala** é escrita com ela antes, como o roteiro (`roteiro.md`): frases curtas, uma ideia por frase, o gancho na
primeira, e cada frase dizendo o nome da coisa que vai aparecer ("o relógio", "trinta minutos", "a planilha"). É isso
que dá onde prender o motion. Se a gravação já existe, a fala é a dela; não reescreva.

| Passo | O que fazer | Onde está |
|---|---|---|
| 1. Projeto | `novo.mjs` com `--duracao` = fim da fala + 1,5 s de tela final (+ 0,4 s de folga no começo se for laço) | `SKILL.md`, etapa 1 |
| 2. Voz e tempos | áudio para `assets/voz.mp3`, `hf.mjs transcribe`, `legenda.mjs --escrever-t` com `--destaque`, `--verde`, `--ate` | `montagem.md`, Narração |
| 3. A pessoa | 2a: `pessoa.mjs medir` no vídeo dela, que entra inteiro como fundo. 2b: `pessoa.mjs recortar` (ou o vídeo dela já sem fundo) e `medir`. 2c: nada | `cenas.md`, A pessoa falando |
| 4. Os enquadramentos | a tabela abaixo, depois `P.trechos` | `cenas.md` |
| 5. O motion em volta | um objeto por palavra forte, 0,06 a 0,1 s antes dela | `tecnicas.md`, `biblioteca.md` |
| 6. Legendas | `S.legenda(null, { ate: T.chamada })`, uma chamada só | `montagem.md`, Narração |
| 7. Som | trilha uns 18 dB abaixo da voz, efeito na borda da palavra | `montagem.md`, Som |
| 8. Render | `render.mjs <projeto> --gente` (a cópia leve comprime pensando em gente filmada) | `SKILL.md`, etapa 5 |

**2a. O vídeo dela inteiro (padrão).** A gravação é o fundo do quadro inteiro, do começo ao fim (`<video>` com
`object-fit: cover`, mesma fonte da voz); o motion entra por cima e sai. O ritmo vem de três coisas: corte da fala
(seção "Cortar um trecho da gravação"), empurrão de zoom na palavra forte (escala 1 a 1,08 no vídeo, nunca mais) e o
objeto da palavra entrando na metade livre do quadro, a que não tem o rosto. Em 2 ou 3 momentos (o resultado, a prova)
o motion cobre a tela inteira por 1,5 a 3 s e volta para ela. Legenda no peito, abaixo do queixo.

**Os enquadramentos (2b).** Antes de escrever a cena, faça a tabela da fala no `ROTEIRO.md`: cada frase, o enquadramento e
o que aparece em volta. Padrão:

| Momento da fala | Enquadramento | Em volta |
|---|---|---|
| Gancho (primeira frase) | `cheio`, o rosto perto | uma palavra grande no peito, abaixo do queixo, ou o cartão que nasce da mão |
| Explicação, passos, números | `meio` (ela embaixo, o motion em cima) | o objeto da palavra, a lista, o número que conta |
| A virada ("mas", "só que", "agora") | `cheio` de novo | a palavra da virada grande, na cor de destaque |
| O resultado, a prova | o motion em tela cheia, sem ela | a parede, o antes e depois, o exemplo |
| A chamada | `cheio` ou `meio` | a chamada escrita grande, sem legenda (é o `--ate`) |

Troque de enquadramento a cada 3 a 6 s, sempre no começo de uma palavra (`S.t`), nunca no meio de uma frase curta.
Dois `meio` seguidos com o mesmo objeto em cima cansam: mude o objeto ou o lado.

**O que nunca muda:**
- **O rosto fica livre, em todo caminho e em todo quadro, inclusive o 0.** Texto, título, cartão e selo ficam fora da
  faixa do rosto (`P.faixa(enq)` dá o topo e o queixo; no 2a, `P.faixa("cheio")` mede o vídeo dela inteiro); no
  `cheio` e no 2a, o texto vai no peito ou acima da cabeça se houver um palmo livre; no `meio`, na metade de cima ou
  na costura (y 1226). O gancho escrito do quadro 0 com ela em tela cheia vai no peito, abaixo do queixo, e a
  legenda só entra quando ele sai. Confira na prancha o quadro 0 e cada entrada de texto: letra encostando no queixo
  reprova.
- **Legenda e chamada escrita nunca juntas.** Enquanto um texto grande está na tela (gancho, palavra do auge,
  chamada), a legenda some: `--ate` no começo da chamada e `S.legenda(null, { ate: ... })` com o mesmo instante.
- **A tela não repete a fala.** A legenda já diz a frase; a tela mostra a coisa (o relógio, o número, a tela do
  sistema). Uma palavra grande por vídeo, no auge.
- **A margem do Reels** com pessoa: rosto e texto entre y 300 e 1450 e fora da coluna da direita (x 960 a 1080), onde
  ficam os botões do Instagram (`cenas.md`, item 6 da pessoa recortada).
- **O fim:** pelo menos 1,5 s de tela depois da última palavra (a conferência lê o `assets/fala.js` e acusa), ou o
  laço da receita 1 se for Reel de lançamento.

**2c. Só a voz (sem vídeo dela).** O motion ocupa a tela inteira o tempo todo; os enquadramentos da tabela viram
posições da câmera sobre um palco do ramo dela (a planta da obra, a vitrine, a mesa do consultório, a tela do sistema):

| Momento da fala | A câmera | O que enche o quadro |
|---|---|---|
| Gancho | perto, num detalhe do palco | o gancho escrito grande (a régua do quadro 0) e o objeto da dor, já na tela |
| Explicação, passos | plano aberto, o palco inteiro, um elemento aceso por vez | o objeto da palavra, grande |
| Conversa, mensagem, objeção | a conversa em tela cheia | balão ou cartão de conversa com 760 px ou mais de largura, um por vez; o anterior sai ou vira miniatura na pilha |
| Número, resultado | tela cheia do número ou do antes e depois | o número com 300 px ou mais de altura |
| Chamada | plano aberto, o palco arrumado | a chamada escrita grande, sem legenda |

Regras de quadro cheio (o que mais reprova o 2c):
- **Nenhuma cena começa vazia.** O objeto principal da cena já está na tela no primeiro quadro dela (entra na troca);
  a palavra só anima o que está lá. Cena que abre só com o fundo ou só com um objeto pequeno reprova.
- **Objeto grande.** Cartão, balão, documento e tela ocupam pelo menos metade da largura útil (420 px ou mais; conversa,
  760 px). Papel ou documento sem metade vazia: preencha com as linhas do conteúdo (itens, valores, assinatura) ou
  enquadre só a parte com conteúdo.
- **Sem buraco de mais de 1 s** entre dois acontecimentos: entre uma palavra forte e a seguinte, a câmera anda, o
  objeto respira ou o próximo já entra.
- **Legenda** no terço de baixo (y 1150 a 1250), numa faixa que nenhum objeto ocupa; com conversa embaixo, ela sobe
  para logo abaixo do gancho.
- **Texto apagado** (contato antigo, item riscado) com opacidade de 70% ou mais, nunca 45%: o contraste reprova.
- **Texto dentro de selo ou carimbo** em `white-space: nowrap` e tamanho de letra que cabe; o selo cresce com o texto,
  nunca o texto passa da borda. Na prancha, confira a última cena.
- **Sem marca dela** (nem logo nem cores): o padrão de `pedido.md` ("O que faltar"), duas cores do ramo, uma de fundo
  e uma de destaque, e as fontes do motor; diga o que assumiu no bloco **Assumido** do `ROTEIRO.md`.

**Cortar um trecho da gravação.** Fala que não cabe na peça (narração de outro vídeo, "nessa categoria...", erro,
respiro longo) se tira, nunca se reescreve nem se cobre com legenda diferente. Ache os segundos na tabela que o
`legenda.mjs` imprime e rode `node <skill>/scripts/cortar.mjs assets/voz.mp3 --tirar 3.8-5.3` (vários:
`--tirar 3.8-5.3,12-13`; com o vídeo dela: `--video assets/gravacao.mp4`, cortado nos mesmos pontos). O corte encosta
nas palavras, o `transcript.json` é acertado junto (sem transcrever de novo) e os originais ficam como `-original`.
Depois rode o `legenda.mjs` de novo e acerte a duração do `<audio>` e do projeto. Confira de ouvido a emenda: frase que
ficou sem sentido pede cortar até o fim dela. Sem ffmpeg, corte num editor de áudio e transcreva de novo.

**Teto de voltas.** Se a autoconferência reprovar, corrija nesta ordem: cena vazia e objeto pequeno, buraco sem
acontecimento, texto no rosto ou passando da borda, contraste, por último aviso de área segura. Duas voltas de render;
se ainda reprovar, entregue dizendo em uma linha o que ficou abaixo da régua.

Sem nenhuma gravação, nem de voz: `narracao.md` (a voz feita na máquina) ou peça que ela grave pelo celular com a
lista acima.
