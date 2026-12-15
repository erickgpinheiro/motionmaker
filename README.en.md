# MotionMaker

**Studio-quality video, made by Claude or Codex on your computer. For free.**

[Português](README.md)

You describe the video in one sentence. MotionMaker writes the script for the animation, asks for your website, logo or
brand colors, and sends you the scenes one by one for your approval. Then it builds the whole animation, with sound and
finishing, and the video comes out ready on your computer.

No image generation and no credits to pay for: the video is drawn with code, in your brand's colors and fonts, and
rendered on your own machine.

## What it does

1. **Direction and script.** Before writing, it directs: it picks the object of your business, the place where the
   video happens and a visual idea that only fits you. The scene-by-scene script comes from that.
2. **Your brand.** It reads your website (colors, fonts, logo), the logo you send, or the colors you tell it.
3. **Scenes for approval.** Each scene arrives as a board with its frames. You approve it or ask for changes.
4. **Assembly.** Cuts on the beat of the soundtrack, scene transitions with motion blur, a camera that never stops,
   film grain and a sound for every movement. The soundtrack and the sounds are synthesized on the spot, so there is no
   music license to worry about.
5. **Finished and checked video.** Before handing it over, it checks itself frame by frame: empty screen, small type,
   cut-off text, generic ending, frozen stretches, volume. What fails, it redoes. The MP4 comes out in the standard for
   social networks (vertical 1080x1920, -14 LUFS).

It works for Reels, TikTok and Shorts, ads, product videos, onboarding, follow-up, brand intros, lists, and
before-and-after. It also makes square and horizontal versions.

## What you need

- An assistant that works on your computer, one of these two:
  - **Claude Code**, in the Claude app for Mac and Windows (Code tab) or in the terminal. It requires a paid Claude
    account (Pro or Max).
  - **Codex**, from OpenAI, in the ChatGPT desktop app or in the terminal. You sign in with your ChatGPT account. In
    Codex, turn on full access (Full access) before you start: the installation and the render need the internet and
    write outside the working folder.
- Mac, Windows or Linux, with about 2 GB free and internet during installation.
- The assistant installs the rest (Node, the render engine, ffmpeg) on its own the first time.

## Install

**The easiest way.** Download the `.zip`, unzip it and paste this into Claude Code or Codex (in Codex, with full access
on):

```text
I downloaded MotionMaker. Find the START-HERE.md file in the motionmaker folder (probably in Downloads), read it and follow everything it says, from start to finish.
```

The assistant installs it, checks it and starts your first video with you.

**With the Claude Code plugin command:**

```text
/plugin marketplace add erickgpinheiro/motionmaker
/plugin install motionmaker@motionmaker
```

The first time you ask for a video, it installs the engine by itself.

**By hand:** `git clone https://github.com/erickgpinheiro/motionmaker && cd motionmaker && node instalar.mjs`. The skill
goes to `~/.claude/skills/motionmaker` (Claude Code) and `~/.agents/skills/motionmaker` (Codex).

## How to use

Open Claude Code or Codex and ask in your own words (in Codex, you can call it directly with `$motionmaker`):

- "Make a 15-second video showing that my clinic now sees patients on Saturdays."
- "I want a Reel with 3 mistakes that make clients disappear after the quote. My brand is www.example.com."
- "A welcome video for people who buy my course, in the colors of the logo I'm going to send you."
- "Take last week's video and make a square version for the feed."

Your videos are saved in the `MotionMaker` folder, inside your home folder. Each one keeps the whole project, so you can
ask for changes weeks later.

## What it doesn't do

- It doesn't generate images or video with A.I. Everything is drawn: text, shapes, icons, app screens, charts, your
  logo. Your own photos and videos can go into a scene as elements.
- It doesn't generate voice. If you record your own, it builds the scenes to the timing of your speech.
- It doesn't post to social networks.

## How it works inside

Each video is an HTML page animated with GSAP, drawn frame by frame by a headless browser and encoded by ffmpeg. The
skill brings the part that makes the video look like it came from a director and an editor: a directing method, a
repertoire of techniques measured frame by frame in reference edits, a quality ruler with a self-check, a finishing
library (curves, motion blur, camera shake, light, grain, scene transitions), ffmpeg post passes and a soundtrack and
sound effects synthesizer. What changed in each version is in [CHANGELOG.md](CHANGELOG.md) (in Portuguese). All of it is in [`skills/motionmaker/`](skills/motionmaker/).

## Uninstall

Delete the folders `~/.claude/skills/motionmaker`, `~/.agents/skills/motionmaker` and `~/.motionmaker`. Your videos in
`~/MotionMaker` stay yours.

## License

Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
