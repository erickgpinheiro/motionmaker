# Estilos

Cada estilo saiu de edições de referência medidas quadro a quadro: os tempos e as curvas abaixo são os medidos, não
palpite. Escolha pelo assunto do vídeo e diga o nome no roteiro. Pode misturar dois (um na abertura, outro no meio),
nunca três. A referência dá a linguagem; o conteúdo é sempre o da pessoa.

## 1. Explicador de produto
**Serve para:** apresentar app, sistema, serviço com etapas, site.
**Como é:** a câmera passeia por telas desenhadas em HTML (cartões de interface na cor de apoio, nunca brancos com
sombra) e nada fica parado.
- Entra freando: `acab-circ-chegada` (circ.out), de 9 a 26 quadros, mediana 15 (0,5 s).
- Sai acelerando: `acab-circ-saida` (circ.in), 12 a 15 quadros. O corte cai no pico da velocidade.
- Câmera que desliza dentro da cena: `acab-circ-camera` (circ.inOut), 13 a 46 quadros.
- Zoom que atravessa um elemento (pílula, botão) até a próxima tela: `S.troca(..., "zoom")`.
- Cartões de notificação em cascata (`S.cascata`), cursor que clica com anel (`S.cursor`), botão que acende (`S.acende`).
- Uma cor de destaque só.
**Som:** estalo por cartão, clique no cursor, notificação quando algo chega, sopro na troca.

## 2. Tipografia cinética
**Serve para:** abertura forte, frase de impacto, anúncio curto, manifesto da marca.
**Como é:** palavras enormes ocupam a tela, uma ideia por vez.
- Uma cor só de destaque e dois pesos de letra.
- Palavra grande entra letra a letra, do borrado ao nítido (`S.entra(..., "foco")`): 0,35 a 0,6 s por letra, passo de
  0,025 a 0,045 s, desfoque de 14 a 24 px, escala de 1,08 a 1,25.
- A palavra-chave cai com peso e o quadro dá um tranco (`"bate"`).
- 1 a 3 palavras por tela; troca com chicote ou glitch, na batida.
**Som:** batida na palavra-chave, sopro curto nas entradas, picote no glitch.

## 3. Lista com tela de cor
**Serve para:** "3 sinais de que...", passos de um método, antes e depois, oferta com itens.
**Como é:** cada item abre com uma tela de cor lisa (`S.respiro`), depois o conteúdo do item.
- Tela de cor de 0,7 a 3,3 s (mediana 1,5 s), com uma frase só: o número e o nome do item.
- A cor troca na palavra-chave; entrada e saída com 1 ou 2 quadros de lampejo, nunca fusão.
- Cartões que sobem 46 px freando (`S.pousa`), número que conta (`S.conta`).
- Legenda curta de 1 a 3 palavras, em corte seco.
**Som:** sopro na tela de cor, estalo por item, batida no número.

## 4. Editorial com máscara
**Serve para:** marca com tom sóbrio, consultoria, educação, conceito explicado com calma.
**Como é:** tela escura com grade fina e um destaque só.
- `efe-acelera-freia` (power2.inOut) em quase tudo que anda.
- Linha que se desenha do centro em 0,5 s (`efe-revela`, expo.out) e a frase sobe de trás dela 0,3 a 0,64 s depois,
  em 0,55 s (`S.entra(..., "sobe")`).
- Troca em escada para o lado (`S.sai(lista, t, "escada")`): 0,17 s por elemento, 0,04 s entre eles.
- Palavra-chave circulada à mão (`S.circular`).
**Som:** toque quando a frase sobe, sopro curto na escada.

## 5. Legenda no topo, um cartão por vez
**Serve para:** apresentar ferramenta, dica, tutorial curto, sem rosto.
**Como é:** o texto cresce palavra por palavra no alto da tela (`S.palavras`), com a palavra-chave numa caixa de
seleção na cor de destaque; embaixo, um cartão de interface por vez.
- O tema troca de cor por um círculo que cobre a tela em 10 quadros (`E.morfo`).
- Contador que rola (`S.conta`), perfil ou comentário no fim.
**Som:** tique por palavra-chave, estalo por cartão, sopro no círculo.

## 6. Conversa
**Serve para:** venda, atendimento, follow-up, depoimento escrito.
**Como é:** uma conversa desenhada (balões, horário, "digitando"), com a câmera dentro do chat.
- Cada balão novo puxa o enquadramento para cima (`S.deriva` ou um `tl.to` no invólucro da conversa).
- "Digitando" com três pontos; a resposta entra com `S.pousa` curto (y 30, 0,35 s).
- Saída em zoom com borrão; a palavra que importa em cor.
- Nada de logo do WhatsApp ou de outra marca: a conversa é desenhada, genérica.
**Som:** estalo por balão, digitação no "digitando", notificação na mensagem que muda tudo.

## Paletas de partida (quando ela não tem marca)

Mostre as três primeiras com nome e cores e deixe escolher pelo número.

| # | Nome | fundo | tinta | destaque | apoio | suave | Títulos / texto |
|---|---|---|---|---|---|---|---|
| 1 | Tinta e coral | `#0E1A1F` | `#F2EFE8` | `#FF5C39` | `#1F3A44` | `#9DB0B6` | Archivo Black / Montserrat |
| 2 | Papel e floresta (clara) | `#EDEAE2` | `#15231C` | `#1F7A4D` | `#D6D0C2` | `#5E6B63` | Bricolage Grotesque 800 / Figtree |
| 3 | Noite e limão | `#101014` | `#F5F5F0` | `#C6F432` | `#26262E` | `#9A9AA6` | Unbounded 800 / Inter Tight |
| 4 | Vinho e rosa | `#2A0E1A` | `#FBEFF2` | `#FF6F91` | `#4A1A2E` | `#C9A2AF` | Fraunces 800 / DM Sans |

Archivo Black e Montserrat já vêm com o motor; as outras, `fonte.mjs`. Para aplicar uma paleta, escreva os valores no
`marca.json` (campos `fundo`, `tinta`, `destaque`, `apoio`, `suave`, `fonte_titulo`, `fonte_texto`) e rode
`marca.mjs aplicar <projeto>`.
