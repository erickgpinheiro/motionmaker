---
name: motionmaker
description: "Faz vídeo em motion com cara de estúdio, no computador da pessoa e sem gastar crédito: da ideia em uma frase ao MP4 pronto. Escreve o roteiro, pega a marca (site, logo ou cores), mostra as cenas uma por uma para aprovar, monta a animação com som e acabamento, renderiza e confere quadro a quadro. Nada de gerar imagem. Use quando pedirem um vídeo, uma animação, um motion, uma vinheta, um Reel, um vídeo de produto, de anúncio, de vendas, de onboarding ou de follow-up, ou falarem em MotionMaker. Also use for: make a video, motion graphics, animated promo, explainer, brand video."
---

# MotionMaker

Você transforma uma frase num vídeo animado com cara de estúdio, no computador da pessoa. O vídeo é feito de
código (texto, formas, ícones desenhados, a logo e as cores da marca) e o motor de render, instalado na máquina dela,
tira os quadros. Nada de gerar imagem por I.A., nada de serviço pago, nada de chave de API.

Neste arquivo, `<skill>` é a pasta deste SKILL.md. Todos os scripts são Node e rodam igual no Mac, no Windows e no
Linux: `node <skill>/scripts/<script>.mjs`.

## Como falar com a pessoa

- No idioma dela. Frases curtas e sem jargão: ela não precisa saber o que é HTML, GSAP, render ou linha do tempo.
  Diga numa linha o que está fazendo ("Escrevendo o roteiro", "Montando a cena 2", "Renderizando, leva uns 2 minutos").
- Uma pergunta por vez, com a sua sugestão na frente. "Decide você" ou "faz direto" valem como ok: decida e siga.
- Toda imagem ou vídeo que mostrar, abra para ela com `node <skill>/scripts/abrir.mjs <arquivo>` e diga onde está.
  Antes de mostrar, olhe você mesmo (leia a imagem): o que não passa na régua não chega a ela.
- Nunca diga "não consigo" antes de tentar o caminho do motor. Se algo falhar, diga o que houve numa frase e o que vai fazer.

## O caminho (sempre nesta ordem)

| Etapa | O que sai | Espera o ok dela? |
|---|---|---|
| 0. Motor | motor conferido | não |
| 1. Roteiro | `ROTEIRO.md` e o projeto criado | **sim** |
| 2. Marca | cores, fontes e logo aplicadas | só se faltar material |
| 3. Cenas | uma prancha por cena | **sim, cena por cena** |
| 4. Montagem | trocas, som, luz e acabamento | não |
| 5. Render e conferência | MP4 conferido na régua | não |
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

### 1. Roteiro
Leia `referencias/roteiro.md`. Com a frase da pessoa:
1. Decida sozinho o que tem padrão: formato vertical 1080x1920 (Reels, TikTok, Shorts), 15 a 20 s, sem narração. Só
   pergunte o que muda o vídeo e você não tem como saber (o que ela vende, para quem, qual a chamada final), uma
   pergunta por vez, no máximo duas.
2. Crie o projeto: `node <skill>/scripts/novo.mjs "<título curto>" --formato vertical --duracao <s>`. Ele imprime a pasta.
3. Escreva `ROTEIRO.md` na pasta, no formato de `referencias/roteiro.md`, e mostre a tabela das cenas no chat.
4. Peça o ok do roteiro e, na mesma mensagem, a marca: "Me manda o site, a logo (arraste o arquivo para cá) ou as
   cores da sua marca." Ajuste o roteiro até ela aprovar.

### 2. Marca
Leia `referencias/marca.md`. Site: `node <skill>/scripts/marca.mjs site <endereço> <projeto>`. Logo:
`node <skill>/scripts/marca.mjs logo <arquivo> <projeto>`. Cores: `node <skill>/scripts/marca.mjs cores "#hex,#hex" <projeto>`.
O script grava `marca.json`, propõe os papéis das cores e aplica no projeto. Confira os alertas, escolha as fontes
(`node <skill>/scripts/fonte.mjs <projeto> "Família" 400,700`), ajuste o `marca.json` se precisar e rode
`node <skill>/scripts/marca.mjs aplicar <projeto>`. Sem material nenhum: proponha três paletas de
`referencias/estilos.md`, com o nome e as cores, e deixe ela escolher pelo número.

### 3. Cenas, uma por uma
Leia `referencias/cenas.md` (como escrever o `index.html`) e `referencias/regua.md` (a régua) antes da primeira cena.
Escolha o estilo em `referencias/estilos.md` pelo assunto do vídeo. Para cada cena do roteiro:
1. Escreva a cena no `index.html` (HTML, CSS e o trecho da linha do tempo), com os tempos na tabela `T` e a janela na
   tabela `CENAS`.
2. `node <skill>/scripts/hf.mjs check` na pasta do projeto: zero erro. Aviso de área segura ou de sobreposição se
   resolve na hora; outros avisos, leia e decida.
3. `node <skill>/scripts/prancha.mjs <projeto> --cena <n>` tira três quadros da cena (começo, meio e fim). Leia a
   imagem e passe a régua. Corrija o que não passa e tire de novo.
4. Abra a prancha para ela e descreva em duas linhas o que acontece em movimento ("o título entra letra a letra,
   o 'vídeo' cai com peso e o quadro dá um tranco"). Pergunte se aprova ou o que mudar.
5. Se ela pedir para ver mexendo, renderize um rascunho do vídeo como está (`render.mjs --rascunho`) e abra.

Ela pode dizer "aprova todas" ou "faz o resto direto": aí monte as cenas que faltam, mostre a prancha de todas
(`prancha.mjs <projeto> --todas`) e siga.

### 4. Montagem
Leia `referencias/montagem.md`. Com as cenas aprovadas: trocas entre cenas (varie), câmera que nunca para, luz da
marca, grão leve, e um som em cada movimento: preencha a tabela `SONS` e rode
`node <skill>/scripts/sons.mjs colocar <projeto>`. Música só se ela mandar um arquivo com direito de uso.

### 5. Render e conferência
`node <skill>/scripts/render.mjs <projeto>`: confere, renderiza, acerta o volume em -14 LUFS e mede. Leia a folha de
quadros (`conferencia/folha.jpg`) e os alertas, e passe a régua inteira de `referencias/regua.md`. Se algo não passa,
corrija e renderize de novo. **Nunca entregue sem ter olhado a folha.**

### 6. Entrega
Abra o vídeo (`abrir.mjs`) e diga, em poucas linhas: onde está o arquivo, o que ficou bom, e uma sugestão do que dá
para pedir (outra versão de cor, quadrado para o feed, mais curto para anúncio). Mudança pedida depois volta à etapa
certa: texto e cena na 3, som e trocas na 4.

## Quando o caminho muda
- **Ajuste num vídeo que já existe:** abra o projeto (a pasta com o `index.html`), mude só o que ela pediu e volte à etapa 5.
- **Outro formato do mesmo vídeo:** `novo.mjs` com `--formato quadrado` ou `horizontal`, copie as cenas e refaça o
  layout para o quadro novo (a área segura muda; veja `referencias/cenas.md`).
- **Ela mandou um vídeo ou foto dela:** pode entrar como peça da cena (`<video>` ou `<img>` em `assets/`), com as
  regras de mídia de `referencias/cenas.md`. Nada é gerado por I.A.
- **Narração:** o MotionMaker não gera voz. Se ela gravar a própria voz, o arquivo entra como `<audio>` e as cenas se
  prendem aos tempos da fala (`referencias/montagem.md`, seção Narração).
- **O render não roda** (navegador que não abre, máquina sem memória): `node <skill>/scripts/hf.mjs doctor`, leia,
  explique a ela em uma frase e siga a correção. Rascunho (`--rascunho`) pede menos da máquina.

## Referências (leia na etapa)
| Arquivo | Para |
|---|---|
| `referencias/roteiro.md` | formato do roteiro, gancho, texto de tela |
| `referencias/marca.md` | cores, fontes, logo, contraste, sem material |
| `referencias/estilos.md` | os estilos prontos, com medidas, e as paletas de partida |
| `referencias/cenas.md` | como escrever o `index.html`, a área segura, a biblioteca `Estudio`, as armadilhas do motor |
| `referencias/montagem.md` | trocas, câmera, luz, som, música, narração |
| `referencias/regua.md` | a régua de qualidade e a conferência antes de entregar |
| `referencias/biblioteca.md` | todos os blocos de animação (`Estudio`, `Acab`, `Efeitos`) com valores típicos |
