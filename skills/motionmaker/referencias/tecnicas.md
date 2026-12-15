# Técnicas: o repertório

Escolha a técnica principal pela ideia visual (`direcao.md`, decisão 4). Ela ocupa pelo menos metade do tempo; as de
apoio dão variedade. Os blocos citados estão em `biblioteca.md`. Os tempos e curvas com "medido" saíram de edições de
referência medidas quadro a quadro: use esses valores.

Cada técnica diz **quando** (a ideia que pede ela), **como** (blocos e medidas) e **som**.

## Câmera e espaço

**1. Câmera em camadas (2,5D).** Quando: o palco é um lugar (fachada, rua, loja, sala, paisagem) e a ideia é andar por
ele. Como: o palco desenhado em 3 a 5 camadas (céu, fundo, meio, frente); `E.parallax` com velocidades na razão medida
1 : 4,3 : 12,4, ou `S.tl` movendo cada camada em `x` e `scale` diferentes; `A.profundidade` desfoca o que está longe do
foco. A câmera recua (`E.pullback`) ou avança devagar o tempo todo. Som: sopro longo no movimento grande, ambiente do
lugar com efeitos curtos.

**2. Recuo de câmera.** Quando: o detalhe primeiro, o todo depois (um número, uma peça, uma assinatura que revela o
painel ou o lugar inteiro). Como: `E.pullback`; medido: começa em escala 3,65 colado no detalhe, segura 2,5 s com deriva
de 2% e recua em 1,19 s (`power2.inOut`), a posição chegando antes da escala. Som: sopro no recuo, batida quando assenta.

**3. Mergulho contínuo.** Quando: a ideia vai "para dentro" (da casa para a sala, da sala para a gaveta, da tela para o
pedido). Como: `S.troca(..., "zoom")` ou `E.mergulho` em cadeia: cada cena termina com a câmera entrando num ponto que
já é a porta da próxima; medido: a letra vira tela cheia em 6 quadros, acelerando. Som: sopro crescente em cada
travessia.

**4. Voo em profundidade.** Quando: produto que se revela por partes, lista de benefícios que vêm na direção de quem
assiste. Como: elementos posicionados em `z` com `perspective` no pai, câmera avançando em `z`; `A.mover` com
`obturador: 180` dá o rastro. Som: sopro por elemento que passa.

**5. Mesa vista de cima.** Quando: serviço feito com objetos (documentos, ferramentas, ingredientes, peças). Como: o
palco é a superfície em tela cheia; cada objeto desliza e pousa com sombra (`S.pousa` com sombra em `filter:
drop-shadow`), a câmera de cima anda e gira até 4 graus. Som: papel deslizando (`sopro-curto`), `toque` ao pousar.

**6. Travelling lateral.** Quando: história com antes, durante e depois, ou etapas em sequência no mesmo lugar. Como:
um painel ilustrado bem mais largo que a tela, a câmera corre para o lado com `efe-acelera-freia` e para em cada etapa;
camadas da frente correm mais rápido. Som: chicote na corrida, estalo na parada.

## Objeto e revelação

**7. Texto atrás do objeto.** Quando: o objeto é o herói (produto, prato, peça). Como: a palavra gigante (200 a 400 px)
fica numa camada atrás do objeto recortado, que entra na frente dela; dá profundidade sem efeito nenhum. Som: batida
quando o objeto pousa na frente da palavra.

**8. Palavra-janela.** Quando: uma palavra resume o que o negócio entrega e dentro dela cabe o lugar ou o produto.
Como: `E.textoJanela`; medido: a cena de dentro corre 730 px em 1,12 s (`sine.inOut`), contorno claro de 2 px. Som:
sopro quando a janela abre.

**9. Vista explodida.** Quando: produto ou serviço com partes (o que vem no pacote, as camadas de um tratamento, as peças
trocadas). Como: o objeto em camadas SVG que se afastam no eixo do objeto, com linhas de chamada e rótulos que se
desenham (`S.desenha`); depois tudo se fecha de novo. Som: estalo por peça, batida no fechamento.

**10. Antes e depois na mesma tela.** Quando: transformação (reforma, limpeza, conserto, corte, design). Como: o mesmo
enquadramento nos dois estados; uma cortina (`E.wipe` tipo `cortina`) ou uma linha que empurra passa de um ao outro, e
volta. Som: sopro na cortina, brilho no depois.

**11. Tela de app em tamanho real.** Quando: app, sistema, site, atendimento por mensagem. Como: o celular com pelo
menos 800 px de altura (ou a tela ocupando o quadro inteiro), a câmera dentro da interface: rola, entra num botão
(`S.troca(..., "zoom")`), o cursor ou o dedo toca (`S.cursor`), o botão acende (`S.acende`). Medido: entra freando
(`acab-circ-chegada`, 9 a 26 quadros, mediana 15), sai acelerando (`acab-circ-saida`, 12 a 15), câmera desliza com
`acab-circ-camera`. Som: clique no toque, notificação quando algo chega, sopro na travessia.

**12. Conversa em profundidade.** Quando: venda, atendimento, follow-up, o cliente que pergunta. Como: a conversa
desenhada inclinada em perspectiva, a câmera dentro dela; cada balão puxa o enquadramento; "digitando" com três pontos;
a resposta pousa curta (`S.pousa`, y 30, 0,35 s). A foto que chega no balão sai dele e toma a tela. Sem logo de
aplicativo de terceiro. Som: estalo por balão, digitação, notificação na mensagem que muda tudo.

## Tipografia

**13. Tipografia cinética gigante.** Quando: anúncio curto, oferta, data, frase de impacto. Como: 1 a 3 palavras por
tela ocupando a largura (200 a 420 px); a palavra entra letra a letra do borrado ao nítido (`S.entra(..., "foco")`,
medido: 0,35 a 0,6 s por letra, passo 0,025 a 0,045, desfoque 14 a 24 px, escala 1,08 a 1,25); a palavra-chave cai
com peso e o quadro dá um tranco (`"bate"`); cortes com picote de 2 quadros (`E.glitch`) na batida. O objeto entra
entre as palavras. Som: batida na palavra-chave, picote no corte.

**14. Máscara editorial.** Quando: tom sóbrio (consultoria, saúde, direito, educação). Como: linha que se desenha do
centro em 0,5 s (`efe-revela`, `expo.out`) e a frase sobe de trás dela 0,3 a 0,64 s depois, em 0,55 s
(`S.entra(..., "sobe")`); `efe-acelera-freia` em tudo que anda; saída em escada (0,17 s por elemento, 0,04 s entre
eles); palavra-chave circulada à mão (`S.circular`). Som: toque quando a frase sobe.

**15. Painel de letras que viram.** Quando: horário, data, placar, preço que muda, lista de chegada. Como: cada letra é
uma placa com duas metades; `S.tl` gira a metade de cima em `rotationX` de 0 a -90 e a de baixo de 90 a 0, uma placa
depois da outra (0,04 s entre elas). Som: `tique` por placa, em cascata.

## Dados e lista

**16. Dados em tela cheia.** Quando: resultado, número do mês, comparação. Como: um número por vez, de 300 a 500 px,
contando (`S.conta`); barra ou gráfico ocupando a largura inteira (`S.barra`); a câmera recua do número até o gráfico.
Número só verdadeiro. Som: `subida` antes do número, batida quando ele para.

**17. Respiro de cor.** Quando: lista de passos, erros ou dicas. Como: cada item abre com uma tela de cor lisa e uma
frase (`S.respiro`; medido: 0,7 a 3,3 s, mediana 1,5 s, a cor troca na palavra-chave, entrada e saída com 1 ou 2
quadros de lampejo), depois o item mostrado no palco, grande. Som: sopro na tela de cor, estalo por item.

**18. Tela dividida em duelo.** Quando: comparação, "qual dos dois", com e sem. Como: a tela dividida ao meio por uma
linha que se move; cada lado com o seu objeto inteiro; o lado que vence empurra a linha e toma a tela. Som: chicote no
empurrão, batida na vitória.

**19. Traço que se desenha.** Quando: caminho, rota, processo, planta, assinatura. Como: o traço ocupa o palco inteiro
(mapa, planta, fluxograma vivo), `S.desenha` ou `A.saber` (traço de luz); a câmera segue a ponta do traço; cada parada
acende um rótulo. Som: `digitacao` curta ou sopro fino acompanhando o traço, estalo em cada parada.

**20. Colagem de papel.** Quando: tom artesanal (casamento, evento, escola, feito à mão). Como: recortes de papel com
sombra e fita, girados de 2 a 6 graus, borda tremida de desenho à mão (`A.boil`), carimbo com tranco (`S.impacto`).
Som: papel (`sopro-curto`), `toque` no carimbo.

**21. Contador preso aos itens.** Quando: lista que soma (erros, passos, o que saiu da semana). Como: um número de
dois dígitos grande ("01", "02") ao lado ou acima da lista, que vira no instante em que cada item aparece:
`S.contador("#num", S.cascata(itens, t), { barra: "#barra" })`. O número nunca corre sozinho até o total, nunca volta, e
o que já foi contado não conta de novo quando a lista reaparece. A barra enche um degrau por item. Som: o do item
(`papel`, `estalo`); o contador não ganha som próprio.

**22. Pílula riscada.** Quando: o que sai, o que não precisa mais, o jeito antigo. Como: cada coisa numa pílula
(fundo claro, texto escuro, 60 a 80 px, uma linha); o risco cruza a pílula no instante da palavra que nega
(`S.risca("#p1", S.t("nunca"))`), cresce da esquerda em 0,22 s, levemente torto, e a pílula apaga para 55%. Riscar
uma de cada vez, nunca todas juntas. Som: `estalo` ou `virada` em cada risco.

**23. Parede de exemplos.** Quando: "faz isso todo dia", volume, prova de que tem muito. Como: `S.parede` com as telas
ou fotos dela (20 a 30, maior que a tela), entrando do meio para fora; 4 a 6 acendem e o resto apaga; a parede escurece
com desfoque e a frase entra por cima. Com vídeo nas telas: escolha o trecho de mais movimento (folha de quadros de
0,5 em 0,5 s). Som: `subida` acabando no `acende`, `conquista` nele, `carimbo` na frase.

**24. Comenta a palavra.** Quando: a chamada de Reel que entrega algo pelo direct. Como: `S.comenta` (a caixa com a
foto dela, a palavra digitada grande, de 120 a 210 px, a caixa sobe, chega o direct com o que a pessoa recebe). A
palavra é curta e em maiúsculas; o que ela recebe é concreto ("Te mandei o roteiro aqui"). Som: `sopro-curto` na
caixa, `tecla` por letra, `sopro-curto` no envio, `mensagem` por balão, `check` no visto, `sino` uma vez.

**25. Contagem 3, 2, 1 do laço.** Quando: só no vídeo em laço, quando o último quadro emenda no primeiro. Como:
`S.contagem` no lugar do corpo, depois da chamada; o 1 se desfaz no último quadro, e o quadro 0 vem limpo. O check
avisa que o "1" fica pouco na tela (`line_unread` da última linha): é esperado, a contagem é ponte, não frase. Som:
`virada` ou `tique` em cada número, `pulo` no 1.

## Trocas que carregam a ideia

**26. Corte casado.** Quando: duas cenas têm formas parecidas (o círculo do relógio e o do prato, a porta e a tela).
Como: `E.matchCut` com as formas no mesmo lugar e tamanho; `E.morfo` leva uma forma à outra (medido: tela cheia vira
círculo de 240 px em 0,45 s, `power2.inOut`). Som: um sopro só, no corte.

**27. Morfo até a marca.** Quando: vinheta, abertura ou fecho. Como: formas do objeto (a gota, a folha, a roda) se
transformam umas nas outras até virar o símbolo da marca; `E.morfo` e curvas com peso. Som: sopro em cada forma,
`grave` na marca.
