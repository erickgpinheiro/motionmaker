# Base 5: oferta com fotos reais

Para quando a pessoa quer divulgar uma data, uma promoção ou o próprio espaço usando as fotos dela: feriado,
temporada, evento, pacote, cardápio da semana, abertura de agenda. É o pedido mais comum de negócio local. Vertical,
16,6 s, sem narração, trilha a 118 bpm, fecho com a logo e a chamada. Veja `previa.mp4` antes de começar.

**Não copie o tema, copie a lógica.** O exemplo é uma casa de campo inventada ("Sete Ventos", Réveillon de 30/12 a
2/1, até 18 pessoas). As fotos são de exemplo, livres de direito: troque todas pelas dela.

## A. A lógica da edição (vale para qualquer negócio; não mexer)

- **Cinco cenas, cinco jeitos de tratar a foto. Nunca o mesmo suporte de texto em duas cenas.**
  1. *Foto cheia com a câmera andando* (0 a 3,1 s): a melhor foto ocupa a tela e anda o tempo todo (`S.deriva` na
     caixa `.mov`, nunca no texto), com um passo à frente (`S.salta`, escala 1,16). O gancho em pergunta já está no
     quadro 0, no céu; a data bate no gramado; uma etiqueta diz o que é.
  2. *Duas fotos em par* (3,1 a 6,5 s): uma em cima, outra embaixo, cada uma entrando de um lado e andando para o lado
     contrário. O texto mora no vão de fundo da marca entre as duas; cada foto ganha uma etiqueta na área livre dela.
  3. *Foto em moldura* (6,5 a 9,4 s): a foto cheia de coisa fica menor, numa moldura clara, e o número conta no fundo da
     marca, em cima ("cabe até 18 pessoas"). Uma segunda moldura chega por trás; a etiqueta traz o detalhe que decide.
  4. *Detalhe ampliado* (9,4 a 11,95 s): a mesma foto vira fundo escuro e desfocado; uma lente redonda mostra o detalhe
     2,6 vezes maior e depois anda para outro detalhe da mesma foto (`FOTOS.moldura.lente`).
  5. *Mosaico e fecho* (11,95 a 16,6 s): todas as fotos em grade, a data ganha um ladrilho na cor de destaque, o mosaico
     escurece pelo meio e a logo chega por cima; depois a oferta resumida (data e quantos), a chamada com o canal e o
     botão. A foto da cena 4 já está no mosaico quando ele abre: a cena nunca começa vazia.
- **A grade:** um acontecimento grande a cada 0,5 a 0,8 s (tabela `T`). Medido: 52 acontecimentos, maior intervalo
  0,77 s, parado 2,1% (só o quadro 0), nenhuma cena vazia, nenhum clarão.
- **Trocas:** empurra, chicote, zoom (entra pela moldura no detalhe), chicote. Nunca a mesma três vezes.
- **Texto:** gancho e números em Anton (98 a 230 px), o resto em Montserrat 800 (40 a 56 px). Coluna de x 170 a 850,
  entre y 320 e 1240; abaixo de y 840, até x 780. Nada de texto abaixo de y 1240: ali só foto.
- **A oferta tem quatro peças e todas aparecem duas vezes:** a data (cena 1 e mosaico), o que é (cenas 1 e 2), para
  quantos (cena 3 e resumo do fecho) e a chamada com o canal (só no fecho, e fica pelo menos 2 s na tela).
- **Som:** um som por acontecimento na tabela `SONS`: carimbo e grave na data, papel na chegada de cada foto, estalo no
  texto, subida e carimbo no número, conquista na lente, sino na logo, clique e conquista no botão.

## B. O tema do exemplo (só ilustração; troque tudo)

| No exemplo | No negócio da pessoa |
|---|---|
| "Já sabe onde vai virar o ano?" | a pergunta que o cliente dela se faz antes de comprar |
| "30/12 a 2/1", "4 dias de Réveillon" | a data ou o prazo da oferta, do jeito que ela fala |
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
   para o mosaico, e o texto vai para o fundo da marca. Se não der para saber onde estão os rostos, trate a foto como
   `livre: "nenhuma"`.
5. **Contraste sem faixa chapada.** Sobre a área livre, use o escurecimento suave que só cobre aquela área (`.ceu`: um
   degradê da marca que vai a zero) e a sombra do texto (`.sombra-txt`). Faixa ou placa opaca só como etiqueta pequena
   (`.etiqueta`), e nunca o mesmo suporte em duas cenas seguidas.
6. **Foto sem nenhuma área livre e sem moldura que caiba:** diminua a foto (moldura) e ponha o texto no fundo da marca.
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
