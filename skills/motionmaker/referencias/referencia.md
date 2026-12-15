# Vídeo de referência: da ficha às decisões de montagem

Quando ela traz um vídeo que gostaria de usar como base, o trabalho é pegar o jeito dele (ritmo, texto, cor, troca,
abertura, fim) e montar o vídeo dela com os blocos desta skill. Nunca a arte, a música, o personagem, a logo ou a frase
de quem fez. O script só mede; quem lê o estilo e decide é você.

## 1. A pergunta, em duas partes

Uma vez só, no começo (veja o `SKILL.md`), e opcional:
1. "Tem algum vídeo que você gostaria de usar como referência? Pode mandar o arquivo ou o link. Se não tiver, sigo
   direto."
2. Se mandar: "O que você mais gostou nele?" (o ritmo, o texto na tela, as cores, as trocas, o jeito de abrir, o fim).

Se ela não souber dizer, meça o vídeo (passo 2), olhe as pranchas e aponte 2 ou 3 coisas marcantes, concretas, do
que se vê ("o texto entra batendo no meio da tela a cada batida", "corta a cada meio segundo", "só creme e vermelho, com
muito espaço vazio"), e pergunte qual delas ela quer no vídeo dela. "Todas" vale; "não sei" também: aí você escolhe a
mais forte e diz qual.

O que ela gostou **manda**: é o traço que a ficha leva à risca. O resto da referência só entra se não brigar com a
direção (`direcao.md`) e com a régua (`regua.md`). Copiar tudo dá um vídeo que parece imitação e não serve ao negócio
dela.

## 2. Medir

```
node <skill>/scripts/referencia.mjs <arquivo ou link> --projeto <pasta do projeto>
```
(Sem projeto ainda: sem `--projeto`, grava em `~/MotionMaker/_referencias/<nome>/`.) Sai na pasta `referencia/`:
- `abertura.jpg`: 8 quadros dos 2 primeiros segundos (o gancho e como o primeiro texto entra).
- `folha.jpg`: 16 quadros espalhados pelo vídeo inteiro (a estrutura).
- `planos.jpg`: o meio de cada plano, quando há cortes (a variedade de enquadramento).
- `MEDIDAS.md` e `medidas.json`: cortes, plano mediano, mudanças dentro do plano por segundo, trechos quase parados e
  as cores mais presentes com o brilho e a saturação médios. Os tempos estão escritos no pé de cada quadro.

Aceita mp4, mov, webm, mkv e gif, de qualquer tamanho, com ou sem som; vídeo longo é medido nos primeiros 180 s
(`--de` e `--ate` para outro trecho). Link de Instagram, TikTok ou YouTube só baixa se a máquina tiver o `yt-dlp`.

**Se o script sair com código 2**, ele já diz o motivo e o caminho manual. Siga assim, sem insistir no script:
- peça o arquivo (salvar o vídeo no celular, ou gravar a tela enquanto ele toca, e arrastar para a conversa) e rode de
  novo;
- sem arquivo, peça 2 a 4 capturas de tela dos momentos que ela mais gostou e a descrição em palavras, e escreva a
  ficha com isso, marcando como "suposição" o que você não viu (ritmo, por exemplo);
- se nem isso vier, siga pelas receitas e diga a ela que o estilo sai da direção, não da referência.

## 3. Ler as pranchas

Nesta ordem, com o `MEDIDAS.md` aberto ao lado:
1. `abertura.jpg`: o que está no quadro 0 (texto, objeto, rosto)? Em quanto tempo o primeiro texto está inteiro?
2. `folha.jpg`: quantas "telas" diferentes há no vídeo? O texto mora onde (meio, topo, sobre o objeto)? Tamanho em
   relação à largura (um terço, metade, a tela toda)? Letra grossa ou fina, condensada ou larga, caixa alta ou não?
   Fundo liso, foto, filmagem ou desenho?
3. `planos.jpg`: os planos mudam de enquadramento ou é um palco só?

As medidas são de máquina: um flash, um zoom rápido ou um texto grande podem contar como corte, e uma troca suave pode
não contar. Quando a medida e a folha discordam, vale a folha.

## 4. A ficha

Escreva `referencia/FICHA.md`, curta, com o que se vê e o número medido ao lado:

```
# Ficha da referência
Numa frase: <o estilo em uma linha, do jeito que ela falaria>
Ela gostou de: <o traço que manda>; <outro, se houver>

Ritmo: <plano mediano s, cortes por segundo, mudanças por segundo; onde acelera e onde respira>
Texto: <onde mora, tamanho, letra, caixa, cor, como entra e como sai>
Cor e luz: <2 ou 3 cores com o papel de cada uma; claro ou escuro; saturado ou neutro>
Movimento e câmera: <parada, deriva lenta, tremida, zoom, travelling>
Trocas: <corte seco, chicote, zoom, flash, a forma que continua>
Abertura: <o que está no quadro 0 e o que acontece no primeiro segundo>
Fim: <chamada, laço, logo, contagem>
Só filmando: <o que é gravação de verdade e não se faz em código; vira palco desenhado ou fica de fora>
Não vem: <a arte, o personagem, a música, as frases e a logo de quem fez>
```

## 5. Da ficha à montagem

Traço da ficha, e o bloco ou a decisão da skill que faz aquilo (os blocos estão em `biblioteca.md`, as técnicas em
`tecnicas.md`, as trocas e a câmera em `montagem.md`):

| Na referência | Na montagem |
|---|---|
| Plano mediano abaixo de 0,6 s | trocas `corte` e `chicote` na batida, trilha de 120 a 128 bpm, `sons.mjs grade` com um acontecimento por batida |
| Plano de 1 a 2 s | `S.troca` com `empurra` ou `zoom` a cada assunto, `corte` dentro do mesmo assunto |
| Poucos cortes e muitas mudanças dentro do plano | um palco só, com `S.deriva` em toda cena; o ritmo vem de `S.cascata`, `S.desfile`, `S.contador` e `S.chicote` entre itens |
| Texto que se digita | `S.digita` |
| Texto palavra por palavra | `S.palavras` ou `E.splitText` |
| Texto que bate e treme a tela | `S.chega` com o jeito `"bate"` (já chama `S.impacto`) |
| Texto que aparece por uma janela ou máscara | `E.textoJanela`, `E.mascara` |
| Texto gigante, de cartaz | título de cartaz com fonte condensada (`fonte.mjs`), uma ideia por tela |
| Câmera parada e limpa | `S.tremor` em 0 e só `S.deriva` leve (escala 1,03) |
| Câmera de mão, energia | `S.tremor` de 0,8 a 1 e `S.empurrao` nas palavras fortes |
| Recuo que revela o lugar | `E.pullback`; profundidade com `E.parallax` |
| Flash na virada | `S.luz(...)` com `.clarao` na troca |
| Forma que continua na cena seguinte | `E.matchCut`, `E.morfo`, `E.mergulho` |
| Tela de cor com uma frase | `S.respiro` |
| Vídeo que recomeça sem emenda | laço da receita 1: `S.guarda`, `S.volta`, `S.trava` |
| Lista que sai de um lugar | `S.pasta` (ou o objeto do negócio dela) com `S.desfile`, `S.leque`, `S.recolhe` |

Cores: se ela tem marca, a marca manda e a referência dá só a proporção (fundo claro ou escuro, quanto de cor de
destaque, saturado ou neutro). Sem marca, as cores medidas viram ponto de partida em `marca.mjs cores`, ajustadas para
caber no negócio dela (`marca.md`), nunca a paleta idêntica.

Referência calma (pouco corte, muita pausa): troque a pausa por movimento lento (`S.respira`, `S.deriva`, `S.ciclo`).
A régua de parado e de ritmo vale igual: a referência muda o estilo, não a régua.

## 6. Conferir contra a referência

Depois da prancha das cenas (`prancha.mjs --todas`), ponha a `folha.jpg` da referência ao lado e confira só o que ela
gostou: se o traço que manda está lá, de verdade, no tempo e no tamanho certos. Diga a ela em duas linhas o que foi
tirado da referência e o que é dela ("o texto batendo na batida veio do vídeo que você mandou; as cores e o pote são da
sua marca").
