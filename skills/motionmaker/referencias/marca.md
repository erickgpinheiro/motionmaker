# Marca: cores, fontes e logo

A marca da pessoa é o que faz o vídeo parecer dela, e não um modelo. Tudo sai do material que ela tem.

## Os papéis das cores (variáveis CSS do projeto)

| Variável | Papel | Regra |
|---|---|---|
| `--fundo` | fundo do vídeo | escuro com o tom da marca, ou claro; contraste com `--tinta` de 7 ou mais |
| `--tinta` | texto principal | quase branco (ou quase preto no fundo claro), puxado para o tom da marca |
| `--destaque` | a cor da marca, uma só | palavra-chave, número, traço, botão; contraste com o fundo de 3 ou mais |
| `--apoio` | segunda cor | cartões, formas, a tela de cor da troca |
| `--suave` | texto menor, rótulos | entre a tinta e o fundo |
| `--fonte-titulo`, `--fonte-texto` | fontes | no máximo duas famílias |

Use sempre as variáveis (`var(--destaque)`), nunca a cor escrita na cena: assim uma troca de paleta é um comando.

## De onde tirar

- **Site:** `marca.mjs site <endereço> <projeto>` lê o CSS (variáveis como `--primary`, cores de fundo e de botão), a
  cor do tema, as fontes do Google e a logo (imagem ou SVG com "logo" no nome, ícone grande). Site feito todo em
  JavaScript pode vir vazio: aí peça a logo ou as cores.
- **Logo:** `marca.mjs logo <arquivo> <projeto>` copia a logo para `assets/marca/` e tira as cores dela. PNG com fundo
  transparente ou SVG é o melhor. JPG com fundo branco: a logo entra dentro de uma forma clara, ou peça o PNG.
- **Cores:** `marca.mjs cores "#0B3D2E,#F2C14E" <projeto>`. A primeira é a principal.
- **Nada:** a paleta sai do objeto e do palco da direção (`direcao.md`, decisão 5). Escreva os valores no `marca.json`
  e diga a ela numa linha de onde vieram. Se ela quiser escolher, mostre duas ou três opções tiradas do ramo dela.

Depois de qualquer um, leia o `marca.json` (os alertas principalmente), ajuste à mão se precisar e rode
`marca.mjs aplicar <projeto>`. Os alertas são do script, que mede; quem decide é você, olhando a logo e o material.

## Qual é a principal

O script mede a área e o quanto cada cor é viva; não sabe qual a pessoa reconhece como a dela. Decida assim:

1. A cor que ela disser (ou a primeira da lista que ela passou) é a principal.
2. Sem isso, abra a logo e olhe: a principal é a cor do nome ou do símbolo, a que alguém usaria para descrever a marca
   ("a do passarinho amarelo"). Preto, grafite e marrom quase preto de contorno ou de letra não são cor de marca: o
   script já os põe em `contorno_ignorado` e não os usa de fundo.
3. Com `principal_em_duvida: true` o script traz as `candidatas_principal` (cor, área, viva) e uma proposta de partida:
   a mais clara das duas fica de destaque e a mais escura dá o tom do fundo (amarelo e azul viram amarelo sobre um
   azul-noite). Se a sua leitura da logo for outra, rode `marca.mjs cores "<principal>,<a outra>" <projeto>`.
4. Fundo: o escuro da marca, se ela tem um com área de verdade (selo, placa); senão um escuro no tom de uma das cores
   dela. O alerta de "dourado sobre preto" só sai com fundo neutro; amarelo sobre azul-noite é marca, não clichê.

Diga a ela numa linha qual tomou como principal e por quê ("usei o amarelo da logo como destaque e o azul do mar
no fundo").

## Logo em imagem (PNG, WebP, JPG)

PNG e WebP com fundo transparente servem tanto quanto SVG. Meça a largura do arquivo: a logo não aparece maior que
1,5 vez o tamanho dela (uma de 640 px vai até uns 960 px na tela, e logo de fecho raramente passa de 700). Menor que
300 px: use pequena (selo, canto) e ofereça na entrega trocar pela versão grande ou em SVG. Nunca amplie por I.A.

## Fontes

- `fonte.mjs <projeto> "Família" 400,700` baixa do Google Fonts para dentro do projeto e escreve o `@font-face`. O
  vídeo sai igual em qualquer computador.
- Fonte do site que não está no Google (comercial): `fonte.mjs parecida "Gotham"` sugere a livre mais parecida.
  Use a parecida e diga isso à pessoa numa linha.
- Título: uma fonte com presença (grotesca pesada, condensada, ou a serifa da marca quando ela tem). Texto: uma sem
  serifa legível. Sem marca, pares que funcionam: Archivo Black e Montserrat (já vêm com o motor), Bricolage Grotesque
  800 e Figtree, Unbounded 800 e Inter Tight, Big Shoulders Display 900 e Inter Tight, Familjen Grotesk 700 e Inter.
- Quando ela não diz a fonte, nesta ordem: (1) a do site dela (`marca.mjs site` traz `fontes_do_site`; se ela mandou
  só a logo mas tem site, rode o `site` também); (2) a letra da logo: abra a logo e escolha a família livre mais
  parecida com o nome escrito nela (serifa pesada, grotesca, arredondada, condensada, manuscrita); (3) um par da lista
  acima que combine com o ramo. Diga qual usou e de onde veio ("títulos em Fraunces, a fonte do seu site").
- Atualize `fonte_titulo` e `fonte_texto` no `marca.json` e rode `marca.mjs aplicar`.

## Logo no vídeo

- `<img src="assets/marca/logo.svg">` (ou `.png`) com altura fixa e largura automática. Nunca estique.
- A logo aparece no fecho, dentro do palco (impressa no objeto, na placa, na embalagem, na tela), e pode aparecer
  pequena na abertura. Não pinte por cima de logo colorida; logo de uma cor só pode virar `--tinta` com `filter` só se
  ficar fiel.
- Sem logo: desenhe um logotipo para o negócio, com o nome na fonte do título e um sinal tirado do objeto (o sol sobre
  a palavra, a agulha no "i"), aplicado no palco como a logo seria.

## O que evitar (cara de I.A.)

- Dourado sobre preto, roxo com azul em degradê, neon em tudo.
- Serifa fina ou itálica sobre fundo creme.
- Degradê genérico de fundo sem relação com a marca.
- Cartão branco com sombra (cartão do vídeo leva a cor de apoio e textura).
- Mais de uma cor de destaque.
