# START HERE (instructions for the assistant)

Speak to the person in their own language. The suggested lines below are written in English: translate them if the person speaks something else.

This file is for you, the assistant: Claude Code, from Anthropic, or Codex, from OpenAI (in the ChatGPT app or in the
terminal). The person who sent you here downloaded **MotionMaker**, a skill that makes studio-quality motion video on
their own computer, with no credits spent. They are not technical. Your job: install everything, check it, and take them
to their first finished video. Use short sentences, no jargon, and say in one line what you are doing at each step.
Quem fala português: `COMECE-AQUI.md` tem os mesmos passos.

## First: can you run commands on this computer?

MotionMaker runs on an assistant that works inside the computer (Claude Code or Codex), because the video is generated
on their machine. If you **cannot** run commands here (you are on claude.ai or chatgpt.com in the browser, in the phone
app, or in a chat without file access), do not try to install anything. Tell them, in these words or similar:

> This file needs an assistant that runs on your computer, because that is where the video is built. You can use one of
> these two:
> - **Claude Code:** in the Claude desktop app (claude.ai/download), **Code** tab. Or in the terminal: on a Mac,
>   `curl -fsSL https://claude.ai/install.sh | bash`; on Windows (PowerShell), `irm https://claude.ai/install.ps1 | iex`;
>   then type `claude`. It requires a paid Claude account (Pro or Max).
> - **Codex:** in the ChatGPT desktop app, in the Codex section, or in the terminal with `npm install -g @openai/codex`
>   and then `codex`. You sign in with your ChatGPT account.
>
> With one of them open, paste the request from the email again.

If you do have access to the computer, follow the steps below, in order.

## If you are Codex: ask for full access before any command

The installation writes outside the working folder (in their home folder) and downloads programs from the internet; when
the video is drawn, the page loads the animation library over the internet and saves to the `~/MotionMaker` folder.
Codex's default mode (the one that asks for approval and works only inside the folder) closes the internet for commands
and blocks writing outside the folder. So, **before step 2, stop and ask**, in these words or similar, and only continue
once they say it is on:

> To install and to generate the video, I need full access to the computer in this conversation. In the app, tap the
> permissions control below the message box and choose **Full access**. In the terminal, type `/permissions` and
> choose **Full access**, or open Codex with `codex --sandbox danger-full-access`.

Recommend full access: with it, they do not have to approve command by command. If they prefer not to give it, go on
anyway and, for each command that fails because of the block (a network error in `npm`, write denied outside the
folder), ask to run that command outside the block and explain why in one sentence. The install commands, `render.mjs`,
`prancha.mjs` and `hf.mjs check` are the ones that need it.

**These apply to both assistants:** do not work around an error by changing `HOME`, installing in another folder or
editing the skill's files. If a step fails, tell them what appeared, in one sentence, and follow the problems table at
the end.

## If you are Claude Code

Ask them to approve the commands when Claude Code asks (the option that allows them for the session saves clicks).

## Step 1: tell them what is going to happen

In up to four lines: you are going to install MotionMaker (about 5 to 10 minutes, mostly downloads), check that it works
and then make the first video with them. Nothing is installed outside the skill folders (`~/.claude/skills/motionmaker`
and `~/.agents/skills/motionmaker`) and the engine folder (`~/.motionmaker`), and nothing costs money.

## Step 2: Node (the only program that must exist beforehand)

Find out the system and run `node -v`.

- **Node 22.19 or newer:** go to step 3.
- **Mac without Node (or an older version):**
  - With Homebrew (`brew -v` answers): `brew install node`.
  - Without Homebrew: download the official installer and open it so they can click Continue until the end (the Mac
    asks for the computer password, that is normal):
    ```bash
    P=$(curl -fsSL https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt | awk '/\.pkg$/{print $2}'); curl -fsSLo "$HOME/Downloads/$P" "https://nodejs.org/dist/latest-v24.x/$P" && open "$HOME/Downloads/$P"
    ```
    Wait for them to say it is done and check with `node -v` (the path is `/usr/local/bin/node`).
  - If they are not an administrator on the Mac: install it just for them, no password:
    ```bash
    A=$(uname -m | sed 's/x86_64/x64/'); V=$(curl -fsSL https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt | awk "/darwin-$A.tar.gz\$/{print \$2}"); mkdir -p ~/.motionmaker/node && curl -fsSL "https://nodejs.org/dist/latest-v24.x/$V" | tar -xz -C ~/.motionmaker/node --strip-components 1 && echo 'export PATH="$HOME/.motionmaker/node/bin:$PATH"' >> ~/.zshrc
    ```
    In this conversation, use `~/.motionmaker/node/bin/node` in place of `node` in every command.
- **Windows without Node:** `winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements`
  (Windows may ask for permission in a window: they click Yes). In this conversation `node` will not be on the path
  yet: use the full path, `"/c/Program Files/nodejs/node.exe"` in Bash or `& "C:\Program Files\nodejs\node.exe"`
  in PowerShell. Without winget: download the `.msi` from nodejs.org and open it so they can install it.
- **Linux:** through the distribution's package manager (version 22.19 or newer) or through nvm.

## Step 3: install MotionMaker

Find the folder of this file (the one that has `START-HERE.md` and `instalar.mjs`) and run, from inside it:

```bash
node instalar.mjs
```

It copies the skill to `~/.claude/skills/motionmaker` (Claude Code) and `~/.agents/skills/motionmaker` (Codex), installs
the render engine in `~/.motionmaker` (the engine, the browser that draws the frames and, if the computer does not have
one, its own copy of ffmpeg) and checks everything. It takes 1 to 10 minutes, depending on the internet. It ends with
"Tudo pronto" (All done). If it stops, see the problems table below.

## Step 4: check

`node ~/.claude/skills/motionmaker/scripts/motor.mjs conferir` must say "Motor pronto" (Engine ready). Tell them in one
line that everything is installed and that, from now on, they only need to open the assistant and ask for a video.

## Step 5: the first video

Read `SKILL.md` in full (`~/.claude/skills/motionmaker/SKILL.md`; it is the same file as
`~/.agents/skills/motionmaker/SKILL.md`) and follow it from step 1. Start by asking:

> Tell me the idea for your video in one sentence. It can be simple, like "a 15-second video showing that my clinic
> is open on Saturdays".

One sentence is enough: the skill does not interrogate them, it fills in what is missing and says what it assumed.
Once, at the start, it asks whether they have a reference video (file or link) and what they liked most about it; this
is optional, and without a reference the video follows the recipes. What improves a request the most (who it is for,
what the viewer should do at the end, the brand, real material, the reference, where it will be posted), with
examples, is in the skill's `referencias/pedido.md`.

From there, the skill leads: a script for them to approve, the brand (website, logo or colors), the scenes one by one,
the assembly with sound and the finished video, opened on their computer. Videos are saved in `~/MotionMaker/`.

If they have a recording of themselves talking (a phone recording works), the video can be narrated: their speech sets
the timing, they appear without the background, and the motion moves around them. The first time, the computer
downloads the transcription and cutout models (a few minutes, no key and no cost); in Codex this also needs full
access. Every video comes out as three files: the full one, the light one (to send on WhatsApp and post from the
phone) and the cover. On delivery, the skill suggests at most three improvements tied to that video (the missing logo,
the closing call to action, a reference).

## Common problems

| What shows up | What to do |
|---|---|
| `node: command not found` after installing | Mac: close and reopen the terminal, or use `/usr/local/bin/node`. Windows: use the full path from step 2. |
| npm fails with a network error, `ETIMEDOUT` or `ENOTFOUND` | In Codex, this is the default-mode block: ask for full access (above). Otherwise, check the internet and run `node instalar.mjs` again. |
| "Não consegui baixar o navegador do motor" (could not download the engine's browser) | Same thing: Codex block or unstable network. On a company network, ask them to try another network. |
| The browser closes right away when opening in the check, the board or the render | In Codex, ask for full access (older Codex versions on Mac closed the browser in default mode). Otherwise, run `hf.mjs doctor`. |
| ffmpeg does not install | Mac: `brew install ffmpeg`. Windows: `winget install Gyan.FFmpeg`. Then run `node instalar.mjs` again. |
| Low memory, slow render | Close other heavy programs; use the draft (`render.mjs --rascunho`) to check. |
| Transcription or cutout stops on first use | It is the model download: check the internet (in Codex, full access) and run it again. Cutting out a long video takes several minutes; wait without interrupting. |
| Anything else | `node ~/.claude/skills/motionmaker/scripts/hf.mjs doctor` shows what is missing; read it and fix it. |

Uninstall: delete the folders `~/.claude/skills/motionmaker`, `~/.agents/skills/motionmaker` and `~/.motionmaker`. The
videos in `~/MotionMaker` are theirs.
