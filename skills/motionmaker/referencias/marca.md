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
`marca.mjs aplicar <projeto>`.

## Fontes

- `fonte.mjs <projeto> "Família" 400,700` baixa do Google Fonts para dentro do projeto e escreve o `@font-face`. O
  vídeo sai igual em qualquer computador.
- Fonte do site que não está no Google (comercial): `fonte.mjs parecida "Gotham"` sugere a livre mais parecida.
  Use a parecida e diga isso à pessoa numa linha.
- Título: uma fonte com presença (grotesca pesada, condensada, ou a serifa da marca quando ela tem). Texto: uma sem
  serifa legível. Sem marca, pares que funcionam: Archivo Black e Montserrat (já vêm com o motor), Bricolage Grotesque
  800 e Figtree, Unbounded 800 e Inter Tight, Big Shoulders Display 900 e Inter Tight, Familjen Grotesk 700 e Inter.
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
