#!/usr/bin/env node
// Conferência do vídeo pronto: a folha de quadros (para você olhar) e as medidas que o olho não pega.
//
//   node conferir.mjs <video.mp4> [--projeto <pasta>]
//
// Mede: duração e tamanho, tempo parado (quadros que não mudam), o ritmo (acontecimentos e o maior intervalo sem
// nenhum), a área lisa de cada quadro da folha, volume (LUFS) e pico, e, com --projeto, o texto da tela (travessão,
// emoji, fecho de modelo) e as letras pequenas do index.html. Grava conferencia/folha.jpg (16 quadros em ordem, da
// esquerda para a direita), conferencia/ritmo.jpg (4 quadros por segundo) e conferencia/relatorio.json.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { ffmpeg, ffprobe, args, sair } from "./lib/comum.mjs";
import { medir, imprimir } from "./lib/conferencia.mjs";

const a = args();
const video = resolve(a._[0] || "");
if (!a._[0] || !existsSync(video)) sair("Uso: node conferir.mjs <video.mp4> [--projeto <pasta>]");
const ff = ffmpeg(), fp = ffprobe();
if (!ff || !fp) sair("Falta o ffmpeg. Rode: node <skill>/scripts/motor.mjs instalar");

imprimir(medir(video, a.projeto ? resolve(a.projeto) : null));
