#!/usr/bin/env node
// Confere um vídeo pronto sem renderizar de novo (o mesmo passo 5 do render.mjs):
//   parado, ritmo, área lisa, volume e pico (até -1 dBTP), quadro 0 só com fundo, emenda do laço (último quadro contra
//   o quadro 0), cena que começa vazia depois de um corte, clarão (corte seco entre claro e escuro, ou 1 a 2 quadros
//   piscando) e, com o projeto, a tela final depois da última palavra (lê o assets/fala.js) e as letras pequenas.
//
//   node conferir.mjs <video.mp4> [--projeto <pasta>] [--laco]
//   --laco: confere a emenda do laço mesmo sem S.trava, S.volta ou S.ciclo no index.html do projeto
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { ffmpeg, ffprobe, args, sair } from "./lib/comum.mjs";
import { medir, imprimir } from "./lib/conferencia.mjs";

const a = args();
const video = resolve(a._[0] || "");
if (!a._[0] || !existsSync(video)) sair("Uso: node conferir.mjs <video.mp4> [--projeto <pasta>] [--laco]");
const ff = ffmpeg(), fp = ffprobe();
if (!ff || !fp) sair("Falta o ffmpeg. Rode: node <skill>/scripts/motor.mjs instalar");

imprimir(medir(video, a.projeto ? resolve(a.projeto) : null, { laco: !!a.laco }));   // avisa e aponta onde; nunca trava a entrega
