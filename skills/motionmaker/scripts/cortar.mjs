#!/usr/bin/env node
// Tira trechos da gravação (frase que não cabe, erro, respiro longo) e acerta a transcrição junto, sem transcrever de novo.
//   node cortar.mjs assets/voz.mp3 --tirar 3.8-6.7[,12-13.1] [--transcricao transcript.json] [--video gravacao.mp4]
// Com a transcrição, o corte encosta nas palavras: sai toda palavra cujo meio cai no trecho, e a emenda fica no meio
// do silêncio entre a última que fica e a primeira que volta. O original fica em <nome>-original.<ext> (rodar de novo
// corta sempre a partir dele). Depois: legenda.mjs transcript.json --escrever-t, como da primeira vez.
import { basename, extname } from "node:path";
import { copyFileSync } from "node:fs";
import { ffmpeg, rodar, args, sair, existsSync, readFileSync, writeFileSync, join, dirname, resolve } from "./lib/comum.mjs";

const a = args();
const voz = a._[0];
const USO = "Uso: node cortar.mjs assets/voz.mp3 --tirar 3.8-6.7[,12-13.1] [--transcricao transcript.json] [--video gravacao.mp4]";
if (!voz || !existsSync(voz)) sair(USO);
const trechos = String(a.tirar || "").split(",").map((t) => t.trim().split("-").map(Number)).filter((t) => t.length === 2 && t.every(isFinite) && t[1] > t[0]).sort((x, y) => x[0] - y[0]);
if (!trechos.length) sair("Diga o que tirar, em segundos: --tirar 3.8-6.7 (vários separados por vírgula).\n" + USO);
const ff = ffmpeg();
if (!ff) sair("Falta o ffmpeg. Rode: node <skill>/scripts/motor.mjs instalar. Sem ele, corte num editor de áudio e transcreva de novo.");

const ext = extname(voz), orig = join(dirname(voz), basename(voz, ext) + "-original" + ext);
if (!existsSync(orig)) copyFileSync(voz, orig);
const projeto = basename(dirname(resolve(voz))) === "assets" ? dirname(dirname(resolve(voz))) : process.cwd();
const arqT = a.transcricao || [join(projeto, "transcript.json")].find(existsSync);
const origT = arqT ? arqT.replace(/\.json$/, "-original.json") : null;
if (arqT && !existsSync(origT)) copyFileSync(arqT, origT);

let bruto = null, ws = null;
if (arqT) {
  bruto = JSON.parse(readFileSync(origT, "utf8"));
  ws = Array.isArray(bruto) ? bruto : bruto.words || null;
  if (!Array.isArray(ws)) { console.log("Aviso: não li as palavras da transcrição; corto pelos segundos exatos e você transcreve de novo."); ws = null; }
}
const cortes = trechos.map(([x, y]) => {
  if (!ws) return [x, y];
  const fora = ws.filter((w) => (w.start + w.end) / 2 >= x && (w.start + w.end) / 2 <= y);
  if (!fora.length) return [x, y];
  const i0 = ws.indexOf(fora[0]), i1 = ws.indexOf(fora[fora.length - 1]);
  const ini = i0 > 0 ? (ws[i0 - 1].end + ws[i0].start) / 2 : Math.max(0, ws[i0].start - 0.05);
  const fim = i1 + 1 < ws.length ? (ws[i1].end + ws[i1 + 1].start) / 2 : ws[i1].end + 0.05;
  console.log(`Tiro ${ini.toFixed(2)} a ${fim.toFixed(2)} s: "${fora.map((w) => w.text).join(" ")}"`);
  return [ini, fim];
});

const fica = [];   // trechos que ficam
let t = 0;
for (const [x, y] of cortes) { if (x > t) fica.push([t, x]); t = Math.max(t, y); }
fica.push([t, null]);
const f = fica.map(([x, y], i) => `[0:a]atrim=start=${x.toFixed(3)}${y != null ? ":end=" + y.toFixed(3) : ""},asetpts=PTS-STARTPTS,afade=t=in:d=0.015[a${i}]`).join(";");
const filtro = `${f};${fica.map((_, i) => `[a${i}]`).join("")}concat=n=${fica.length}:v=0:a=1[s]`;
const r = rodar(ff, ["-y", "-v", "error", "-i", orig, "-filter_complex", filtro, "-map", "[s]", voz]);
if (r.codigo !== 0) sair("O ffmpeg não cortou: " + r.erro.slice(-400) + "\nCaminho manual: corte num editor de áudio, salve por cima de " + voz + " e transcreva de novo.");

if (a.video && existsSync(a.video)) {   // o vídeo dela, cortado nos mesmos pontos
  const ve = extname(a.video), vo = join(dirname(a.video), basename(a.video, ve) + "-original" + ve);
  if (!existsSync(vo)) copyFileSync(a.video, vo);
  const sel = fica.map(([x, y]) => `between(t,${x.toFixed(3)},${y != null ? y.toFixed(3) : 1e9})`).join("+");
  const rv = rodar(ff, ["-y", "-v", "error", "-i", vo, "-vf", `select='${sel}',setpts=N/FRAME_RATE/TB`, "-af", `aselect='${sel}',asetpts=N/SR/TB`, a.video]);
  console.log(rv.codigo === 0 ? "Vídeo cortado nos mesmos pontos: " + a.video : "Aviso: o vídeo não cortou (" + rv.erro.slice(-200) + "); corte-o num editor nos mesmos segundos.");
}

if (ws) {
  const tirado = (s) => cortes.reduce((soma, [x, y]) => soma + (s >= y ? y - x : 0), 0);
  const novas = ws.filter((w) => !cortes.some(([x, y]) => (w.start + w.end) / 2 >= x && (w.start + w.end) / 2 <= y))
    .map((w) => ({ ...w, start: +(w.start - tirado(w.start)).toFixed(3), end: +(w.end - tirado(w.start)).toFixed(3) }));
  writeFileSync(arqT, JSON.stringify(Array.isArray(bruto) ? novas : { ...bruto, words: novas }, null, 2));
  console.log(`Transcrição acertada: ${arqT} (${novas.length} palavras; a original ficou em ${origT}).`);
}
const dur = rodar(ff.replace(/ffmpeg(\.exe)?$/, "ffprobe$1"), ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", voz]).saida.trim();
console.log(`Voz cortada: ${voz}${dur ? " (" + Number(dur).toFixed(2) + " s)" : ""}. Original em ${orig}.`);
console.log("Agora: legenda.mjs transcript.json --escrever-t (mesmas opções), a duração do <audio id=\"voz\"> e o --duracao do projeto.");
