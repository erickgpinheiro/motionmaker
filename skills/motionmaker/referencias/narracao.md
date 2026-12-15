# Narração: a gravação dela ou a voz gratuita do computador

O vídeo narrado fica preso à fala (cada coisa entra na palavra que a nomeia). A fala pode vir de dois lugares:

1. **A gravação dela** (o melhor): celular serve. Siga "Como gravar a sua narração", abaixo, e depois "Narração" em
   `montagem.md`.
2. **A voz gratuita do computador** (provisória): quando ela não quer ou não pode gravar agora. O MotionMaker não paga
   voz nem manda texto para fora; usa o que roda de graça na máquina dela (`scripts/narrar.mjs`).

## Quando oferecer a voz gratuita

Só quando ela pedir narração e disser que não quer gravar, ou quiser ver o vídeo andando antes de gravar. Nunca troque
a gravação dela pela voz de máquina por conta própria. Diga uma vez, antes de gerar, com estas palavras ou parecidas:

> Posso pôr uma voz do próprio computador, de graça. É voz de máquina: dá para entender, mas soa robótica e não tem o
> seu jeito de falar. Serve para ver o vídeo pronto e para um teste. Se você gravar a fala no celular (leva uns 5
> minutos, te passo como), o vídeo fica bem melhor, e eu troco a voz sem refazer as cenas.

Se ela aceitar, gere. Na entrega, repita numa linha que a voz é provisória e ofereça a troca pela gravação dela.

## Gerar a voz gratuita

1. **Roteiro por batida.** Escreva a fala em `roteiro-fala.txt` na pasta do projeto, uma batida por linha, com
   `[nome]` opcional no começo. Frases curtas, uma ideia por frase, e cada uma dizendo o nome da coisa que vai aparecer
   (é onde o motion se prende). Escreva número por extenso como se fala ("dez mil quilômetros"): a voz lê o que está
   escrito, e o `legenda.mjs` devolve o algarismo na legenda. Sigla que se soletra vai com as letras separadas.
2. **Veja o que a máquina tem:** `node <skill>/scripts/narrar.mjs --listar`.
3. **Gere:** `node <skill>/scripts/narrar.mjs roteiro-fala.txt --projeto <pasta>`. Ele tenta os motores do melhor para
   o pior e cai para o seguinte quando um falta ou falha. Escreve `assets/voz.mp3` (ou `.wav` sem ffmpeg),
   `assets/batidas.json` (início e fim de cada batida), `transcript.json` (o tempo de cada palavra, do texto exato do
   roteiro) e imprime a tabela. Opções: `--motor <nome>`, `--voz <id>`, `--velocidade 1.1` (um pouco mais rápido costuma
   soar menos arrastado), `--pausa 0.35` (silêncio entre batidas), `--inicio 0.4` (folga antes da primeira palavra).
4. **Prenda o vídeo à fala:** `node <skill>/scripts/legenda.mjs transcript.json --projeto <pasta> --escrever-t` e siga
   "Narração" em `montagem.md` do passo 3 em diante (`S.fala`, `S.t("palavra")`, `S.legenda`, som com voz). A duração
   do projeto é o fim da fala mais 1,5 s.
5. **Base com tabela T de nomes** (as bases de `bases/`): não troque a tabela pelos nomes das palavras. Prenda cada
   acontecimento principal da base a uma palavra (o termo, o número, a marca) e estique o resto da cena entre essas
   âncoras, mantendo a ordem. A cena nova de cada batida começa no início da batida (`assets/batidas.json`).
6. **Ouça antes de mostrar:** nome próprio, marca e palavra estrangeira costumam sair errados. Troque a grafia no
   roteiro até a voz acertar ("Uber" pode virar "Úber") e gere de novo; o `--motor` e a `--voz` ficam os mesmos para a
   voz não mudar no meio.

O tempo de cada palavra é estimado pelo próprio áudio (as pausas da fala casadas com a pontuação, o resto pelo tamanho
da palavra). Fica a menos de um décimo de segundo na maioria das palavras, o que basta para prender o motion. Se o
transcritor estiver instalado, `hf.mjs transcribe assets/voz.wav` mede de verdade; confira os nomes que ele errar.

## Os motores, do melhor para o pior

| Motor | Onde | Como fica | O que precisa |
|---|---|---|---|
| `kokoro` | Mac, Windows, Linux | voz neural, fala corrida; a mais próxima de gente entre as gratuitas | Python com `pip install kokoro-onnx soundfile`; o primeiro uso baixa uns 340 MB (o `tts` do próprio motor) |
| `piper` | Mac, Windows, Linux | voz neural leve, sotaque brasileiro, um pouco metálica; gera em 1 s | `pip install piper-tts` e uma voz `pt_BR-faber-medium.onnx` (com o `.onnx.json`, uns 60 MB) em `~/.motionmaker/piper/` |
| `say` | Mac | voz de leitor de tela: clara e robótica | nada; a voz Luciana já vem. A versão "Melhorada" (Ajustes > Acessibilidade > Conteúdo falado > Gerenciar vozes) soa melhor |
| `sapi` | Windows | voz do sistema (Maria), parecida com a do Mac | uma voz Português (Brasil) instalada em Configurações > Hora e idioma > Fala |
| `espeak` | Linux | robótica, de leitor de tela; só para conferir tempo | `sudo apt install espeak-ng` |

Instalar Python, `kokoro-onnx` ou `piper` só se ela quiser: explique em uma linha o que é e quanto baixa. Se nada
existir e ela não quiser instalar, o caminho é gravar (abaixo); o script diz isso sozinho.

## Como gravar a sua narração

Mande a ela, numa mensagem só, o roteiro por batida e esta lista:

- **O roteiro na mão**, uma batida por vez. Leia em voz alta uma vez antes; troque o que não soar como você fala.
- **Celular perto da boca:** um palmo, um pouco abaixo do queixo, para o sopro não bater no microfone. O gravador de voz
  do celular serve; fone com microfone também.
- **Lugar com tecido:** quarto com cama e cortina, carro parado ou na frente do guarda-roupa aberto. Sala vazia,
  banheiro e cozinha ecoam. Ventilador e ar desligados.
- **Um segundo de silêncio** antes de começar e depois de terminar.
- **Frases curtas, em tom de conversa,** como quem explica a um cliente no balcão. Sorrir de leve muda a voz.
- **Errou? Repete só a frase** e segue. Pode mandar várias tentativas da mesma batida; o corte é feito depois.
- **Um trecho ruim não pede gravar tudo:** regrave só aquela batida, no mesmo lugar e na mesma distância do celular.

Com o arquivo dela, siga "Narração" em `montagem.md` (`hf.mjs transcribe` e `legenda.mjs`). Se ela gravou batida por
batida em arquivos separados, junte na ordem com meio segundo entre elas antes de transcrever.
