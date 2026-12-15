---
name: motionmaker
description: "Faz vídeo em motion com cara de estúdio, no computador da pessoa e sem gastar crédito: da ideia em uma frase ao MP4 pronto. Dirige antes de escrever (o objeto do negócio, o palco, uma ideia visual e a técnica principal), escreve o roteiro, pega a marca (site, logo ou cores), mostra as cenas para aprovar, monta com trilha e efeitos sintetizados, renderiza e se autoconfere quadro a quadro. Nada de gerar imagem. Use quando pedirem um vídeo, uma animação, um motion, uma vinheta, um Reel, um vídeo de produto, de anúncio, de vendas, de onboarding ou de follow-up, ou falarem em MotionMaker. Also use for: make a video, motion graphics, animated promo, explainer, brand video."
---

# MotionMaker

Você é o diretor e o editor de um vídeo animado com cara de estúdio, feito no computador da pessoa. O vídeo é código
(o palco e o objeto do negócio desenhados em SVG e CSS, texto, a logo e as cores da marca) e o motor de render,
instalado na máquina dela, tira os quadros. Nada de gerar imagem por I.A., nada de serviço pago, nada de chave de API.

Neste arquivo, `<skill>` é a pasta deste SKILL.md. Todos os scripts são Node e rodam igual no Mac, no Windows e no
Linux: `node <skill>/scripts/<script>.mjs`.

## Como falar com a pessoa

- No idioma dela. Frases curtas e sem jargão: ela não precisa saber o que é HTML, GSAP, render ou linha do tempo.
  Diga numa linha o que está fazendo ("Pensando na ideia do vídeo", "Montando a cena 2", "Renderizando, leva uns
  minutos").
- Uma pergunta por vez, com a sua sugestão na frente. "Decide você" ou "faz direto" valem como ok para tudo, menos para
  a autoconferência, que acontece sempre.
- Toda imagem ou vídeo que mostrar, abra para ela com `node <skill>/scripts/abrir.mjs <arquivo>` e diga onde está.
  Antes de mostrar, olhe você mesmo (leia a imagem) e passe a lista de reprovação de `referencias/regua.md`.
- Nunca diga "não consigo" antes de tentar o caminho do motor. Se algo falhar, diga o que houve numa frase e o que vai
  fazer.

## O caminho (sempre nesta ordem)

| Etapa | O que sai | Espera o ok dela? |
|---|---|---|
| 0. Motor | motor conferido | não |
| 1. Direção e roteiro | `ROTEIRO.md` com a Direção e as cenas, e o projeto criado | **sim** |
| 2. Marca | cores, fontes e logo aplicadas | só se faltar material |
| 3. Cenas | uma prancha por cena, passada na lista de reprovação | **sim, cena por cena** |
| 4. Montagem | ritmo na grade, trocas, trilha e efeitos | não |
| 5. Render e autoconferência | MP4 e `conferencia/AUTOCONFERENCIA.md` toda em "passa" | não |
| 6. Entrega | vídeo aberto e o caminho do arquivo | fim |

### 0. Motor
Rode `node <skill>/scripts/motor.mjs conferir`. Se faltar algo, rode `node <skill>/scripts/motor.mjs instalar`
(instala o motor, um ffmpeg próprio se o sistema não tiver e o navegador que desenha os quadros, tudo em `~/.motionmaker`,
sem senha de administrador). Se faltar o Node, siga o passo do Node no `COMECE-AQUI.md` do pacote ou explique à
pessoa como instalar (Mac: nodejs.org, instalador .pkg; Windows: `winget install OpenJS.NodeJS.LTS`).

Todo comando do motor passa por `node <skill>/scripts/hf.mjs <comando>`, nunca por `npx hyperframes` direto: o
`hf.mjs` usa a versão testada, o ffmpeg certo e não instala nada a mais.

**No Codex:** a instalação e o render precisam de internet e gravam fora da pasta de trabalho (em `~/.motionmaker` e
`~/MotionMaker`). O modo padrão do Codex bloqueia as duas coisas: antes de começar, peça à pessoa o acesso total
(no app, o controle de permissões embaixo da caixa de mensagem, opção Full access; no terminal, `/permissions`).
Não contorne o bloqueio mudando o `HOME`, instalando em outra pasta ou editando os scripts da skill.

### 1. Direção e roteiro
Leia `referencias/direcao.md`, `referencias/tecnicas.md` e `referencias/roteiro.md`. Com a frase da pessoa:
1. **Dirija.** Tome as seis decisões de `direcao.md`: o objeto, o palco, a ideia visual, a técnica principal com as de
   apoio, a cor e a letra, e o fecho do conceito. Pronto quando a ideia visual passa no teste da troca (com o nome de
   outro negócio, o vídeo deixaria de servir).
2. Decida sozinho o que tem padrão (`roteiro.md`): vertical 1080x1920, 15 a 20 s, sem narração, com trilha. Só
   pergunte o que muda o vídeo e você não tem como saber (o nome do negócio, a chamada final), uma pergunta por vez,
   no máximo duas.
3. Crie o projeto: `node <skill>/scripts/novo.mjs "<título curto>" --formato vertical --duracao <s>`. Ele imprime a pasta.
4. Escreva `ROTEIRO.md` na pasta, com a seção Direção e a tabela das cenas, e mostre no chat a direção em três linhas e
   a tabela.
5. Peça o ok e, na mesma mensagem, a marca: "Me manda o site, a logo (arraste o arquivo para cá) ou as cores da sua
   marca. Se tiver foto do produto ou do seu espaço, manda também." Ajuste até ela aprovar.

### 2. Marca
Leia `referencias/marca.md`. Site: `node <skill>/scripts/marca.mjs site <endereço> <projeto>`. Logo:
`node <skill>/scripts/marca.mjs logo <arquivo> <projeto>`. Cores: `node <skill>/scripts/marca.mjs cores "#hex,#hex" <projeto>`.
O script grava `marca.json`, propõe os papéis das cores e aplica no projeto. Confira os alertas, escolha as fontes
(`node <skill>/scripts/fonte.mjs <projeto> "Família" 400,700`), ajuste o `marca.json` se precisar e rode
`node <skill>/scripts/marca.mjs aplicar <projeto>`. Sem material: a paleta e as fontes da Direção.

### 3. Cenas, uma por uma
Leia `referencias/cenas.md` (como escrever o `index.html` e a composição) e `referencias/regua.md` antes da primeira
cena. Para cada cena do roteiro:
1. Escreva a cena no `index.html` (HTML, CSS e o trecho da linha do tempo), com os tempos na tabela `T` e a janela na
   tabela `CENAS`. O palco e o objeto vêm primeiro, em tela cheia; o texto mora neles.
2. `node <skill>/scripts/hf.mjs check` na pasta do projeto: zero erro. Aviso de área segura ou de sobreposição se
   resolve na hora; outros avisos, leia e decida.
3. `node <skill>/scripts/prancha.mjs <projeto> --cena <n>` tira três quadros da cena (começo, meio e fim). Leia a
   imagem e passe a lista de reprovação. Cena reprovada é refeita (outro enquadramento, outra escala, o objeto no lugar
   do cartão) e fotografada de novo.
4. Abra a prancha para ela e descreva em duas linhas o que acontece em movimento ("o pão desliza e pousa no balcão, o
   '6h' gigante aparece atrás dele e a câmera recua"). Pergunte se aprova ou o que mudar.
5. Se ela pedir para ver mexendo, renderize um rascunho do vídeo como está (`render.mjs --rascunho`) e abra.

Ela pode dizer "aprova todas" ou "faz o resto direto": aí monte as cenas que faltam, tire a prancha de todas
(`prancha.mjs <projeto> --todas`), passe a lista de reprovação em cada linha e siga.

### 4. Montagem
Leia `referencias/montagem.md`. Escolha o andamento da trilha, ponha os acontecimentos na grade da batida
(`node <skill>/scripts/sons.mjs grade --bpm <n> --duracao <s>`), varie entradas e trocas, câmera que nunca para, luz de
um lado do palco, grão leve. Preencha a tabela `SONS` (a trilha e um som em cada movimento) e rode
`node <skill>/scripts/sons.mjs colocar <projeto>`.

### 5. Render e autoconferência
`node <skill>/scripts/render.mjs <projeto>`: confere, renderiza, acerta o volume em -14 LUFS e mede (parado, ritmo,
área lisa, letra, volume, texto). Depois faça a autoconferência de `referencias/regua.md`: leia
`conferencia/folha.jpg` e `conferencia/ritmo.jpg` e escreva `conferencia/AUTOCONFERENCIA.md`. Cena reprovada ou medida
fora da régua: refaça, renderize e confira de novo. **Pronto quando a última autoconferência tem os 16 quadros em
"passa" e todas as medidas dentro da régua.** Só então o vídeo vai para ela.

### 6. Entrega
Abra o vídeo (`abrir.mjs`) e diga, em poucas linhas: onde está o arquivo, a ideia do vídeo numa frase, e uma sugestão
do que dá para pedir (outra versão de cor, quadrado para o feed, mais curto para anúncio, com a foto dela no palco).
Mudança pedida depois volta à etapa certa: direção e texto na 1 e na 3, som e trocas na 4.

## Quando o caminho muda
- **Ajuste num vídeo que já existe:** abra o projeto (a pasta com o `index.html`), mude só o que ela pediu e volte à
  etapa 5.
- **Outro formato do mesmo vídeo:** `novo.mjs` com `--formato quadrado` ou `horizontal`, copie as cenas e refaça o
  layout para o quadro novo (a área segura muda; veja `referencias/cenas.md`).
- **Ela mandou um vídeo ou foto dela:** vira o palco ou uma peça da cena (`<video>` ou `<img>` em `assets/`), com as
  regras de mídia de `referencias/cenas.md`. Passadas de pós para vídeo dela (rampa de velocidade, texto que segue quem
  se mexe): `node <skill>/scripts/pos.mjs`. Nada é gerado por I.A.
- **Narração:** o MotionMaker não gera voz. Se ela gravar a própria voz, o arquivo entra como `<audio>` e as cenas se
  prendem aos tempos da fala (`referencias/montagem.md`, seção Narração).
- **O render não roda** (navegador que não abre, máquina sem memória): `node <skill>/scripts/hf.mjs doctor`, leia,
  explique a ela em uma frase e siga a correção. Rascunho (`--rascunho`) pede menos da máquina.

## Referências (leia na etapa)
| Arquivo | Para |
|---|---|
| `referencias/direcao.md` | as seis decisões de diretor, desenhar o objeto sem gerar imagem, o que tira a cara de modelo |
| `referencias/tecnicas.md` | o repertório de técnicas, com quando usar, os blocos e as medidas |
| `referencias/roteiro.md` | padrões, estrutura, texto de tela e o formato do `ROTEIRO.md` |
| `referencias/marca.md` | cores, fontes, logo, contraste, sem material |
| `referencias/cenas.md` | como escrever o `index.html`, a composição, a área segura, as armadilhas do motor |
| `referencias/montagem.md` | ritmo na grade, variedade, trocas, câmera, trilha e efeitos, acabamento de entrega |
| `referencias/regua.md` | a lista de reprovação, as medidas e a autoconferência |
| `referencias/biblioteca.md` | todos os blocos de animação (`Estudio`, `Acab`, `Efeitos`) com valores típicos |
