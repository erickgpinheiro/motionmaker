# A régua e a autoconferência

Nada chega à pessoa sem passar por aqui: nem a prancha de uma cena, nem o vídeo final. Você olha primeiro, como o
diretor que vai assinar o vídeo; o que reprova, você refaz antes de mostrar. Teste fraco não vai como entrega: vai como
teste, dizendo o que falta.

## A lista de reprovação

Olhe cada quadro da prancha ou da folha e procure estes nove sinais. Um quadro com qualquer um deles **reprova a cena**,
e a cena é refeita (outro enquadramento, outra escala, o objeto no lugar do cartão), não remendada.

1. **Cartão no vazio.** A peça principal tem menos de 650 px de largura (quatro cartões de 320 px lado a lado contam
   como cartão pequeno: um por vez, grande, ou o leque por cima do objeto), mais de 40% do quadro é área lisa sem
   objeto nem texto (fora de um respiro de cor feito de propósito), ou o terço de cima da tela fica vazio.
2. **Legenda de canto.** O título tem menos de 96 px, texto de leitura menos de 40 px, ou o texto fica no mesmo lugar e
   na mesma escala em todas as cenas.
3. **Negócio sem objeto.** Em menos da metade dos quadros da folha aparece o objeto, o lugar ou o resultado do negócio.
4. **Fundo de modelo.** Fundo escuro liso com brilho redondo e pontos, sem a matéria do palco.
5. **Planta repetida.** Duas cenas seguidas com o mesmo enquadramento e o mesmo lugar do texto; a técnica principal
   aparece em menos da metade do tempo.
6. **Fecho de modelo.** O fecho serviria a outro negócio: nome numa bolinha ou pílula, uma linha e "link abaixo" com
   seta.
7. **Texto quebrado.** Corte, encosto na borda, fora da área segura, texto sobre texto, acento ou grafia errada,
   travessão, emoji.
8. **Cara de I.A.** No visual: dourado sobre preto, serifa fina ou itálica sobre creme, degradê genérico, cartão branco
   com sombra, ícone genérico como assunto, brilho em tudo, mais de uma cor gritando. No texto: título em dois tempos,
   trio no ritmo, "não é X, é Y", frase de efeito no fim, exclamação de empolgação, número inventado, promessa que ela
   não fez.
9. **Contraste.** O texto não se lê de longe, no celular, com o brilho baixo.

Também na prancha: o primeiro quadro do vídeo já mostra o palco, o objeto e **o gancho escrito**, grande (é a capa no
celular e a miniatura no perfil), e nenhum quadro de troca é tela vazia. A carta ou o número da contagem tem matéria
(papel, filete, sombra), nunca um retângulo liso. A chamada mostra o objeto que guarda, não só a caixa de comentário.

## As medidas (o `render.mjs` mede, você confere)

| Item | Régua |
|---|---|
| Check do motor | zero erro; aviso de área segura e de sobreposição resolvido |
| Tempo parado | até 2% do vídeo; nenhum trecho parado de 0,5 s ou mais fora do fecho |
| Ritmo | alguma coisa grande nova a cada 0,6 a 1 s; maior intervalo sem acontecimento até 1 s, fora o último segundo (pulso, anel, respira e brilho não contam: o medidor só vê mudança que cobre boa parte de um sexto da tela) |
| Topo | o terço de cima da tela com no máximo 70% só de fundo em todo quadro da folha |
| Área lisa | nenhum quadro da folha com mais de 40% liso (fora do respiro de propósito) |
| Letra | nenhum texto de leitura abaixo de 40 px (o relatório lista os tamanhos achados) |
| Volume | -14 LUFS (entre -15 e -13), pico verdadeiro até -1 dBTP |
| Texto | sem travessão, sem emoji, sem fecho de modelo |
| Duração | a do roteiro, mais ou menos 1 s |
| Quadro 0 | o palco, o objeto e o gancho escrito (título grande) já estão lá: é a capa no celular e a miniatura. No laço também: o título fica até o fim e o último quadro volta a ele. Só legenda falada e linhas de apoio entram depois |
| Laço | último quadro igual ao quadro 0 (até 3 na média e 8 na pior parte da tela); conferido quando o projeto usa `S.trava`, `S.volta` ou `S.ciclo`, ou com `--laco` |
| Cena vazia | nenhuma cena que começa só com o fundo depois de um corte |
| Clarão | nenhum corte seco entre claro e escuro, nenhum 1 ou 2 quadros piscando |
| Tela final | com narração, pelo menos 1,5 s de tela depois da última palavra (lê o `assets/fala.js`; o relatório sugere a duração) |
| Cópia leve | abaixo de 15 MB |

O `render.mjs` entrega três arquivos: `<nome>.mp4` (o inteiro), `<nome>-leve.mp4` (abaixo de 15 MB, para mandar no
WhatsApp e postar pelo celular) e `<nome>-capa.jpg` (o quadro de 0,2 s). Vídeo com gente filmada: `--gente`. Mudou só o
fim (volume, leve, conferência): `--reaproveitar` não renderiza de novo. Para conferir um vídeo pronto sem renderizar:
`node <skill>/scripts/conferir.mjs <video.mp4> --projeto <pasta>` (`--laco` se for laço).

Qualquer medida fora da régua: o relatório termina com **Abaixo da régua** e a lista do que corrigir. A medida avisa e
aponta onde; quem decide é você, olhando o vídeo e o material dela (material bruto às vezes não chega lá: corrija o
que der e diga numa linha o que ficou). Ela nunca trava a entrega. O relatório diz o instante de cada alerta. Tempo parado ou intervalo longo: ponha ali um acontecimento da grade (um
objeto que pousa, uma palavra que bate, a câmera que muda de direção) ou encurte o trecho. Área lisa: aproxime a câmera,
aumente o objeto ou ponha o palco no lugar do vazio.

## A autoconferência (obrigatória antes de entregar)

Depois de cada render final:

1. Leia a imagem `conferencia/folha.jpg` (16 quadros do vídeo inteiro) e a `conferencia/ritmo.jpg` (4 quadros por
   segundo).
2. Escreva `conferencia/AUTOCONFERENCIA.md`, uma linha por quadro da folha, com o instante e, para os nove itens da
   lista, "passa" ou o número do item que reprova. Embaixo, as medidas do relatório e se cada uma passa.
3. Qualquer reprovação: refaça a cena, renderize de novo e escreva a autoconferência de novo.

A entrega está pronta quando a última autoconferência tem os 16 quadros em "passa" e todas as medidas dentro da régua.
Se algo depende de material que só ela tem (o número real, a foto do produto, a logo em boa resolução), entregue com o
que tem e diga numa linha o que melhoraria com o material dela.
