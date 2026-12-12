# A régua

Nada chega à pessoa sem passar por aqui: nem a prancha de uma cena, nem o vídeo final. Você olha primeiro; o que não
passa, você corrige antes de mostrar. Teste fraco não vai como entrega: vai como teste, dizendo o que falta.

## Antes do primeiro quadro

- **Movimento com peso:** acelera, freia, antecipa e continua. Curvas assimétricas (as do `Estudio`).
- **Luz com um ponto focal:** o olho sabe para onde ir em cada quadro.
- **Câmera sempre andando:** deriva em toda cena, tremor leve no filme.
- **Um som em cada movimento.**

## Na prancha de cada cena (olhe a imagem)

1. O texto está inteiro, sem corte, sem encostar na borda, dentro da área segura.
2. Nada de texto em cima de texto, nem texto sobre parte da imagem que atrapalha a leitura.
3. Um elemento manda no quadro; a palavra-chave se destaca pela cor ou pelo tamanho.
4. Acento, pontuação e grafia certos. Sem travessão, sem emoji.
5. Contraste: o texto se lê de longe, no celular, com o brilho baixo.
6. As cores e a fonte são as da marca (ou a paleta escolhida). Uma cor de destaque só.
7. O primeiro quadro do vídeo já mostra algo (é a capa no celular).
8. Nenhum quadro de troca é tela vazia: a cena que entra já tem conteúdo.
9. O assunto ocupa o quadro: a peça principal da cena (cartão, celular, número, ícone) tem pelo menos um terço da
   altura da tela. Cartão pequeno com metade da tela vazia é slide; aumente, aproxime a câmera ou ponha um grafismo.
10. Letra de 28 px é o piso, não o padrão: texto que a pessoa precisa ler (dentro de celular, cartão ou tela desenhada
    também) fica em 34 px ou mais; 28 px só para rótulo.

## Cara de I.A. (procure e tire)

**No visual:** dourado sobre preto; serifa fina ou itálica sobre creme; degradê genérico sem relação com a marca;
cartão branco com sombra; ícone genérico ou emoji; tudo centralizado; brilho em tudo; mais de uma cor gritando.

**No movimento:** aceleração simétrica igual em tudo; todo elemento entrando do mesmo jeito; movimento rápido sem
borrão; quadro parado esperando; transição que é só fusão; a mesma troca três vezes; zoom em todo corte; câmera
perfeitamente parada; corte que joga o olho para o outro lado do quadro sem motivo.

**No som:** silêncio onde algo se move; o mesmo efeito repetido igual; som fora do tempo do movimento.

**No texto:** título em dois tempos ("Três promessas. Três telas."); trio no ritmo; "não é X, é Y"; frase de efeito
no fim; exclamação de empolgação; número inventado; promessa que a pessoa não fez.

## No vídeo final (o `render.mjs` mede; você olha)

| Item | Régua | Onde ver |
|---|---|---|
| Check do motor | zero erro | saída do `render.mjs`, passo 1 |
| Tempo parado | até 15% do vídeo; nenhum trecho parado de mais de 1,2 s fora do fecho | relatório |
| Volume | -14 LUFS (entre -15 e -13), pico até -1 dB | relatório |
| Folha de quadros | os 10 itens da prancha, quadro a quadro | `conferencia/folha.jpg` |
| Texto | sem travessão, sem emoji | relatório |
| Duração | a do roteiro, mais ou menos 1 s | relatório |

Se o relatório acusar tempo parado: dê deriva à cena, ponha um acontecimento (um número que conta, um traço que se
desenha, um cartão que pousa) ou encurte a cena. Se a folha mostrar defeito, corrija a cena e renderize de novo.
Só depois disso abra o vídeo para ela.

## Quando falta algo que só ela tem

Se o vídeo depende de algo que ela não mandou (a logo em boa resolução, o número real, a frase da chamada), entregue
com o que tem e diga numa linha o que melhoraria com o material dela. Não invente o que falta.
