# MotionMaker

**Vídeo com cara de estúdio, feito pelo Claude ou pelo Codex no seu computador. De graça.**

[English](README.en.md)

Você conta a ideia do vídeo numa frase. O MotionMaker escreve o roteiro da animação, pede o site, a logo ou as cores da
sua marca e te devolve as cenas, uma por uma, para você aprovar. Depois monta a animação inteira, com som e
acabamento, e o vídeo sai pronto aí no seu computador.

Sem gerar imagem e sem pagar crédito nenhum: o vídeo é desenhado com código, nas cores e nas fontes da sua marca, e
renderizado na sua máquina.

## O que ele faz

1. **Roteiro.** Da sua frase sai um roteiro cena a cena: o que aparece, o texto da tela, o movimento e o som.
2. **Sua marca.** Ele lê o seu site (cores, fontes, logo), a logo que você mandar ou as cores que você disser.
3. **Cenas para aprovar.** Cada cena chega numa prancha com os quadros dela. Você aprova ou pede ajuste.
4. **Montagem.** Trocas de cena com borrão de movimento, câmera que nunca para, luz da marca, grão de filme e um som
   em cada movimento. Os sons são sintetizados na hora, então não tem licença de música para se preocupar.
5. **Vídeo pronto e conferido.** Antes de te entregar, ele olha a folha de quadros e mede o vídeo: texto cortado,
   tela parada, volume. O MP4 sai no padrão das redes (vertical 1080x1920, -14 LUFS).

Serve para Reels, TikTok e Shorts, anúncio, vídeo de produto, de onboarding, de follow-up, vinheta de marca, lista,
antes e depois. Também faz quadrado e horizontal.

## Do que você precisa

- Um assistente que trabalhe no seu computador, um destes dois:
  - **Claude Code**, no app do Claude para Mac e Windows (aba Code) ou no terminal. Pede uma conta paga do Claude
    (Pro ou Max).
  - **Codex**, da OpenAI, no app do ChatGPT para computador ou no terminal. Entra com a sua conta do ChatGPT. No Codex,
    ligue o acesso total (Full access) antes de começar: a instalação e o render precisam de internet e gravam fora da
    pasta de trabalho.
- Mac, Windows ou Linux, com uns 2 GB livres e internet na instalação.
- O resto (Node, o motor de render, o ffmpeg) o próprio assistente instala na primeira vez.

## Instalar

**O jeito mais fácil.** Baixe o `.zip`, descompacte e cole no Claude Code ou no Codex (no Codex, com o acesso total
ligado):

```text
Baixei o MotionMaker. Procure o arquivo COMECE-AQUI.md na pasta motionmaker (deve estar em Downloads), leia e siga tudo o que ele diz, do começo ao fim.
```

O assistente instala, confere e já começa o primeiro vídeo com você.

**Pelo comando de plugin do Claude Code:**

```text
/plugin marketplace add erickgpinheiro/motionmaker
/plugin install motionmaker@motionmaker
```

Na primeira vez que você pedir um vídeo, ele instala o motor sozinho.

**À mão:** `git clone https://github.com/erickgpinheiro/motionmaker && cd motionmaker && node instalar.mjs`. A skill vai
para `~/.claude/skills/motionmaker` (Claude Code) e `~/.agents/skills/motionmaker` (Codex).

## Como usar

Abra o Claude Code ou o Codex e peça do seu jeito (no Codex, dá para chamar direto com `$motionmaker`):

- "Faz um vídeo de 15 segundos mostrando que a minha clínica agora atende aos sábados."
- "Quero um Reel com 3 erros que fazem o cliente sumir depois do orçamento. Minha marca é www.exemplo.com.br."
- "Vídeo de boas-vindas para quem compra o meu curso, nas cores da logo que vou te mandar."
- "Pega o vídeo da semana passada e faz uma versão quadrada para o feed."

Os vídeos ficam na pasta `MotionMaker`, dentro da sua pasta pessoal. Cada um tem o projeto inteiro: dá para pedir ajuste
semanas depois.

## O que ele não faz

- Não gera imagem nem vídeo por I.A. Tudo é desenhado: texto, formas, ícones, telas de app, gráficos, a sua logo.
  Foto e vídeo seus podem entrar como peça da cena.
- Não gera voz. Se você gravar a sua, ele monta as cenas no tempo da fala.
- Não posta nas redes.

## Como funciona por dentro

Cada vídeo é uma página HTML animada com GSAP, desenhada quadro a quadro por um navegador sem tela e codificada pelo
ffmpeg. A skill traz a parte que faz o vídeo parecer de editor: um processo de aprovação, uma régua de qualidade,
estilos medidos quadro a quadro em edições de referência, uma biblioteca de acabamento (curvas, borrão de movimento,
tremor de câmera, luz, grão, trocas de cena) e um sintetizador de efeitos sonoros. Tudo em
[`skills/motionmaker/`](skills/motionmaker/).

## Desinstalar

Apague as pastas `~/.claude/skills/motionmaker`, `~/.agents/skills/motionmaker` e `~/.motionmaker`. Seus vídeos em `~/MotionMaker` continuam seus.

## Licença

Apache 2.0. Veja [LICENSE](LICENSE) e [NOTICE](NOTICE).
