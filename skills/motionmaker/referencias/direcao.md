# Direção: o vídeo antes do roteiro

Um vídeo com cara de estúdio nasce de uma decisão de diretor, não de um modelo de tela. Antes de escrever qualquer cena,
tome as seis decisões abaixo e escreva-as no topo do `ROTEIRO.md`, na seção **Direção**. Elas valem para o vídeo
inteiro: cada cena, cada troca e o fecho saem delas.

## As seis decisões

1. **O objeto.** A coisa que o negócio vende, entrega ou transforma, no momento em que ela dá vontade: o bolo cortado
   com a calda escorrendo, o carro subindo no elevador da oficina, a chave da casa nova na mão. Serviço sem objeto
   físico usa o **lugar** ou o **resultado** (a sala pronta, a conta que cai, a fila que some). App e sistema: a tela do
   app é o objeto, em tamanho de celular de verdade, e o resultado dela no mundo (o pedido que chega, a agenda cheia).
2. **O palco.** O lugar onde o vídeo inteiro acontece, desenhado em tela cheia: a vitrine, o balcão, o telhado, a mesa,
   a rua, a tela do celular por dentro. Um palco por vídeo; a câmera anda por ele em vez de trocar de slide. O fundo é
   a matéria do palco (madeira, papel, azulejo, céu, tecido, concreto, a cor da marca chapada), com luz vinda de um lado.
3. **A ideia visual.** Uma frase com verbo que diz o que se transforma no palco do começo ao fim. "A faca corta o bolo
   e cada fatia que sai vira um sabor do cardápio." "O elevador sobe o carro e por baixo dele aparece cada peça trocada."
   **Teste da troca:** troque o nome do negócio por outro de outro ramo. Se o vídeo ainda serve, ainda não é ideia;
   volte ao objeto.
4. **A técnica principal.** Uma técnica de `referencias/tecnicas.md`, escolhida pela ideia, que ocupa pelo menos metade
   do tempo e é o que a pessoa vai lembrar. Mais duas ou três de apoio, de famílias diferentes (uma de câmera, uma de
   texto, uma de troca).
5. **A cor e a letra do negócio.** A paleta sai do objeto e do palco (o laranja do forno, o verde da folhagem, o azul do
   uniforme), ou da marca dela quando existe. Fundo claro é bem-vindo. Uma cor de destaque. Título numa fonte com
   presença, em tamanho de cartaz.
6. **O fecho do conceito.** A última imagem é a ideia completa: o palco no estado final, a marca nascida dele (o nome
   escrito no saco de pão, na placa da oficina, no visor do aparelho) e uma chamada concreta, com o que fazer e onde
   ("Encomenda pelo WhatsApp até as 20h"). O fecho é do vídeo dela e de nenhum outro.

Escreva assim no `ROTEIRO.md`:

```markdown
## Direção
- Objeto: o pão de fermentação natural saindo do forno, casca estalando
- Palco: o balcão de madeira da padaria, parede de azulejo verde ao fundo, luz da janela à esquerda
- Ideia visual: a fornada sai do forno e cada pão que pousa no balcão traz um horário de fornada
- Técnica principal: câmera em camadas (o balcão, os pães e a parede andam em velocidades diferentes)
- Apoio: texto atrás do objeto (o "6h" gigante atrás do pão), recuo de câmera no fecho, respiro de cor no preço
- Cor e letra: verde azulejo #2F6B57, creme do miolo #F3E6CF, casca #B5651D; Bricolage Grotesque 800 e Figtree
- Fecho: o pão entra no saco de papel e o nome da padaria aparece carimbado nele; "Encomenda pelo WhatsApp até as 20h"
```

## Quando o pedido é curto

Uma frase como "apresenta o meu serviço de X" já basta para dirigir: X diz o ramo, o ramo diz o objeto e o palco. Use o
que todo cliente desse ramo reconhece na hora (o lugar, a ferramenta, o resultado), escolha você, e diga a ela na
mensagem do roteiro numa linha ("Pensei no telhado da casa como palco do vídeo inteiro"). Só pergunte o que muda o
vídeo e você não tem como supor: o nome do negócio e a chamada final. Se ela disser "decide você", invente um nome
plausível e uma chamada genérica do ramo, e avise que ela troca depois.

## Desenhar o objeto sem gerar imagem

O MotionMaker não gera imagem: o objeto é desenhado em SVG e CSS, e é isso que dá a cara de ilustração de estúdio.

- **Ilustração chapada, em camadas.** Três ou quatro tons da paleta por objeto (base, sombra, luz e um detalhe),
  formas geométricas simples, contorno nenhum ou um só, grosso. Uma forma de luz e uma de sombra dão o volume.
- **Grande e sangrando.** O objeto é maior que o quadro em algum momento: passa da borda, a câmera entra nele. No
  vertical, a peça principal tem pelo menos 650 px de largura e costuma encostar numa borda.
- **Construído para a câmera.** Cada parte que vai se mexer é um elemento seu (a porta do forno, a tampa, o ponteiro,
  cada painel, cada peça de roupa), em camadas de profundidade (fundo, meio, frente) para a câmera passar entre elas.
- **Textura do material** com CSS: madeira em `repeating-linear-gradient` com veios tortos, papel com
  `feTurbulence` em baixa opacidade, azulejo em grade de gradientes, tecido em trama fina. Nada de degradê genérico.
- **Gente:** mãos, silhueta, de costas ou a meia distância, em 2D chapado. Rosto detalhado, personagem 3D e
  bonequinho de pixel ficam fora.
- **Telas de app e conversa** são desenhadas em HTML com as cores da marca, em tamanho de tela de verdade (o celular com
  pelo menos 800 px de altura no vertical), com dados que parecem de uso real.
- **Foto ou vídeo dela** (do produto, do espaço, da equipe) é o melhor palco que existe: se ela mandar, a foto vira o
  fundo em tela cheia e o desenho entra por cima. Peça uma vez, junto da marca; sem foto, desenhe.

## O que tira a cara de modelo pronto

Cada um destes tem a sua troca. Se o vídeo cair num deles, aplique a troca na cena, não um remendo:

| Sinal de modelo pronto | A troca |
|---|---|
| cartão de interface pequeno no meio da tela, com o resto vazio | o objeto ou a tela em tamanho real, passando da borda; a câmera chega perto |
| a mesma legenda pequena no alto em todas as cenas | título de cartaz (96 a 300 px) num lugar diferente a cada cena, preso ao objeto (atrás dele, na placa, no chão) |
| fundo escuro liso com um brilho redondo e pontos | a matéria do palco, com luz de um lado |
| o negócio que nunca aparece (só ícones e cartões) | o objeto na tela em pelo menos metade do vídeo |
| todas as cenas com a mesma planta (título em cima, peça no meio) | cada cena com um enquadramento: detalhe, plano aberto, de cima, de lado, tela dividida |
| fecho com o nome numa bolinha, uma linha e "link abaixo" com seta | o fecho do conceito (decisão 6) |
| a mesma entrada e a mesma troca o vídeo todo | o repertório de `tecnicas.md` e a regra de variedade de `montagem.md` |
