#!/usr/bin/env node
// O vídeo de referência, só a parte mecânica: tira os quadros, mede os cortes e onde algo muda na tela, e as cores.
// Quem lê o estilo e escreve a ficha é você (o assistente), olhando as pranchas: veja referencias/referencia.md.
//
//   node referencia.mjs <arquivo ou link>                      grava em ~/MotionMaker/_referencias/<nome>/
//   node referencia.mjs <arquivo ou link> --projeto <pasta>    grava em <projeto>/referencia/
//   node referencia.mjs <arquivo ou link> --saida <pasta>      grava onde você mandar
//   opções: --limiar 0.3 (corte), --ate 180 (segundos medidos), --de 0 (começo do trecho)
//
// Sai: folha.jpg (16 quadros espalhados), planos.jpg (o meio de cada plano), abertura.jpg (os 2 primeiros segundos),
// medidas.json e MEDIDAS.md. Nunca para com erro cru: quando não dá, diz o caminho manual e sai com código 2.
import { mkdirSync, existsSync, statSync, writeFileSync, readdirSync, createWriteStream, rmSync } from "node:fs";
import { join, resolve, basename, extname } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { ffmpeg, ffprobe, rodar, args, slug, pastaVideos, noPath, WIN, MAC } from "./lib/comum.mjs";

const MANUAL = [
  "Caminho manual (sem o script, o trabalho continua):",
  "  1. Peça o arquivo do vídeo: no celular, salvar o vídeo ou gravar a tela enquanto ele toca, e arrastar o arquivo",
  "     para a conversa. Com o arquivo, rode este comando de novo apontando para ele.",
  "  2. Se nem o arquivo vier, peça 2 a 4 capturas de tela dos momentos que ela mais gostou e a descrição em palavras",
  "     (como abre, como o texto entra, as cores, como termina). Escreva a ficha com isso, marcando o que é suposição."
].join("\n");

function manual(motivo) {
  console.log(`\nNão deu para medir a referência: ${motivo}\n\n${MANUAL}\n`);
  process.exit(2);
}

const a = args();
let entrada = String(a._.join(" ") || "").trim();
if (!entrada) manual("faltou o arquivo ou o link. Uso: node referencia.mjs <arquivo ou link> [--projeto <pasta>]");
// arrastar para o terminal ou para o chat traz aspas, "file://" e barras antes de espaço: limpa tudo
entrada = entrada.replace(/^['"]|['"]$/g, "");
if (entrada.startsWith("file://")) entrada = decodeURIComponent(entrada.slice(7));
if (!/^https?:\/\//i.test(entrada) && !WIN) entrada = entrada.replace(/\\(.)/g, "$1");

const ff = ffmpeg(), fp = ffprobe();
if (!ff) manual("falta o ffmpeg nesta máquina. Rode antes: node <skill>/scripts/motor.mjs instalar");

const limiar = Number(a.limiar) > 0 ? Number(a.limiar) : 0.3;
const de = Math.max(0, Number(a.de) || 0);
const ate = Number(a.ate) > 0 ? Number(a.ate) : 180;

// ---------- pasta de saída ----------
const nomeBase = /^https?:\/\//i.test(entrada)
  ? slug(entrada.replace(/^https?:\/\/(www\.)?/i, "").replace(/[?#].*$/, "")).slice(-40)
  : slug(basename(entrada, extname(entrada)));
const saida = resolve(a.saida ? String(a.saida) : a.projeto ? join(String(a.projeto), "referencia") : join(pastaVideos(), "_referencias", nomeBase || "referencia"));
try { mkdirSync(saida, { recursive: true }); } catch (e) { manual(`não consegui criar a pasta ${saida} (${e.code || e.message}). Use --saida <outra pasta>.`); }

// ---------- link: baixa se der ----------
async function baixar(url) {
  const ytdlp = noPath("yt-dlp");
  if (ytdlp) {
    console.log("Baixando o link com o yt-dlp...");
    const r = rodar(ytdlp, ["-f", "mp4/bestvideo*+bestaudio/best", "--no-playlist", "--max-filesize", "500M", "-o", join(saida, "original.%(ext)s"), url]);
    const achado = readdirSync(saida).find((f) => f.startsWith("original."));
    if (r.codigo === 0 && achado) return join(saida, achado);
    console.log("O yt-dlp não conseguiu (" + (r.erro.split("\n").filter(Boolean).pop() || "sem motivo").slice(0, 160) + ").");
  }
  if (/\.(mp4|mov|m4v|webm|mkv|gif)(\?|$)/i.test(url)) {
    try {
      console.log("Baixando o arquivo do link...");
      const resp = await fetch(url, { redirect: "follow" });
      if (!resp.ok || !resp.body) throw new Error("resposta " + resp.status);
      const ext = (url.match(/\.(mp4|mov|m4v|webm|mkv|gif)(\?|$)/i) || [, "mp4"])[1].toLowerCase();
      const arq = join(saida, "original." + ext);
      await pipeline(Readable.fromWeb(resp.body), createWriteStream(arq));
      return arq;
    } catch (e) { console.log("Não baixou (" + e.message + ")."); }
  }
  manual(ytdlp
    ? "o link não baixou (página com login, vídeo privado ou fora do ar)."
    : "links de Instagram, TikTok e YouTube só baixam com o programa yt-dlp, que não vem com o MotionMaker.");
}

// ---------- o que é o arquivo ----------
function sondar(arq) {
  if (fp) {
    const r = rodar(fp, ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", arq]);
    if (r.codigo === 0) {
      try {
        const j = JSON.parse(r.saida);
        const v = (j.streams || []).find((s) => s.codec_type === "video");
        if (!v) return { video: false };
        let w = v.width, h = v.height;
        const rot = Number(v.tags?.rotate || (v.side_data_list || []).find((s) => s.rotation != null)?.rotation || 0);
        if (Math.abs(rot) % 180 === 90) [w, h] = [h, w];
        const [n, d] = String(v.avg_frame_rate || v.r_frame_rate || "30/1").split("/").map(Number);
        const fps = d ? n / d : n;
        return {
          video: true, largura: w, altura: h, fps: fps > 0 && fps < 241 ? +fps.toFixed(2) : 30,
          duracao: Number(j.format?.duration || v.duration) || null,
          audio: (j.streams || []).some((s) => s.codec_type === "audio"),
          imagem: ["png", "mjpeg", "webp", "bmp", "tiff"].includes(v.codec_name) && !(Number(j.format?.duration) > 0.2)
        };
      } catch {}
    }
  }
  // sem ffprobe: lê o que o ffmpeg diz do arquivo
  const t = rodar(ff, ["-hide_banner", "-i", arq]).erro;
  const vm = t.match(/Stream #.*Video: ([^\n]+)/);
  if (!vm) return { video: false };
  const dim = vm[1].match(/(\d{2,5})x(\d{2,5})/), fpsm = vm[1].match(/([\d.]+) fps/), dm = t.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return {
    video: true, largura: dim ? +dim[1] : null, altura: dim ? +dim[2] : null, fps: fpsm ? +fpsm[1] : 30,
    duracao: dm ? +dm[1] * 3600 + +dm[2] * 60 + +dm[3] : null, audio: /Stream #.*Audio:/.test(t),
    imagem: /Video: (png|mjpeg|webp|bmp)/.test(t) && !dm
  };
}

// ---------- mudança quadro a quadro ----------
function mudancas(arq, ini, dur) {
  const r = rodar(ff, ["-hide_banner", "-nostats", "-ss", String(ini), "-t", String(dur), "-i", arq, "-an",
    "-vf", "scale=160:-2,select='gte(scene,0)',metadata=print", "-f", "null", "-"]);
  const linhas = r.erro.split("\n"), pts = [];
  let t = null;
  for (const l of linhas) {
    const m = l.match(/pts_time:([\d.]+)/); if (m) { t = +m[1]; continue; }
    const s = l.match(/lavfi\.scene_score=([\d.]+)/); if (s && t != null) { pts.push({ t: +(t + ini).toFixed(3), s: +s[1] }); t = null; }
  }
  return pts;
}

function cores(arq, ini, dur) {
  const n = 24, r = rodar(ff, ["-v", "error", "-ss", String(ini), "-t", String(dur), "-i", arq, "-an",
    "-vf", `fps=${(n / Math.max(dur, 0.5)).toFixed(4)},scale=24:24:flags=area`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { binario: true });
  const b = r.bruto; if (!b.length) return null;
  const caixas = new Map(); let luz = 0, sat = 0, px = 0;
  for (let i = 0; i + 2 < b.length; i += 3) {
    const R = b[i], G = b[i + 1], B = b[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    luz += (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255; sat += mx ? (mx - mn) / mx : 0; px++;
    const k = (R >> 5) * 64 + (G >> 5) * 8 + (B >> 5), c = caixas.get(k) || [0, 0, 0, 0];
    c[0] += R; c[1] += G; c[2] += B; c[3]++; caixas.set(k, c);
  }
  const hex = (c) => "#" + c.slice(0, 3).map((v) => Math.round(v / c[3]).toString(16).padStart(2, "0")).join("");
  const top = [...caixas.values()].sort((x, y) => y[3] - x[3]).slice(0, 7).map((c) => ({ cor: hex(c), parte: Math.round((c[3] / px) * 100) }));
  return { principais: top, brilho_medio: +(luz / px).toFixed(2), saturacao_media: +(sat / px).toFixed(2) };
}

// ---------- quadros e pranchas ----------
const FONTES = WIN ? ["C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/segoeui.ttf"]
  : MAC ? ["/System/Library/Fonts/Supplementary/Arial.ttf", "/Library/Fonts/Arial.ttf", "/System/Library/Fonts/Helvetica.ttc"]
  : ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/TTF/DejaVuSans.ttf", "/usr/share/fonts/dejavu/DejaVuSans.ttf"];
let fonte = FONTES.find((f) => existsSync(f)) || null, rotulos = !!fonte;

function tirar(arq, t, filtro, destino) {
  try { rmSync(destino, { force: true }); } catch {}
  const r = rodar(ff, ["-v", "error", "-y", "-ss", String(t), "-i", arq, "-frames:v", "1", "-vf", filtro, destino]);
  return r.codigo === 0 && existsSync(destino);
}

function quadro(arq, t, largura, destino) {
  const base = `scale=${largura}:-2`;
  for (const tt of [t, Math.max(0, t - 0.2)]) {       // o último quadro às vezes não sai: tenta um pouco antes
    if (rotulos) {
      const ff2 = fonte.replace(/\\/g, "/").replace(/:/g, "\\:");
      const txt = t.toFixed(2).replace(".", ",") + " s";
      if (tirar(arq, tt, `${base},drawtext=fontfile='${ff2}':text='${txt}':x=8:y=h-th-10:fontsize=${Math.round(largura / 9)}:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=5`, destino)) return true;
      if (tirar(arq, tt, base, destino)) { rotulos = false; return true; }   // ffmpeg sem desenho de texto: segue sem o tempo escrito
    } else if (tirar(arq, tt, base, destino)) return true;
  }
  return false;
}

function prancha(arq, ts, nome, vertical) {
  const dir = join(saida, "_quadros-" + nome); mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(dir)) if (/^q-\d+\.png$/.test(f)) { try { rmSync(join(dir, f), { force: true }); } catch {} }
  const largura = vertical ? 200 : 360, feitos = [];
  ts.forEach((t) => { const d = join(dir, `q-${String(feitos.length + 1).padStart(2, "0")}.png`); if (quadro(arq, t, largura, d)) feitos.push(t); });
  if (!feitos.length) return null;
  const cols = Math.min(feitos.length, vertical ? 8 : 4), linhas = Math.ceil(feitos.length / cols);
  const destino = join(saida, nome + ".jpg");
  const r = rodar(ff, ["-v", "error", "-y", "-start_number", "1", "-i", join(dir, "q-%02d.png"), "-vf",
    `tile=${cols}x${linhas}:padding=8:margin=8:color=0x202020`, "-frames:v", "1", "-q:v", "3", destino]);
  return r.codigo === 0 && existsSync(destino) ? { arquivo: destino, tempos: feitos } : null;
}

// ---------- o trabalho ----------
async function principal() {
  let arq = entrada;
  if (/^https?:\/\//i.test(entrada)) arq = await baixar(entrada);
  arq = resolve(arq);
  if (!existsSync(arq)) manual(`não achei o arquivo ${arq}. Confira o caminho (arraste o arquivo de novo para a conversa).`);
  if (statSync(arq).isDirectory()) manual(`${arq} é uma pasta. Aponte para o arquivo do vídeo dentro dela.`);

  const info = sondar(arq);
  if (!info.video) manual(`${basename(arq)} não parece um vídeo (nenhuma imagem em movimento dentro). Formatos que servem: mp4, mov, webm, mkv, gif.`);
  if (info.imagem) manual(`${basename(arq)} é uma imagem parada, não um vídeo. Olhe a imagem direto e escreva a ficha só de cor, letra e composição.`);

  const durTotal = info.duracao || ate;
  const ini = Math.min(de, Math.max(0, durTotal - 1)), dur = Math.max(0.5, Math.min(ate, durTotal - ini));
  const vertical = (info.altura || 16) > (info.largura || 9);
  console.log(`Medindo ${basename(arq)}: ${info.largura}x${info.altura}, ${info.fps} qps, ${durTotal.toFixed(1)} s${info.audio ? "" : ", sem som"}...`);

  const pts = mudancas(arq, ini, dur);
  const fim = ini + dur, dtq = 1 / (info.fps || 30);
  // cortes: salto grande de um quadro para o outro, com pelo menos 0,2 s entre eles
  const cortes = [];
  for (const p of pts) if (p.s >= limiar && p.t > ini + 0.05 && (!cortes.length || p.t - cortes[cortes.length - 1] >= 0.2)) cortes.push(p.t);
  const bordas = [ini, ...cortes, fim], planos = [];
  for (let i = 0; i < bordas.length - 1; i++) planos.push({ de: +bordas[i].toFixed(2), ate: +bordas[i + 1].toFixed(2), dura: +(bordas[i + 1] - bordas[i]).toFixed(2) });
  // mudanças dentro do plano: texto ou peça que entra, movimento grande (o assistente confere na prancha)
  const eventos = [];
  for (const p of pts) if (p.s >= 0.02 && p.s < limiar && (!eventos.length || p.t - eventos[eventos.length - 1] >= 0.25)) eventos.push(+p.t.toFixed(2));
  // quase parado: sequência de quadros sem mudança
  const parados = []; let come = null;
  for (const p of pts) {
    if (p.s < 0.002) { if (come == null) come = p.t; }
    else { if (come != null && p.t - come >= 0.5) parados.push({ de: +come.toFixed(2), ate: +p.t.toFixed(2) }); come = null; }
  }
  if (come != null && fim - come >= 0.5) parados.push({ de: +come.toFixed(2), ate: +fim.toFixed(2) });
  const somaParado = parados.reduce((s, x) => s + x.ate - x.de, 0);
  const durs = planos.map((p) => p.dura).sort((x, y) => x - y);
  const mediana = durs.length ? durs[Math.floor(durs.length / 2)] : dur;

  const paleta = cores(arq, ini, dur);

  // pranchas
  const espalhados = Array.from({ length: 16 }, (_, i) => +(ini + 0.05 + (dur - 0.15) * (i / 15)).toFixed(2));
  const meios = planos.map((p) => +((p.de + p.ate) / 2).toFixed(2));
  const meiosCap = meios.length > 24 ? Array.from({ length: 24 }, (_, i) => meios[Math.round((i * (meios.length - 1)) / 23)]) : meios;
  const abertura = Array.from({ length: 8 }, (_, i) => +(ini + Math.min(2, dur - 0.05) * (i / 7)).toFixed(2)).map((t) => Math.min(t, fim - dtq));
  const pr = {
    folha: prancha(arq, espalhados, "folha", vertical),
    planos: meiosCap.length > 1 ? prancha(arq, meiosCap, "planos", vertical) : null,
    abertura: prancha(arq, abertura, "abertura", vertical)
  };

  const medidas = {
    arquivo: arq, origem: entrada, largura: info.largura, altura: info.altura, fps: info.fps,
    duracao: +durTotal.toFixed(2), medido: { de: +ini.toFixed(2), ate: +fim.toFixed(2) }, tem_som: info.audio,
    cortes: cortes.map((t) => +t.toFixed(2)), planos,
    plano_mediano_s: +mediana.toFixed(2), cortes_por_segundo: +(cortes.length / dur).toFixed(2),
    mudancas_dentro_do_plano: eventos, mudancas_por_segundo: +(eventos.length / dur).toFixed(2),
    quase_parado: parados, quase_parado_pct: +((somaParado / dur) * 100).toFixed(1),
    cores: paleta, limiar_de_corte: limiar,
    pranchas: Object.fromEntries(Object.entries(pr).filter(([, v]) => v).map(([k, v]) => [k, { arquivo: v.arquivo, tempos: v.tempos }])),
    tempos_escritos_nos_quadros: rotulos
  };
  writeFileSync(join(saida, "medidas.json"), JSON.stringify(medidas, null, 2) + "\n");

  const v = (n) => String(n).replace(".", ",");
  const md = [
    `# Medidas da referência`, ``,
    `Arquivo: ${arq}`, `Formato: ${info.largura}x${info.altura} (${vertical ? "vertical" : "horizontal ou quadrado"}), ${v(info.fps)} quadros por segundo, ${v(medidas.duracao)} s${info.audio ? ", com som" : ", sem som"}.`,
    dur < durTotal - 0.5 ? `Medido só o trecho de ${v(medidas.medido.de)} a ${v(medidas.medido.ate)} s (use --de e --ate para outro).` : ``,
    ``, `## Ritmo`,
    `- ${planos.length} plano(s), ${cortes.length} corte(s): ${v(medidas.cortes_por_segundo)} por segundo; plano mediano de ${v(medidas.plano_mediano_s)} s.`,
    `- Cortes em: ${cortes.length ? cortes.map((t) => v(t.toFixed(2))).join(", ") + " s" : "nenhum (plano único ou trocas suaves; confira na folha)"}.`,
    `- Mudanças dentro do plano (texto ou peça que entra, movimento grande): ${eventos.length}, ${v(medidas.mudancas_por_segundo)} por segundo.`,
    `- Quase parado: ${v(medidas.quase_parado_pct)}% do tempo${parados.length ? " (" + parados.slice(0, 8).map((p) => `${v(p.de)} a ${v(p.ate)} s`).join("; ") + ")" : ""}.`,
    ``, `## Cor`,
    paleta ? `- Mais presentes: ${paleta.principais.map((c) => `${c.cor} (${c.parte}%)`).join(", ")}.` : `- Não consegui ler as cores.`,
    paleta ? `- Brilho médio ${v(paleta.brilho_medio)} (0 preto, 1 branco); saturação média ${v(paleta.saturacao_media)}.` : ``,
    ``, `## Pranchas (leia as imagens)`,
    ...Object.entries(pr).filter(([, x]) => x).map(([k, x]) => `- ${k}.jpg: ${x.tempos.length} quadros, da esquerda para a direita e de cima para baixo, nos tempos ${x.tempos.map((t) => v(t)).join("; ")} s${rotulos ? " (escritos no pé de cada quadro)" : ""}.`),
    ``, `As medidas são de máquina: um corte com flash, um texto grande ou um zoom rápido podem contar como corte. A folha decide.`,
    `Agora escreva a FICHA.md nesta pasta, como diz referencias/referencia.md.`
  ].filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
  writeFileSync(join(saida, "MEDIDAS.md"), md + "\n");
  console.log("\n" + md + `\n\nPasta: ${saida}`);
}

principal().catch((e) => manual(`algo falhou no meio da medida (${String(e && e.message || e).split("\n")[0].slice(0, 200)}).`));
