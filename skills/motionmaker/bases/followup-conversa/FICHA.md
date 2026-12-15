# Base 3: follow-up em conversa

Vídeo de 16,9 s, vertical, sem narração, para o dono mandar a quem parou de responder: a conversa anda na tela, a
proposta nova abre em tela cheia, a conta derruba o motivo do cliente e o fecho é um objeto do negócio com o dia
marcado. Use quando a pessoa pedir follow-up, "o cliente sumiu", "mandar a proposta de novo", "resumo do orçamento"
ou qualquer vídeo que é uma resposta a alguém. Um vídeo por cliente: o nome dele e a frase dele mudam a cada um.

## Parte 1: a LÓGICA (não mexer no ritmo nem na ordem)

1. **Quadro 0 é a miniatura.** O título com o nome do cliente e o que mudou ("Marina, refiz a conta do apê"), o
   telefone grande com a conversa e a FRASE DELE com o motivo (o preço, o horário, a distância) já estão lá.
2. **O motivo ganha a câmera** (0,4 s): empurrão até a frase e círculo no número.
3. **A conversa anda** (1 a 3 s): digita no campo com as teclas piscando, envia, o balão chega com peso e a conversa
   sobe. Duas mensagens curtas, a segunda anunciando o anexo. Cada envio é um acontecimento grande.
4. **O teclado fecha e o anexo chega grande** (3 a 4 s): a área da conversa cresce, o anexo ocupa o meio da tela,
   visto azul, empurrão.
5. **A câmera entra no anexo** (chicote, 4,3 s): o anexo vira a tela inteira, já com título e silhueta do objeto
   (cena nunca começa vazia); o traço se desenha por cima; o que o cliente gostou acende; três detalhes pousam presos
   ao desenho, um por batida.
6. **A conta** (7 a 11 s): o título fica grande no alto e o objeto desce inteiro para a metade de baixo, com o que o
   cliente gostou ainda aceso (o terço de cima e a metade de baixo nunca ficam lisos). Três linhas do que mudou entram
   com tranco no meio, o número velho bate e é riscado, o novo conta até o valor sobre uma faixa de marca-texto; o
   carimbo bate em cima do objeto.
7. **Volta à conversa em outro enquadramento** (11,5 s): o objeto do fecho já vem jogado em arco na troca (a cena
   nunca abre com o topo vazio) e pousa no alto com o dia escrito grande. No telefone, o anexo em uma linha, a
   mensagem com o dia, e o campo com o teclado aberto embaixo: ele digita uma pergunta curta (a câmera desce até o
   campo e o dia pulsa), envia, a conversa sobe e o anexo sai por cima. Visto azul.
8. **O último acontecimento é do cliente:** os três pontos de "digitando" com um empurrão, até o fim. Nada de botão,
   pílula de chamada nem "link abaixo".

Grade de 112 bpm (0,536 s); um acontecimento grande a cada 0,5 s. Texto entre y 288 e 1248 e entre x 120 e 780 (área
segura das redes; por isso os balões dele terminam antes da borda). Abaixo de y 1248 vai só desenho: o objeto, o
teclado, o carimbo. O texto do campo pode passar dessa linha porque volta como balão. O que sai da conversa por cima
some (senão o check acusa texto escondido). Valor com unidade (R$ 3.190/mês) nunca quebra linha: `white-space:
nowrap`.

## Parte 2: o CONTEÚDO (trocar inteiro)

- Nome e frase do cliente: copiar da conversa de verdade, com o motivo como está escrito. Nunca pôr palavra na boca
  dele nem "você sumiu".
- O que mudou (as três linhas), o número velho e o novo, o objeto desenhado (no exemplo, o prédio com a varanda;
  troque pela cozinha da reforma, o quarto da pousada, o carro) e os três detalhes que ele gostou.
- O objeto do fecho (no exemplo, a chave com a etiqueta "sáb 10h"): algo do negócio que carrega o próximo passo.
- Cores e fontes no bloco `marca:inicio`; rabiscos do fundo no `<pattern id="rabisco">`.
- Tudo marcado `[CONTEÚDO]` no `index.html`. O exemplo é inventado (corretor, compradora e apartamento).

## Para rodar

`node <skill>/scripts/novo.mjs --atualizar <pasta>`, `fonte.mjs <pasta> "Bricolage Grotesque" 800`,
`fonte.mjs <pasta> "Inter Tight" 600,700,800`, `sons.mjs colocar <pasta>` (o bloco de sons aponta para
`assets/sons/`, que esse comando gera) e `render.mjs <pasta>`.
