#!/usr/bin/env node
// Conferência do vídeo pronto: a folha de quadros (para você olhar) e as medidas que o olho não pega.
//
//   node conferir.mjs <video.mp4> [--projeto <pasta>]
//
// Mede: duração e tamanho, tempo parado (quadros que não mudam), o maior trecho parado, volume (LUFS) e pico,
// e, com --projeto, o texto que aparece na tela (travessão e emoji). Grava conferencia/folha.jpg e
// conferencia/relatorio.json ao lado do vídeo. A folha tem 16 quadros em ordem, da esquerda para a direita.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { ffmpeg, ffprobe, args, sair } from "./lib/comum.mjs";
import { medir } from "./lib/conferencia.mjs";

const a = args();
const video = resolve(a._[0] || "");
if (!a._[0] || !existsSync(video)) sair("Uso: node conferir.mjs <video.mp4> [--projeto <pasta>]");
const ff = ffmpeg(), fp = ffprobe();
if (!ff || !fp) sair("Falta o ffmpeg. Rode: node <skill>/scripts/motor.mjs instalar");

const r = medir(video, a.projeto ? resolve(a.projeto) : null);
console.log(`Vídeo: ${r.largura}x${r.altura}, ${r.fps} qps, ${r.duracao} s, ${r.tamanho_mb} MB${r.audio ? `, som em ${r.lufs} LUFS (pico ${r.pico_db} dB)` : ", sem som"}`);
console.log(`Parado (fora do fecho): ${r.parado_pct}% | maior trecho parado: ${r.maior_parado.segundos} s`);
console.log(r.alertas.length ? "Alertas:\n- " + r.alertas.join("\n- ") : "Medidas dentro da régua.");
console.log(`Folha de quadros (olhe antes de entregar): ${r.folha}`);
console.log(`Instantes da folha (s): ${r.instantes_da_folha.join(", ")}`);
