#!/usr/bin/env node
// Passadas de pós no ffmpeg, depois do render ou num vídeo da pessoa. Nada a instalar além do ffmpeg do motor.
//
//   node pos.mjs acabar <entrada.mp4> <saida.mp4> [opções]
//       A camada de ajuste do After Effects, numa passada:
//       --grao G        grão de filme só no brilho (0,3 a 0,7 sutil; 1 já aparece no celular)   padrão 0,5
//       --vinheta V     escurece a borda (0,1 a 0,25)                                           padrão 0,15
//       --aberracao PX  aberração de lente na borda, em px (1 a 3)                              padrão 1
//       --brilho B      halação: o que passa do limiar espalha e brilha (0,15 a 0,35)          padrão 0
//       --limiar L      o limiar do brilho, 0 a 1 (0,95: só o que é quase branco brilha)       padrão 0,78
//       --lufs X        volume final (0 copia o áudio como veio)                               padrão -14
//
//   node pos.mjs rampa <entrada> <saida.mp4> --curva "0:1, 1.0:1, 1.3:0.3, 2.2:0.3, 2.5:2, 3:1" [--modo fluxo]
//       Rampa de velocidade (o Time Remapping): a curva diz a velocidade em cada instante da SAÍDA (1 normal,
//       0,3 câmera lenta, 2 o dobro), com passagem suave entre os pontos. --modo quadro (repete o quadro mais perto),
//       mistura (mistura os vizinhos) ou fluxo (inventa os quadros do meio pelo movimento; o mais liso e o mais lento).
//       --ini S começa a rampa no segundo S da entrada; --dur S corta a saída. A parte rápida ganha rastro.
//       Sem áudio: use em plano sem fala.
//
//   node pos.mjs quadros <video> [--passo 0.25] [--de 0] [--ate fim]
//       Para colar texto em quem se mexe (o rastreio do After Effects, feito à mão): tira um quadro a cada passo, com
//       uma grade de 10% por cima, em <video>-quadros/. Olhe cada quadro, anote onde está o ponto (a cabeça, o produto)
//       em px da tela e passe a lista a Acab.colar(S.tl, "#rotulo", [[t, x, y], ...]); ele liga os pontos.
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { resolve, join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { ffmpeg, ffprobe, rodar, args, sair } from "./lib/comum.mjs";

export function grafoAcabamento(o, W, H) {
  const f = []; let ult = "[0:v]";
  const passo = (txt, nome) => { f.push(`${ult}${txt}[${nome}]`); ult = `[${nome}]`; };
  passo("format=gbrp", "rgb");
  if (o.brilho > 0) {
    const lim = Math.round(o.limiar * 255), ganho = (255 / Math.max(1, 255 - lim)).toFixed(3);
    f.push(`${ult}split=2[base][fonte]`);
    f.push(`[fonte]lutrgb=r='clip((val-${lim})*${ganho},0,255)':g='clip((val-${lim})*${ganho},0,255)':b='clip((val-${lim})*${ganho},0,255)',colorchannelmixer=rr=1:gg=0.62:bb=0.38,split=2[h1][h2]`);
    f.push(`[h1]gblur=sigma=${(H * 0.006).toFixed(1)}[s1]`);
    f.push(`[h2]gblur=sigma=${(H * 0.025).toFixed(1)}[s2]`);
    f.push("[s1][s2]blend=all_mode=addition:all_opacity=0.6[halo]");
    f.push(`[base][halo]blend=all_mode=screen:all_opacity=${Math.min(1, o.brilho).toFixed(3)}[br]`);
    ult = "[br]";
  }
  if (o.aberracao > 0) {
    const k = o.aberracao / (H / 2), par = (v) => Math.round(v / 2) * 2;
    f.push(`${ult}split=3[cr][cg][cb]`);
    f.push(`[cr]lutrgb=g=0:b=0,scale=${par(W * (1 + k))}:${par(H * (1 + k))}:flags=bicubic,crop=${W}:${H}[r1]`);
    f.push("[cg]lutrgb=r=0:b=0[g1]");
    f.push(`[cb]lutrgb=r=0:g=0,scale=${par(W * (1 - k))}:${par(H * (1 - k))}:flags=bicubic,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:black[b1]`);
    f.push("[r1][g1]blend=all_mode=addition[rg]");
    f.push("[rg][b1]blend=all_mode=addition[ca]");
    ult = "[ca]";
  }
  if (o.vinheta > 0) passo(`vignette=angle=${(0.35 + 0.6 * Math.min(1, o.vinheta / 0.3)).toFixed(3)}:mode=forward`, "vi");
  passo("format=yuv420p", "yuv");
  if (o.grao > 0) {
    const s = Math.max(1, o.graoTam || 1.5), gw = Math.floor(W / s / 2) * 2, gh = Math.floor(H / s / 2) * 2, forca = Math.round(Math.min(60, 18 * o.grao));
    f.push(`${ult}split=2[gv][gb]`);
    f.push(`[gb]scale=${gw}:${gh},geq=lum=128:cb=128:cr=128,noise=c0s=${forca}:c0f=t,gblur=sigma=0.45,scale=${W}:${H}:flags=bicubic[gr]`);
    f.push(`[gv][gr]blend=c0_mode=overlay:c0_opacity=${Math.min(1, 0.55 + 0.2 * o.grao).toFixed(2)}:c1_mode=normal:c1_opacity=1:c2_mode=normal:c2_opacity=1[gg]`);
    ult = "[gg]";
  }
  return { grafo: f.join(";"), saida: ult };
}

function info(fp, v) {
  const j = JSON.parse(rodar(fp, ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate:format=duration", "-of", "json", v]).saida || "{}");
  const s = (j.streams || [])[0] || {}; const [n, d] = String(s.r_frame_rate || "30/1").split("/").map(Number);
  return { W: s.width, H: s.height, fps: n / (d || 1), dur: Number(j.format?.duration || 0) };
}

export function acabar(entrada, saida, o = {}) {
  const ff = ffmpeg(), fp = ffprobe();
  const op = { grao: 0.5, vinheta: 0.15, aberracao: 1, brilho: 0, limiar: 0.78, lufs: -14, ...o };
  const { W, H } = info(fp, entrada);
  const g = grafoAcabamento(op, W, H);
  const temAudio = /Audio:/.test(rodar(ff, ["-hide_banner", "-i", entrada]).erro);
  const cmd = ["-y", "-v", "error", "-i", entrada, "-filter_complex", g.grafo, "-map", g.saida];
  if (temAudio) cmd.push("-map", "0:a", ...(op.lufs ? ["-af", `loudnorm=I=${op.lufs}:TP=-1.5:LRA=11`, "-c:a", "aac", "-b:a", "192k", "-ar", "48000"] : ["-c:a", "copy"]));
  cmd.push("-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", saida);
  return rodar(ff, cmd);
}

// Rampa: a velocidade v(t) da saída vira o instante da fonte s(t) = integral de v. O setpts precisa do inverso
// (o instante de saída de cada quadro da fonte): uma soma de trechos lineares, sem aninhar expressões.
// soma em árvore equilibrada: a soma em fila passa do limite de profundidade das expressões do ffmpeg (uns 90 termos)
const arvore = (l) => (l.length === 1 ? l[0] : `(${arvore(l.slice(0, l.length >> 1))}+${arvore(l.slice(l.length >> 1))})`);
export function rampa(entrada, saida, o) {
  const ff = ffmpeg(), fp = ffprobe();
  const pts = String(o.curva).replace(/\s/g, "").split(",").filter(Boolean).map((x) => x.split(":").map(Number)).sort((a, b) => a[0] - b[0]);
  if (pts.length < 2 || pts.some((p) => p.length < 2 || !(p[1] > 0))) sair('Curva inválida. Exemplo: --curva "0:1, 1:1, 1.3:0.3, 2.2:0.3, 2.5:2, 3:1" (velocidade maior que 0).');
  const vel = (t) => {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { let u = (t - pts[i - 1][0]) / Math.max(1e-9, pts[i][0] - pts[i - 1][0]); u = u * u * (3 - 2 * u); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u; }
    return pts[pts.length - 1][1];
  };
  const { fps, dur } = info(fp, entrada), ini = Number(o.ini) || 0, fontaDisp = dur - ini;
  const passo = Math.max(0.04, (Number(o.dur) || fontaDisp * 1.5) / 300), seg = []; let t = 0, s = 0;
  while (s < fontaDisp && (!o.dur || t < Number(o.dur))) { const v = vel(t + passo / 2), ds = v * passo; seg.push([s, ds, passo]); s += ds; t += passo; }
  // inverso: para o instante da fonte S (relativo a ini), o instante de saída = soma de clip(S - s_i, 0, ds_i) / v_i
  const termos = seg.map(([si, ds, dt]) => `${(dt / ds).toFixed(5)}*clip(T-${(ini + si).toFixed(4)},0,${ds.toFixed(4)})`);
  const modo = o.modo || "fluxo", alvo = Math.round(fps) || 30;
  const pre = modo === "fluxo" ? `minterpolate=fps=${alvo * 4}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,` : modo === "mistura" ? `framerate=fps=${alvo * 4},` : "";
  const filtro = `trim=start=${ini}:end=${(ini + s).toFixed(3)},${pre}setpts='${arvore(termos)}/TB',tmix=frames=3:weights='1 2 1',fps=${alvo}`;
  // filtro na linha de comando (o ffmpeg 7 trocou o -filter_script); o passo da curva cresce em rampa longa
  const cmd = ["-y", "-v", "error", "-i", entrada, "-vf", filtro, "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", saida];
  const r = rodar(ff, cmd);
  return { ...r, dur_saida: +t.toFixed(2), fonte_usada: +s.toFixed(2) };
}

export function quadros(video, o) {
  const ff = ffmpeg(), fp = ffprobe(), { W, H, dur } = info(fp, video);
  const de = Number(o.de) || 0, ate = o.ate && o.ate !== "fim" ? Number(o.ate) : dur, p = Number(o.passo) || 0.25;
  const dir = join(dirname(resolve(video)), basename(video).replace(/\.[^.]+$/, "") + "-quadros"); mkdirSync(dir, { recursive: true });
  const grade = `drawgrid=w=iw/10:h=ih/10:t=2:c=white@0.45,drawgrid=w=iw/2:h=ih/2:t=4:c=yellow@0.6`;
  for (let t = de, k = 0; t <= ate + 1e-6; t += p, k++)
    rodar(ff, ["-y", "-v", "error", "-ss", t.toFixed(3), "-i", video, "-frames:v", "1", "-vf", `scale=${W}:${H},${grade},scale=${Math.min(540, W)}:-2`, join(dir, `q-${String(k).padStart(3, "0")}-${t.toFixed(2)}s.jpg`)]);
  return { dir, W, H, quantos: readdirSync(dir).length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = args(), cmd = a._[0];
  if (!ffmpeg() || !ffprobe()) sair("Falta o ffmpeg. Rode: node <skill>/scripts/motor.mjs instalar");
  if (cmd === "acabar") {
    if (!a._[1] || !a._[2] || !existsSync(a._[1])) sair("Uso: node pos.mjs acabar <entrada.mp4> <saida.mp4> [--grao 0.5] [--vinheta 0.15] [--aberracao 1] [--brilho 0] [--limiar 0.78] [--lufs -14]");
    const num = (k) => (a[k] != null ? Number(a[k]) : undefined), o = {};
    for (const k of ["grao", "vinheta", "aberracao", "brilho", "limiar", "lufs"]) if (num(k) != null) o[k] = num(k);
    const r = acabar(resolve(a._[1]), resolve(a._[2]), o);
    if (r.codigo !== 0) sair("A passada falhou: " + r.erro.slice(-800));
    console.log(resolve(a._[2]));
  } else if (cmd === "rampa") {
    if (!a._[1] || !a._[2] || !a.curva || !existsSync(a._[1])) sair('Uso: node pos.mjs rampa <entrada> <saida.mp4> --curva "0:1, 1:1, 1.3:0.3, 2.2:0.3, 2.5:2, 3:1" [--modo fluxo|mistura|quadro] [--ini 0] [--dur S]');
    const r = rampa(resolve(a._[1]), resolve(a._[2]), a);
    if (r.codigo !== 0) sair("A rampa falhou: " + r.erro.slice(-800));
    console.log(`${resolve(a._[2])}: ${r.dur_saida} s de saída, ${r.fonte_usada} s da fonte`);
  } else if (cmd === "quadros") {
    if (!a._[1] || !existsSync(a._[1])) sair("Uso: node pos.mjs quadros <video> [--passo 0.25] [--de 0] [--ate fim]");
    const r = quadros(resolve(a._[1]), a);
    console.log(`${r.quantos} quadros em ${r.dir} (grade de 10%: cada quadrado tem ${r.W / 10} x ${r.H / 10} px da tela; a linha amarela é o meio)`);
  } else sair("Uso: node pos.mjs acabar | rampa | quadros  (detalhes no começo deste arquivo)");
}
