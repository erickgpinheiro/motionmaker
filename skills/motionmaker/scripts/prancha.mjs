#!/usr/bin/env node
// A prancha de aprovação: quadros de cada cena, lado a lado, numa imagem que a pessoa abre e aprova.
//
//   node prancha.mjs <projeto> --cena 2        três quadros da cena 2 (começo, meio, fim) em aprovacao/cena-02.png
//   node prancha.mjs <projeto> --todas         uma linha por cena em aprovacao/prancha.png
//   node prancha.mjs <projeto> --em 1.2,3.4    quadros nos instantes pedidos em aprovacao/quadros.png
//
// As cenas vêm da tabela CENAS do index.html. Não renderiza o vídeo: tira só os quadros (rápido).
import { mkdirSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { lerProjeto, motor, ffmpeg, rodar, args, sair } from "./lib/comum.mjs";

const a = args();
const pasta = resolve(a._[0] || ".");
const p = lerProjeto(pasta);
const ff = ffmpeg();
if (!ff) sair("Falta o ffmpeg. Rode: node <skill>/scripts/motor.mjs instalar");
const dur = p.duracao || 10;

function instantes(c) {
  // começo depois da troca que entra (até 0,45 s) e fim logo antes da troca que sai (CENAS.fim = início da troca)
  const ini = c.ini <= 0 ? 0.15 : c.ini + 0.45, fim = Math.min(dur - 0.05, c.fim - 0.08);
  const d = Math.max(0.1, fim - ini);
  return [ini + d * 0.3, ini + d * 0.65, fim].map((t) => +t.toFixed(2));
}

function quadros(ts) {
  const r = motor(["snapshot", "--at", ts.join(",")], { cwd: pasta, eco: false });
  const txt = r.saida + "\n" + r.erro;
  if (r.codigo !== 0) sair("Não consegui tirar os quadros:\n" + txt.slice(-2000));
  const achados = [...txt.matchAll(/snapshots[\\/]([^\\/\s]+)[\\/]frame-(\d+)-at-([\d.]+)s\.png/g)];
  let dir;
  if (achados.length) dir = join(pasta, ".hyperframes", "artifacts", "snapshots", achados[0][1]);
  else {
    const base = join(pasta, ".hyperframes", "artifacts", "snapshots");
    if (!existsSync(base)) sair("O motor não disse onde pôs os quadros:\n" + txt.slice(-1500));
    dir = readdirSync(base).map((d) => join(base, d)).sort((x, y) => statSync(y).mtimeMs - statSync(x).mtimeMs)[0];
  }
  const arquivos = readdirSync(dir).filter((f) => /^frame-\d+-at-[\d.]+s\.png$/.test(f)).sort();
  // o motor pode acrescentar um quadro final; ficamos com os pedidos, na ordem
  const porT = Object.fromEntries(arquivos.map((f) => [Number(f.match(/-at-([\d.]+)s/)[1]).toFixed(2), join(dir, f)]));
  return ts.map((t) => porT[t.toFixed(2)] || join(dir, arquivos[Math.min(arquivos.length - 1, ts.indexOf(t))]));
}

function tira(imagens, saida, alturaQuadro = 640) {
  const ins = imagens.flatMap((f) => ["-i", f]);
  const esc = imagens.map((_, i) => `[${i}:v]scale=-2:${alturaQuadro},pad=iw+16:ih+16:8:8:color=0x202020[q${i}]`).join(";");
  const filtro = `${esc};${imagens.map((_, i) => `[q${i}]`).join("")}hstack=inputs=${imagens.length}`;
  const r = rodar(ff, ["-y", "-v", "error", ...ins, "-filter_complex", imagens.length > 1 ? filtro : esc.replace("[q0]", ""), "-frames:v", "1", saida]);
  if (r.codigo !== 0) sair("Falhou ao montar a prancha: " + r.erro);
}

const dirAprov = join(pasta, "aprovacao"); mkdirSync(dirAprov, { recursive: true });

if (a.em) {
  const ts = String(a.em).split(",").map(Number).filter((n) => !Number.isNaN(n));
  const fs = quadros(ts), saida = join(dirAprov, "quadros.png");
  tira(fs, saida, 540);
  console.log(saida);
} else if (a.todas) {
  if (!p.CENAS.length) sair("O index.html não tem a tabela CENAS.");
  const todos = p.CENAS.flatMap(instantes);
  const fs = quadros(todos), linhas = [];
  p.CENAS.forEach((c, i) => {
    const l = join(dirAprov, `.linha-${i + 1}.png`);
    tira(fs.slice(i * 3, i * 3 + 3), l, 420); linhas.push(l);
  });
  const saida = join(dirAprov, "prancha.png");
  const r = rodar(ff, ["-y", "-v", "error", ...linhas.flatMap((f) => ["-i", f]), "-filter_complex", linhas.length > 1 ? `${linhas.map((_, i) => `[${i}:v]`).join("")}vstack=inputs=${linhas.length}` : "null", "-frames:v", "1", saida]);
  if (r.codigo !== 0) sair("Falhou ao montar a prancha: " + r.erro);
  p.CENAS.forEach((c, i) => console.log(`linha ${i + 1}: cena ${i + 1}, ${c.nome} (${c.ini} a ${c.fim} s), quadros em ${instantes(c).join(", ")} s`));
  console.log(saida);
} else {
  const n = Number(a.cena);
  if (!n || !p.CENAS[n - 1]) sair(`Diga a cena: --cena 1 a --cena ${p.CENAS.length || "?"} (ou --todas).`);
  const c = p.CENAS[n - 1], ts = instantes(c);
  const saida = join(dirAprov, `cena-${String(n).padStart(2, "0")}.png`);
  tira(quadros(ts), saida);
  console.log(`cena ${n}, ${c.nome} (${c.ini} a ${c.fim} s), quadros em ${ts.join(", ")} s`);
  console.log(saida);
}
