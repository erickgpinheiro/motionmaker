# Base 5: oferta com fotos reais

Para quando a pessoa quer divulgar uma data, uma promoção ou o próprio espaço usando as fotos dela: feriado,
temporada, evento, pacote, cardápio da semana, abertura de agenda. É o pedido mais comum de negócio local. Vertical,
16,6 s, sem narração, trilha a 118 bpm, fecho com a logo e a chamada. Veja `previa.mp4` antes de começar.

**Não copie o tema, copie a lógica.** O exemplo é uma casa de campo inventada ("Sete Ventos", Réveillon de 30/12 a
2/1, até 18 pessoas). As fotos são de exemplo, livres de direito: troque todas pelas dela.

## A. A lógica da edição (vale para qualquer negócio; não mexer)

- **A foto é o palco. O quadro fica cheio de foto do começo ao fim.** Fundo liso da marca só como respiro de um
  instante; se sobrar fundo liso, a foto está pequena. A régua mede: área lisa até 40% em qualquer quadro.
- **Cinco cenas, cinco jeitos de tratar a foto. Nunca o mesmo suporte de texto em duas cenas.**
  1. *Foto cheia com a câmera andando* (0 a 3,1 s): a melhor foto ocupa a tela e anda o tempo todo (`S.deriva` na
     caixa `.mov`), com um passo à frente (`S.salta`, escala 1,16). Foto e texto andam em velocidades diferentes
     (`S.paralaxe`, a foto ao contrário, o texto pouco): dá fundo sem mexer na câmera. O gancho curto, em pergunta, já
     está no quadro 0, no céu; a data bate enorme no gramado; uma etiqueta diz o que é.
  2. *Duas fotos de ponta a ponta* (3,1 a 6,5 s): uma ocupa a metade de cima, a outra a de baixo, sem vão de fundo; cada
     uma entra de um lado e anda para o lado contrário. A frase da oferta se divide: um pedaço no chão da foto de cima,
     o outro na copa da foto de baixo. Cada foto ganha uma etiqueta na sua área livre.
  3. *Moldura sobre a foto tingida* (6,5 a 9,4 s): a foto cheia de coisa vai para uma moldura clara, grande (700 x 880),
     e o fundo é outra foto em preto e branco multiplicada pela cor da marca (`.tingida`): textura da marca, nunca
     liso. O número conta em cima, no maior tamanho do vídeo ("18" a 400 px). Fundo, molduras e texto em três
     profundidades (`S.paralaxe`); uma segunda moldura chega por trás; a etiqueta traz o detalhe que decide.
  4. *Detalhe ampliado* (9,4 a 11,95 s): a mesma foto vira fundo desfocado (blur leve, ainda foto); uma lente de 820 px
     mostra o detalhe quatro vezes maior e depois anda para outro detalhe da mesma foto (`FOTOS.moldura.lente`).
  5. *Mosaico de tela cheia e fecho* (11,95 a 16,6 s): todas as fotos numa grade 3 x 3 de ponta a ponta, a data ganha
     um ladrilho na cor de destaque, o mosaico escurece pelo meio (as bordas continuam foto) e cresce devagar até o
     fim. Chegam a logo grande, a oferta resumida em título (data) e em linha (quantos), a chamada com o canal e o
     botão, que pousa com sombra de contato (`S.sombra`) e pula no fim. A foto da cena 4 já está no centro do mosaico
     quando ele abre: a cena nunca começa vazia.
- **Texto grande, na largura útil.** O título ocupa a coluna de x 170 a 850 (abaixo de y 840, até x 780, por causa dos
  botões do aplicativo); poucas palavras por linha. Data e número da oferta são os maiores da tela (190 a 400 px);
  títulos de 124 a 168 px; etiqueta e botão a 46 px. Nada de texto abaixo de y 1400: ali só foto. O fecho é uma
  coluna centrada em x 475, dentro da área segura.
- **Fonte com cara de marca.** O título usa a fonte do site ou da logo da pessoa (`node scripts/marca.mjs site
  <endereço>`; sem site, `node scripts/fonte.mjs parecida "<nome da fonte da logo>"`). No exemplo, uma dupla com
  personalidade para casa de campo: Fraunces 900 (serifada pesada e macia) no título, com a palavra de destaque em
  itálico na cor de apoio (`<em>`), e Bricolage Grotesque 800 nas etiquetas, na chamada e no botão. Nunca a fonte
  genérica só porque é segura.
- **A grade:** um acontecimento grande a cada 0,5 a 0,8 s (tabela `T`). Medido: 52 acontecimentos, maior intervalo
  0,77 s, parado 1,9% (só o quadro 0), área lisa de 2 a 20%, nenhuma cena vazia, nenhum clarão, -14 LUFS.
- **Trocas:** empurra, chicote, zoom (entra pela moldura no detalhe), chicote. Nunca a mesma três vezes.
- **A oferta tem quatro peças e todas aparecem duas vezes:** a data (cena 1 e mosaico), o que é (cenas 1 e 2), para
  quantos (cena 3 e resumo do fecho) e a chamada com o canal (só no fecho, e fica pelo menos 2 s na tela).
- **Som:** um som por acontecimento na tabela `SONS`: carimbo e grave na data, papel na chegada de cada foto, estalo no
  texto, subida e carimbo no número, conquista na lente, sino na logo, clique e conquista no botão.

## B. O tema do exemplo (só ilustração; troque tudo)

| No exemplo | No negócio da pessoa |
|---|---|
| "Réveillon no campo?" | a pergunta que o cliente dela se faz antes de comprar |
| "30/12 a 2/1", "4 dias de festa" | a data ou o prazo da oferta, do jeito que ela fala |
| "A casa inteira só pra sua turma" | o que é a oferta, numa frase de dono |
| "cabe até 18 pessoas", "4 quartos, 3 banheiros" | o número que decide (vagas, pessoas, porções, desconto) só se ela disse |
| a lente na mesa e na luz | os dois detalhes das fotos dela que dão vontade |
| "Chama no WhatsApp", "Reservar a virada" | o canal que ela usa e o verbo da compra |
| a logo desenhada por código | a logo dela (`<img src="assets/logo.png">` no lugar do `<svg id="logo">`) |
| verde, terracota e creme | as cores e a fonte do site dela (`node scripts/marca.mjs site <endereço>`) |

## Como usar as suas fotos

1. **Peça de 5 a 8 fotos** do lugar ou do produto, as melhores que ela tem, de preferência sem gente. Celular serve;
   mínimo de 1.200 px no lado maior. Cópia em `assets/fotos/` e o nome de cada uma em `FOTOS`.
2. **Abra cada foto e escreva em `FOTOS`** três coisas: `livre` (onde há área calma para texto: céu, parede lisa,
   gramado, piso, mesa vazia; ou `nenhuma`), `foco` (o ponto que importa, em %, vira o `object-position`) e, para a foto
   da lente, os dois detalhes em fração da foto.
3. **Distribua pelas cenas pela área livre, não pela ordem em que ela mandou:**
   - Cena 1: a foto mais bonita que tenha área livre em cima (céu, teto, parede) E embaixo (chão). Sem rosto.
   - Par: duas fotos largas (deitadas) que se completam (o lugar e a atração; o prato e o salão).
   - Moldura: a foto cheia de coisa, sem área livre, ou com gente. A moldura existe para ela.
   - Lente: uma foto com dois detalhes bons (comida, textura, luz, acabamento).
   - Mosaico: as que sobraram, todas.
4. **Texto nunca em rosto nem em cima do que a foto vende.** Rosto de cliente ou turma: a foto vai para a moldura ou
   para o mosaico, e o texto vai para a área livre de outra foto ou para a foto tingida. Se não der para saber onde estão os rostos, trate a foto como
   `livre: "nenhuma"`.
5. **Contraste sem faixa chapada.** Sobre a área livre, use o escurecimento suave que só cobre aquela área (`.ceu` em cima,
   `.chao` embaixo: um degradê da marca que vai a zero) e a sombra do texto (`.sombra-txt`). Faixa ou placa opaca só como etiqueta pequena
   (`.etiqueta`), e nunca o mesmo suporte em duas cenas seguidas.
6. **Foto sem nenhuma área livre:** ela vai para a moldura, grande, e o texto vai para a foto tingida atrás dela.
   Nunca escureça a foto inteira para escrever em cima: ela perde o que vende.
7. **Luz própria.** Toda foto cheia leva a `.luzfoto` (um ponto quente onde o olho deve ir e o pé escurecido). Foto
   escura ou lavada: peça outra antes de montar.
8. **A marca vem do site dela.** Fonte do título e cores saem do site (`marca.mjs site`); a logo é a dela, nunca
   redesenhada. Sem site, a fonte da logo e a cor mais forte da logo.
9. **Repetição de foto:** cada foto aparece uma vez antes do mosaico. A exceção é a lente, que reaproveita a foto da
   moldura de propósito (o zoom entra nela).

Depois de trocar: `node <skill>/scripts/novo.mjs --atualizar <pasta>` (a base não leva `assets/estudio/`),
`node <skill>/scripts/sons.mjs colocar <pasta>` (a base não leva os sons) e `node <skill>/scripts/render.mjs <pasta>`.
Avisos que esta base já dá e pode deixar: `escaped_container` da imagem dentro da lente (é de propósito: a foto é
maior que a lente) e o gancho passando do topo durante a saída de 2,55 s.

## Créditos das fotos de exemplo

Todas livres para uso, sem pessoas: `exemplo-casa.jpg` (domínio público, Wikimedia Commons, "Pond and lawn in front of
house in Mansfield Garden"); `exemplo-caminho.jpg` (CC0, Wikimedia Commons, "Springhill House walled garden lawn",
HenryPho17); `exemplo-jardim-piscina.jpg` (CC0, WordPress Photos, mujuonly); `exemplo-piscina.jpg` (CC0, WordPress
Photos, Rámon van Raaij); `exemplo-varanda-noite.jpg` (CC0, WordPress Photos, Ravi Patidar).
