# COMECE AQUI (instruções para o assistente)

Este arquivo é para você, o assistente: o Claude Code, da Anthropic, ou o Codex, da OpenAI (no app do ChatGPT ou no
terminal). A pessoa que te mandou aqui baixou o **MotionMaker**, uma skill que faz vídeo em motion com cara de estúdio,
no computador dela e sem gastar crédito. Ela não é técnica. Seu trabalho: instalar tudo, conferir, e levar ela até o
primeiro vídeo pronto. Fale com ela no idioma dela, em frases curtas, sem jargão, e diga numa linha o que está fazendo a
cada passo. English speakers: `START-HERE.md` has the same steps in English.

## Antes de tudo: você consegue rodar comandos neste computador?

O MotionMaker roda num assistente que trabalha dentro do computador (o Claude Code ou o Codex), porque o vídeo é
gerado na máquina dela. Se você **não** tem como rodar comandos aqui (está no claude.ai ou no chatgpt.com pelo
navegador, no app do celular, ou num chat sem acesso aos arquivos), não tente instalar nada. Diga a ela, com estas
palavras ou parecidas:

> Este arquivo precisa de um assistente que rode no seu computador, porque é nele que o vídeo é montado. Dá para usar
> um destes dois:
> - **Claude Code:** no app do Claude para computador (claude.ai/download), aba **Code**. Ou no terminal: no Mac,
>   `curl -fsSL https://claude.ai/install.sh | bash`; no Windows (PowerShell), `irm https://claude.ai/install.ps1 | iex`;
>   depois digite `claude`. Pede uma conta paga do Claude (Pro ou Max).
> - **Codex:** no app do ChatGPT para computador, na parte do Codex, ou no terminal com `npm install -g @openai/codex` e
>   depois `codex`. Entra com a sua conta do ChatGPT.
>
> Com um deles aberto, cole de novo o pedido que veio no e-mail.

Se você tem acesso ao computador, siga os passos abaixo, na ordem.

## Se você é o Codex: peça o acesso total antes de qualquer comando

A instalação grava fora da pasta de trabalho (na pasta pessoal dela) e baixa programas da internet; na hora de
desenhar o vídeo, a página carrega a biblioteca de animação pela internet e grava na pasta `~/MotionMaker`. O modo
padrão do Codex (o que pede aprovação e trabalha só dentro da pasta) fecha a internet para os comandos e bloqueia a
gravação fora da pasta. Por isso, **antes do passo 2, pare e peça**, com estas palavras ou parecidas, e só continue
quando ela disser que ligou:

> Para instalar e para gerar o vídeo, eu preciso de acesso total ao computador nesta conversa. No app, toque no
> controle de permissões embaixo da caixa de mensagem e escolha **Full access** (acesso total). No terminal, digite
> `/permissions` e escolha **Full access**, ou abra o Codex com `codex --sandbox danger-full-access`.

Recomende o acesso total: com ele, ela não precisa aprovar comando por comando. Se ela preferir não dar, siga assim
mesmo e, a cada comando que falhar por causa do bloqueio (erro de rede no `npm`, gravação negada fora da pasta), peça
para rodar aquele comando fora do bloqueio e explique por quê numa frase. Os comandos de instalação, `render.mjs`, `prancha.mjs` e `hf.mjs check` são
os que precisam.

**Valem para os dois assistentes:** não contorne erro mudando o `HOME`, instalando em outra pasta ou editando os
arquivos da skill. Se um passo falhar, diga a ela o que apareceu, numa frase, e siga a tabela de problemas no fim.

## Se você é o Claude Code

Peça a ela para aprovar os comandos quando o Claude Code perguntar (a opção que permite durante a sessão poupa cliques).

## Passo 1: conte o que vai acontecer

Em até quatro linhas: você vai instalar o MotionMaker (uns 5 a 10 minutos, quase tudo download), conferir que funciona
e, em seguida, fazer o primeiro vídeo com ela. Nada é instalado fora das pastas da skill (`~/.claude/skills/motionmaker`
e `~/.agents/skills/motionmaker`) e da pasta do motor (`~/.motionmaker`), e nada é pago.

## Passo 2: o Node (o único programa que precisa existir antes)

Descubra o sistema e rode `node -v`.

- **Node 22.19 ou mais novo:** siga para o passo 3.
- **Mac sem Node (ou mais velho):**
  - Com Homebrew (`brew -v` responde): `brew install node`.
  - Sem Homebrew: baixe o instalador oficial e abra para ela clicar em Continuar até o fim (o Mac pede a senha do
    computador, é normal):
    ```bash
    P=$(curl -fsSL https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt | awk '/\.pkg$/{print $2}'); curl -fsSLo "$HOME/Downloads/$P" "https://nodejs.org/dist/latest-v24.x/$P" && open "$HOME/Downloads/$P"
    ```
    Espere ela dizer que terminou e confira com `node -v` (o caminho é `/usr/local/bin/node`).
  - Se ela não for administradora do Mac: instale só para ela, sem senha:
    ```bash
    A=$(uname -m | sed 's/x86_64/x64/'); V=$(curl -fsSL https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt | awk "/darwin-$A.tar.gz\$/{print \$2}"); mkdir -p ~/.motionmaker/node && curl -fsSL "https://nodejs.org/dist/latest-v24.x/$V" | tar -xz -C ~/.motionmaker/node --strip-components 1 && echo 'export PATH="$HOME/.motionmaker/node/bin:$PATH"' >> ~/.zshrc
    ```
    Nesta conversa, use `~/.motionmaker/node/bin/node` no lugar de `node` em todos os comandos.
- **Windows sem Node:** `winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements`
  (o Windows pode pedir permissão numa janela: ela clica em Sim). Nesta conversa o `node` ainda não aparece no
  caminho: use o caminho inteiro, `"/c/Program Files/nodejs/node.exe"` no Bash ou `& "C:\Program Files\nodejs\node.exe"`
  no PowerShell. Sem winget: baixe o `.msi` em nodejs.org e abra para ela instalar.
- **Linux:** pelo gerenciador de pacotes da distribuição (versão 22.19 ou mais nova) ou pelo nvm.

## Passo 3: instalar o MotionMaker

Ache a pasta deste arquivo (a que tem `COMECE-AQUI.md` e `instalar.mjs`) e rode, de dentro dela:

```bash
node instalar.mjs
```

Ele copia a skill para `~/.claude/skills/motionmaker` (Claude Code) e `~/.agents/skills/motionmaker` (Codex), instala o
motor de render em `~/.motionmaker` (o motor, o navegador que desenha os quadros e, se o computador não tiver, uma cópia
própria do ffmpeg) e confere. Leva de 1 a 10 minutos, conforme a internet. Termina com "Tudo pronto". Se parar, veja a
tabela de problemas abaixo.

## Passo 4: conferir

`node ~/.claude/skills/motionmaker/scripts/motor.mjs conferir` tem de dizer "Motor pronto". Conte a ela numa linha que
está tudo instalado e que, daqui para a frente, basta abrir o assistente e pedir um vídeo.

## Passo 5: o primeiro vídeo

Leia o `SKILL.md` da skill inteiro (`~/.claude/skills/motionmaker/SKILL.md`; é o mesmo arquivo em
`~/.agents/skills/motionmaker/SKILL.md`) e siga a partir da etapa 1. Comece perguntando:

> Me conta a ideia do seu vídeo em uma frase. Pode ser simples, tipo "um vídeo de 15 segundos mostrando que a minha
> clínica atende no sábado".

Uma frase basta: a skill não faz interrogatório, completa o que falta e diz o que assumiu. Uma vez, no começo, ela
pergunta se a pessoa tem um vídeo de referência (arquivo ou link) e o que mais gostou nele; é opcional, e sem
referência o vídeo segue pelas receitas. O que mais melhora o pedido (para quem é, o que fazer no fim, a marca, o
material real, a referência, onde vai postar), com exemplos, está em `referencias/pedido.md` da skill.

A partir daí, a skill conduz: roteiro para ela aprovar, a marca (site, logo ou cores), as cenas uma por uma, a
montagem com som e o vídeo pronto, aberto no computador dela. Os vídeos ficam em `~/MotionMaker/`.

Se ela tem uma gravação dela falando (do celular serve), o vídeo pode ser narrado: a fala dela manda no tempo, ela
aparece sem o fundo e o motion entra em volta. Na primeira vez, o computador baixa os modelos de transcrição e de
recorte (alguns minutos, sem chave e sem custo); no Codex, isso também pede o acesso total. Cada vídeo sai em três
arquivos: o inteiro, o leve (para mandar no WhatsApp e postar pelo celular) e a capa. Na entrega, a skill sugere no
máximo três melhorias ligadas àquele vídeo (a logo que faltou, a chamada do fim, uma referência).

## Problemas comuns

| O que aparece | O que fazer |
|---|---|
| `node: command not found` depois de instalar | Mac: feche e abra o terminal, ou use `/usr/local/bin/node`. Windows: use o caminho inteiro do passo 2. |
| O npm falha com erro de rede, `ETIMEDOUT` ou `ENOTFOUND` | No Codex, é o bloqueio do modo padrão: peça o acesso total (acima). Fora isso, confira a internet e rode `node instalar.mjs` de novo. |
| "Não consegui baixar o navegador do motor" | Mesma coisa: bloqueio do Codex ou rede instável. Em rede de empresa, peça para tentar em outra rede. |
| O navegador fecha logo ao abrir no check, na prancha ou no render | No Codex, peça o acesso total (versões antigas do Codex no Mac fechavam o navegador no modo padrão). Fora isso, rode `hf.mjs doctor`. |
| O ffmpeg não instala | Mac: `brew install ffmpeg`. Windows: `winget install Gyan.FFmpeg`. Depois rode `node instalar.mjs` de novo. |
| Pouca memória, render lento | Feche outros programas pesados; use o rascunho (`render.mjs --rascunho`) para conferir. |
| A transcrição ou o recorte param no primeiro uso | É o download do modelo: confira a internet (no Codex, o acesso total) e rode de novo. O recorte de um vídeo longo leva vários minutos; espere sem interromper. |
| Qualquer outra coisa | `node ~/.claude/skills/motionmaker/scripts/hf.mjs doctor` mostra o que falta; leia e corrija. |

Desinstalar: apague as pastas `~/.claude/skills/motionmaker`, `~/.agents/skills/motionmaker` e `~/.motionmaker`. Os
vídeos em `~/MotionMaker` são dela.
