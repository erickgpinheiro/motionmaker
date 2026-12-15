import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { ffmpeg, ffprobe, rodar } from "./comum.mjs";

// A régua medida (referencias/regua.md). O fecho é o último segundo: ali o quadro pode assentar.
export const REGUA = { paradoPct: 2, paradoMaior: 0.5, semAcontecimento: 1.0, topoLisoPct: 70, quadro0Gancho: 0.08, lisoPct: 40, letraLeitura: 40, fecho: 1.0, telaFinal: 1.5, picoMax: -1.0, leveMb: 15 };

function quadrosCrus(ff, video, filtro, w, h, canais) {
  const r = rodar(ff, ["-v", "error", "-i", video, "-vf", filtro, "-f", "rawvideo", "-"], { binario: true });
  const b = r.bruto || Buffer.alloc(0), tam = w * h * canais, lista = [];
  for (let o = 0; o + tam <= b.length; o += tam) lista.push(b.subarray(o, o + tam));
  return lista;
}

// Acontecimentos: a diferença média entre quadros seguidos (em 1/15 do tamanho) que salta acima da deriva da câmera.
// Um acontecimento é um quadro cuja diferença passa do limiar; o maior intervalo entre dois deles é o "sem acontecimento".
function ritmo(ff, video, W, H, dur) {
  const w = Math.max(8, Math.round(W / 15 / 2) * 2), h = Math.max(8, Math.round(H / 15 / 2) * 2);
  // em cor (rgb): um cartão azul sobre uma parede de barro tem o mesmo cinza, e em cinza a chegada dele não aparece
  const qs = quadrosCrus(ff, video, `fps=30,scale=${w}:${h}:flags=area,format=rgb24`, w, h, 3);
  // janela de 0,2 s (6 quadros): pega também a entrada que leva meio segundo, não só o corte seco. A mudança é a da
  // célula que mais mudou numa grade de 4 x 6, para uma palavra pequena que entra contar tanto quanto uma troca.
  const J = 6, GX = 4, GY = 6, cw = Math.floor(w / GX), ch = Math.floor(h / GY), dif = [];
  for (let i = 0; i < qs.length; i++) {
    if (i < J) { dif.push(0); continue; }
    const a = qs[i - J], b = qs[i]; let maior = 0;
    for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
      let s = 0; for (let y = gy * ch; y < (gy + 1) * ch; y++) for (let x = gx * cw; x < (gx + 1) * cw; x++) { const k = (y * w + x) * 3; s += Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2])); }
      maior = Math.max(maior, s / (cw * ch));
    }
    dif.push(maior);
  }
  // o limiar sai do nível calmo (o quinto mais quieto do vídeo: câmera e grão), não da mediana: num vídeo denso a
  // mediana sobe e esconderia os acontecimentos de verdade. Fica entre 12 e 20.
  const ord = dif.slice(J).sort((x, y) => x - y), calmo = ord[Math.floor(ord.length / 5)] || 0;
  const limiar = Math.min(20, Math.max(12, calmo * 3));
  const evt = dif.map((d, i) => (d >= limiar ? i / 30 : null)).filter((t) => t != null);
  const corte = Math.max(0, dur - REGUA.fecho);
  const pontos = [0, ...evt.filter((t) => t < corte), corte];
  let maior = { de: 0, ate: 0, segundos: 0 }; const longos = [];
  for (let i = 1; i < pontos.length; i++) {
    const g = pontos[i] - pontos[i - 1];
    if (g > maior.segundos) maior = { de: +pontos[i - 1].toFixed(2), ate: +pontos[i].toFixed(2), segundos: +g.toFixed(2) };
    if (g > REGUA.semAcontecimento) longos.push([+pontos[i - 1].toFixed(2), +pontos[i].toFixed(2)]);
  }
  // acontecimentos por segundo (picos separados por pelo menos 0,2 s)
  let n = 0, ult = -1; for (const t of evt) if (t - ult >= 0.2) { n++; ult = t; }
  return { limiar: +limiar.toFixed(2), acontecimentos: n, por_segundo: +(n / Math.max(dur, 0.1)).toFixed(2), maior_sem_acontecimento: maior, trechos_sem_acontecimento: longos };
}

// Área lisa: em cada quadro da folha, os blocos de 60 px sem variação e da cor do fundo, sobre o total.
function areaLisa(ff, video, W, H, dur, instantes) {
  const w = Math.round(W / 10), h = Math.round(H / 10), bl = 6;
  const qs = quadrosCrus(ff, video, `fps=${(16 / Math.max(dur, 0.5)).toFixed(4)},scale=${w}:${h}:flags=area,format=rgb24`, w, h, 3);
  return qs.slice(0, 16).map((q, idx) => {
    const blocos = [];
    for (let by = 0; by + bl <= h; by += bl) for (let bx = 0; bx + bl <= w; bx += bl) {
      let sr = 0, sg = 0, sb = 0, sy = 0, syy = 0, n = 0;
      for (let y = by; y < by + bl; y++) for (let x = bx; x < bx + bl; x++) {
        const o = (y * w + x) * 3, r = q[o], g = q[o + 1], b = q[o + 2], l = 0.299 * r + 0.587 * g + 0.114 * b;
        sr += r; sg += g; sb += b; sy += l; syy += l * l; n++;
      }
      const m = sy / n; blocos.push({ r: sr / n, g: sg / n, b: sb / n, dp: Math.sqrt(Math.max(0, syy / n - m * m)) });
    }
    const lisos = blocos.filter((k) => k.dp < 3), porLinha = Math.floor(w / bl), topoN = Math.floor(h / bl / 3) * porLinha;
    const caixas = {}; for (const k of lisos) { const c = [k.r, k.g, k.b].map((v) => Math.floor(v / 20)).join(","); caixas[c] = (caixas[c] || 0) + 1; }
    const fundoC = Object.entries(caixas).sort((x, y) => y[1] - x[1])[0];
    let pct = 0, topo = 0;
    if (fundoC) {
      const doFundo = lisos.filter((k) => [k.r, k.g, k.b].map((v) => Math.floor(v / 20)).join(",") === fundoC[0]);
      const f = doFundo.reduce((s, k) => [s[0] + k.r, s[1] + k.g, s[2] + k.b], [0, 0, 0]).map((v) => v / doFundo.length);
      const doF = (k) => k.dp < 3 && Math.hypot(k.r - f[0], k.g - f[1], k.b - f[2]) < 26;
      pct = 100 * blocos.filter(doF).length / blocos.length;
      topo = 100 * blocos.slice(0, topoN).filter(doF).length / Math.max(1, topoN);
    }
    return { t: instantes[idx], liso_pct: +pct.toFixed(0), topo_liso_pct: +topo.toFixed(0) };
  });
}

// Quadro a quadro, em cinza a 180 px de largura: o brilho médio (0 a 255), o detalhe (fração dos blocos de 6 x 6 px com
// borda: degrau de 24 ou mais para o vizinho; fundo liso, degradê e grão ficam abaixo; texto, cartão, foto e rosto têm)
// e a diferença para o quadro anterior (média dos blocos, que ignora o grão). Guarda o quadro 0 e o último reduzidos.
// Cena cheia dá 0,15 a 0,55 de detalhe; texto curto sozinho 0,04 a 0,10; tela só com fundo 0 a 0,02.
const CORTES = {
  largura: 180, borda: 24, bloco: 6,
  corteDif: 8, corteFator: 4,                 // corte seco: diferença >= 8 e 4 vezes a mediana dos vizinhos
  vazio: 0.03, quaseVazio: 0.10, quaseFator: 0.3, vazioJanela: 0.3, vazioFracao: 0.6, escureceS: 0.2, escureceCheio: 0.15, cenaMin: 0.15,
  claraoCorte: 80, claraoDelta: 140, claraoJanela: 0.1, flashDelta: 60, flashQuadros: 2,
  lacoMedia: 3, lacoCelula: 8,               // emenda do laço: média dos blocos e a pior célula de uma grade 4 x 6
};

function quadroAQuadro(ff, video, W, H) {
  const w = CORTES.largura, h = Math.max(CORTES.bloco * 2, Math.round((H * w) / W / 2) * 2), B = CORTES.bloco;
  const qs = quadrosCrus(ff, video, `scale=${w}:${h}:flags=area,format=gray`, w, h, 1);
  const bx = Math.floor(w / B), by = Math.floor(h / B);
  const luz = [], detalhe = [], dif = [], reduz = (q) => {
    const r = new Float32Array(bx * by);
    for (let y = 0; y < by * B; y++) for (let x = 0; x < bx * B; x++) r[Math.floor(y / B) * bx + Math.floor(x / B)] += q[y * w + x];
    for (let i = 0; i < r.length; i++) r[i] /= B * B;
    return r;
  };
  let ant = null, primeiro = null, ultimo = null;
  for (const q of qs) {
    let soma = 0; const nb = new Uint16Array(bx * by);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x, v = q[k]; soma += v;
      const gx = x + 1 < w ? Math.abs(q[k + 1] - v) : 0, gy = y + 1 < h ? Math.abs(q[k + w] - v) : 0;
      if (Math.max(gx, gy) >= CORTES.borda && x < bx * B && y < by * B) nb[Math.floor(y / B) * bx + Math.floor(x / B)]++;
    }
    let comBorda = 0; for (const c of nb) if (c >= 2) comBorda++;
    luz.push(soma / (w * h)); detalhe.push(comBorda / nb.length);
    const r = reduz(q);
    if (ant) { let s = 0; for (let i = 0; i < r.length; i++) s += Math.abs(r[i] - ant[i]); dif.push(s / r.length); } else dif.push(0);
    if (!primeiro) primeiro = r;
    ant = ultimo = r;
  }
  // emenda do laço: o último quadro contra o quadro 0, na média e na pior célula de uma grade 4 x 6 (um cartão fora do
  // lugar num canto pesa pouco na média e muito na célula)
  let laco = null;
  if (primeiro && ultimo && qs.length > 2) {
    const GX = 4, GY = 6, cel = new Float32Array(GX * GY), cnt = new Float32Array(GX * GY); let s = 0;
    for (let y = 0; y < by; y++) for (let x = 0; x < bx; x++) {
      const d = Math.abs(primeiro[y * bx + x] - ultimo[y * bx + x]), c = Math.min(GY - 1, Math.floor((y * GY) / by)) * GX + Math.min(GX - 1, Math.floor((x * GX) / bx));
      s += d; cel[c] += d; cnt[c]++;
    }
    let pior = 0; for (let i = 0; i < cel.length; i++) pior = Math.max(pior, cel[i] / Math.max(1, cnt[i]));
    const passos = dif.slice(1).sort((a, b) => a - b);
    laco = { media: +(s / (bx * by)).toFixed(2), pior_celula: +pior.toFixed(2), passo_mediano: +(passos[Math.floor(passos.length / 2)] || 0).toFixed(2) };
  }
  return { luz, detalhe, dif, laco, n: qs.length };
}

function mediana(l) { const o = [...l].sort((a, b) => a - b); return o.length ? o[Math.floor(o.length / 2)] : 0; }

// Corte seco: salto isolado na diferença (a dissolução e o movimento espalham a mudança por vários quadros).
function detectarCortes(dif, lado = 3) {
  const out = [];
  for (let k = 1; k < dif.length; k++) {
    if (dif[k] < CORTES.corteDif) continue;
    const med = mediana([...dif.slice(Math.max(1, k - lado), k), ...dif.slice(k + 1, k + 1 + lado)]);
    if (dif[k] >= CORTES.corteFator * med) { if (out.length && out[out.length - 1] === k - 1) out[out.length - 1] = k; else out.push(k); }
  }
  return out;
}

// Cena que começa vazia: na troca de cena (corte seco ou a imagem cheia sumindo em até 0,2 s), a cena nova cai num
// quadro só com fundo e, nos primeiros 0,3 s, 60% dos quadros estão vazios ou quase (um cartão apagado, uma palavra
// solta entrando devagar). Cena mais curta que 0,15 s é um flash: fica com o clarão.
function cenasVazias(detalhe, dif, fps) {
  const n = detalhe.length, jan = Math.max(1, Math.round(CORTES.vazioJanela * fps)), minimo = Math.max(1, Math.round(CORTES.cenaMin * fps));
  const q = Math.max(1, Math.round(CORTES.escureceS * fps)), cortes = detectarCortes(dif), trocas = new Map(cortes.map((c) => [c, "corte seco"]));
  for (let k = 1; k < n; k++) {
    if (detalhe[k] < CORTES.vazio && detalhe[k - 1] >= CORTES.vazio && Math.max(...detalhe.slice(Math.max(0, k - q), k)) >= CORTES.escureceCheio && !cortes.some((c) => Math.abs(k - c) <= q)) trocas.set(k, "a cena some de repente");
  }
  const ks = [...trocas.keys()].sort((a, b) => a - b), out = [];
  ks.forEach((c, i) => {
    const prox = i + 1 < ks.length ? ks[i + 1] : n;
    if (c === 0 || prox - c < minimo) return;
    const antes = Math.max(...detalhe.slice(Math.max(0, c - jan), c)), quase = Math.min(CORTES.quaseVazio, CORTES.quaseFator * antes);
    const seg = detalhe.slice(c, Math.min(c + jan, prox)), vazios = seg.filter((v) => v < CORTES.vazio || v < quase).length;
    if (Math.min(...seg.slice(0, 2)) >= CORTES.vazio || vazios < Math.ceil(CORTES.vazioFracao * seg.length - 1e-9)) return;
    let cheio = null; for (let k = c; k < prox; k++) if (detalhe[k] >= Math.max(CORTES.vazio, quase)) { cheio = k; break; }
    out.push({ t: +(c / fps).toFixed(2), como: trocas.get(c), cheio_em: cheio == null ? null : +(cheio / fps).toFixed(2) });
  });
  return out;
}

// Clarão: 1 ou 2 quadros que piscam 60 ou mais acima (ou abaixo) dos vizinhos; ou o brilho médio que vira 80 ou mais
// de um quadro para o seguinte (corte seco entre claro e escuro), ou 140 ou mais em até 0,1 s (dissolução curta demais).
// A dissolução de verdade e o cartão claro que entra rápido mudam em passos pequenos e passam.
function claroes(luz, fps) {
  const n = luz.length, J = Math.max(1, Math.round(CORTES.claraoJanela * fps)), usados = new Set(), evs = [];
  for (let m = 1; m <= CORTES.flashQuadros; m++) for (let k = 1; k < n - m; k++) {
    let livre = true; for (let j = k - 1; j <= k + m; j++) if (usados.has(j)) livre = false;
    if (!livre) continue;
    const seg = luz.slice(k, k + m), a = luz[k - 1], b = luz[k + m];
    const claro = Math.min(...seg) - Math.max(a, b), escuro = Math.min(a, b) - Math.max(...seg);
    if (Math.max(claro, escuro) >= CORTES.flashDelta) {
      evs.push({ t: +(k / fps).toFixed(2), tipo: claro >= escuro ? `pisca claro por ${m} quadro(s)` : `pisca escuro por ${m} quadro(s)`, de: Math.round(a), para: Math.round(claro >= escuro ? Math.max(...seg) : Math.min(...seg)) });
      for (let j = k - 1; j <= k + m; j++) usados.add(j);
    }
  }
  const lim = Math.min(CORTES.claraoCorte, CORTES.claraoDelta);
  for (let k = J; k < n;) {
    let livre = true; for (let j = k - J; j <= k; j++) if (usados.has(j)) livre = false;
    if (Math.abs(luz[k] - luz[k - J]) < lim || !livre) { k++; continue; }
    let fim = k; while (fim + 1 < n && Math.abs(luz[fim + 1] - luz[fim + 1 - J]) >= lim) fim++;
    let kk = k; for (let j = k; j <= fim; j++) if (Math.abs(luz[j] - luz[j - J]) > Math.abs(luz[kk] - luz[kk - J])) kk = j;
    let qq = Math.max(1, k - J + 1); for (let j = qq; j <= fim; j++) if (Math.abs(luz[j] - luz[j - 1]) > Math.abs(luz[qq] - luz[qq - 1])) qq = j;
    const delta = luz[kk] - luz[kk - J], degrau = luz[qq] - luz[qq - 1];
    if (Math.abs(degrau) >= CORTES.claraoCorte || Math.abs(delta) >= CORTES.claraoDelta)
      evs.push({ t: +(qq / fps).toFixed(2), tipo: Math.abs(degrau) >= CORTES.claraoCorte ? "corte seco entre claro e escuro" : "troca de claro e escuro rápida demais", de: Math.round(luz[kk - J]), para: Math.round(luz[kk]) });
    k = fim + 1;
  }
  return evs.sort((a, b) => a.t - b.t);
}

// O fim da fala: assets/fala.js (scripts/legenda.mjs) traz o instante em que a última palavra acaba.
function fimDaFala(projeto) {
  const arq = join(projeto, "assets", "fala.js");
  if (!existsSync(arq)) return null;
  const txt = readFileSync(arq, "utf8"), i = txt.indexOf("window.FALA"), j = txt.lastIndexOf("}");
  try { const f = JSON.parse(txt.slice(txt.indexOf("{", i), j + 1)); return Number.isFinite(f.fimFala) ? f.fimFala : null; } catch { return null; }
}

export function medir(video, projeto, extra = {}) {
  const ff = ffmpeg(), fp = ffprobe();
  if (!ff || !fp) throw new Error("Falta o ffmpeg. Rode: node <skill>/scripts/motor.mjs instalar");
  const info = JSON.parse(rodar(fp, ["-v", "error", "-show_entries", "format=duration,size:stream=codec_type,width,height,r_frame_rate", "-of", "json", video]).saida || "{}");
  const v = (info.streams || []).find((s) => s.codec_type === "video") || {};
  const temAudio = (info.streams || []).some((s) => s.codec_type === "audio");
  const dur = Number(info.format?.duration || 0);
  const W = v.width || 1080, H = v.height || 1920;
  const [n, d] = String(v.r_frame_rate || "30/1").split("/").map(Number);
  const out = { video, duracao: +dur.toFixed(2), largura: W, altura: H, fps: +(n / (d || 1)).toFixed(2), tamanho_mb: +(Number(info.format?.size || 0) / 1048576).toFixed(1), audio: temAudio };

  const dirC = join(dirname(video), "conferencia"); mkdirSync(dirC, { recursive: true });
  const folha = join(dirC, "folha.jpg");
  const larg = W >= H ? 480 : 270;
  rodar(ff, ["-y", "-v", "error", "-i", video, "-vf", `fps=${(16 / Math.max(dur, 0.5)).toFixed(4)},scale=${larg}:-2,tile=4x4:padding=6:color=0x202020`, "-frames:v", "1", "-q:v", "3", folha]);
  out.folha = folha;
  out.instantes_da_folha = Array.from({ length: 16 }, (_, i) => +((i + 0.5) * dur / 16).toFixed(2));
  const ritmoImg = join(dirC, "ritmo.jpg"), linhas = Math.max(1, Math.ceil(dur * 4 / 10));
  rodar(ff, ["-y", "-v", "error", "-i", video, "-vf", `fps=4,scale=${W >= H ? 192 : 108}:-2,tile=10x${linhas}:padding=3:color=0x202020`, "-frames:v", "1", "-q:v", "4", ritmoImg]);
  out.ritmo_folha = ritmoImg;

  // parado: quadro sem mudança nenhuma (nem câmera)
  const fz = rodar(ff, ["-v", "info", "-i", video, "-vf", "scale=270:-2,gblur=sigma=1.5,freezedetect=n=-60dB:d=0.3", "-map", "0:v", "-f", "null", "-"]).erro;
  const ini = [...fz.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const fim = [...fz.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const trechos = ini.map((s, i) => [s, fim[i] != null ? fim[i] : dur]);
  const corte = Math.max(0, dur - REGUA.fecho);
  const parado = trechos.reduce((t, [s, e]) => t + Math.max(0, Math.min(e, corte) - s), 0);
  const semFecho = trechos.filter(([s]) => s < corte).map(([s, e]) => [s, Math.min(e, corte)]);
  const maior = semFecho.reduce((m, [s, e]) => (e - s > m[1] - m[0] ? [s, e] : m), [0, 0]);
  out.parado_pct = corte ? +(100 * parado / corte).toFixed(1) : 0;
  out.maior_parado = { de: +maior[0].toFixed(2), ate: +maior[1].toFixed(2), segundos: +(maior[1] - maior[0]).toFixed(2) };
  out.trechos_parados = semFecho.map(([s, e]) => [+s.toFixed(2), +e.toFixed(2)]);

  try { out.ritmo = ritmo(ff, video, W, H, dur); } catch (e) { out.ritmo = { erro: String(e.message || e) }; }
  try { out.area_lisa = areaLisa(ff, video, W, H, dur, out.instantes_da_folha); } catch (e) { out.area_lisa = []; }

  // quadro a quadro: quadro 0, emenda do laço, cena que começa vazia e clarão
  try {
    const qq = quadroAQuadro(ff, video, W, H), fpsR = qq.n / Math.max(dur, 0.1);
    out.quadro0_detalhe = +(qq.detalhe[0] || 0).toFixed(3);
    out.laco = qq.laco;
    out.cenas_vazias = cenasVazias(qq.detalhe, qq.dif, fpsR);
    out.claroes = claroes(qq.luz, fpsR);
  } catch (e) { out.quadro_a_quadro_erro = String(e.message || e); }

  if (temAudio) {
    const eb = rodar(ff, ["-v", "info", "-nostats", "-i", video, "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"]).erro;
    const sum = eb.slice(eb.lastIndexOf("Summary:"));
    out.lufs = Number((sum.match(/I:\s+(-?[\d.]+) LUFS/) || [])[1]);
    out.pico_db = Number((sum.match(/Peak:\s+(-?[\d.]+) dBFS/) || [])[1]);
  }

  if (projeto && existsSync(join(projeto, "index.html"))) {
    const html = readFileSync(join(projeto, "index.html"), "utf8");
    const corpo = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ");
    out.travessao = (corpo.match(/[\u2014\u2013]/g) || []).length;
    out.emoji = (corpo.match(/\p{Extended_Pictographic}/gu) || []).length;
    const semScript = html.replace(/<script[\s\S]*?<\/script>/gi, " ");
    const tams = {}; for (const m of semScript.matchAll(/font-size\s*:\s*([\d.]+)px/g)) { const t = Number(m[1]); if (t > 0 && t < REGUA.letraLeitura) tams[t] = (tams[t] || 0) + 1; }
    out.letras_pequenas = Object.entries(tams).map(([t, q]) => `${t} px (${q}x)`);
    out.laco_pedido = /S\.(trava|volta|ciclo)\s*\(|laco\s*:\s*true|data-laco/.test(html);
    const ff2 = fimDaFala(projeto);
    if (ff2 != null) { out.fim_da_fala = +ff2.toFixed(2); out.tela_final = +(dur - ff2).toFixed(2); }
    out.fecho_de_modelo = /link\s+(est[aá]\s+)?(logo\s+)?(aqui\s+)?(abaixo|embaixo|na bio)|clique\s+(abaixo|no link)/i.test(corpo);
  }

  if (extra.laco) out.laco_pedido = true;
  if (extra.leve) out.leve = extra.leve;
  if (extra.capa) out.capa = extra.capa;

  const alertas = [];
  if (out.quadro0_detalhe != null && out.quadro0_detalhe < CORTES.vazio) alertas.push(`O quadro 0 está só com o fundo (detalhe ${out.quadro0_detalhe}). Ele é a miniatura no feed e o que aparece antes do play: comece com o objeto, o título ou a pessoa já na tela.`);
  else if (out.quadro0_detalhe != null && out.quadro0_detalhe < REGUA.quadro0Gancho) alertas.push(`O quadro 0 tem pouco na tela (detalhe ${out.quadro0_detalhe}; com o gancho escrito e o objeto passa de ${REGUA.quadro0Gancho}). Ele vira a miniatura: o título do gancho já escrito no quadro 0, grande, com o objeto.`);
  if (out.laco && out.laco_pedido && (out.laco.media > CORTES.lacoMedia || out.laco.pior_celula > CORTES.lacoCelula)) alertas.push(`O laço não emenda: o último quadro difere do quadro 0 em ${out.laco.media} na média e ${out.laco.pior_celula} na pior parte da tela (um passo normal entre quadros é ${out.laco.passo_mediano}; a régua é até ${CORTES.lacoMedia} e ${CORTES.lacoCelula}). Confira o S.volta e o S.trava no fim, e se todo movimento contínuo dá voltas inteiras (S.ciclo).`);
  for (const c of out.cenas_vazias || []) alertas.push(`Cena que começa vazia em ${c.t} s (${c.como}): o quadro fica só com o fundo${c.cheio_em != null ? ` até ${c.cheio_em} s` : ""}. Corte para a cena já com algo na tela, ou faça o próximo objeto chegar enquanto o anterior sai.`);
  for (const c of out.claroes || []) alertas.push(`Clarão em ${c.t} s (${c.tipo}, brilho de ${c.de} para ${c.para}): estica a passagem para uns 0,3 s ou aproxima a cor das duas cenas.`);
  if (out.tela_final != null && out.tela_final < 0) alertas.push(`A fala é cortada: a última palavra acaba em ${out.fim_da_fala} s e o vídeo em ${out.duracao} s. Aumente o data-duration para ${(out.fim_da_fala + REGUA.telaFinal).toFixed(1)} s.`);
  else if (out.tela_final != null && out.tela_final < REGUA.telaFinal) alertas.push(`Tela final de ${out.tela_final} s depois da última palavra (${out.fim_da_fala} s); a régua é ${REGUA.telaFinal} s, para a chamada ser lida. Aumente o data-duration para ${(out.fim_da_fala + REGUA.telaFinal).toFixed(1)} s.`);
  if (out.leve?.mb > REGUA.leveMb) alertas.push(`A cópia leve ficou com ${out.leve.mb} MB; o WhatsApp manda como vídeo até ${REGUA.leveMb} MB sem recomprimir.`);
  if (out.parado_pct > REGUA.paradoPct) alertas.push(`Parado demais: ${out.parado_pct}% do vídeo sem mudança nenhuma (a régua é até ${REGUA.paradoPct}%). Trechos: ${out.trechos_parados.map((t) => t.join(" a ")).join("; ")} s.`);
  if (out.maior_parado.segundos >= REGUA.paradoMaior) alertas.push(`Trecho parado de ${out.maior_parado.segundos} s (${out.maior_parado.de} a ${out.maior_parado.ate} s), fora o fecho. A régua é menos de ${REGUA.paradoMaior} s.`);
  if (out.ritmo?.trechos_sem_acontecimento?.length) alertas.push(`Sem acontecimento por mais de ${REGUA.semAcontecimento} s em ${out.ritmo.trechos_sem_acontecimento.map((t) => t.join(" a ")).join("; ")} s: ponha ali uma entrada, uma palavra que bate, um objeto que pousa ou a câmera mudando de direção, na grade da batida.`);
  const lisos = (out.area_lisa || []).filter((q) => q.liso_pct > REGUA.lisoPct);
  if (lisos.length) alertas.push(`Área lisa acima de ${REGUA.lisoPct}% em ${lisos.map((q) => `${q.t} s (${q.liso_pct}%)`).join(", ")}: aumente o objeto, aproxime a câmera ou ponha o palco no vazio (só um respiro de cor feito de propósito pode).`);
  const topos = (out.area_lisa || []).filter((q) => q.topo_liso_pct > REGUA.topoLisoPct);
  if (topos.length) alertas.push(`Topo vazio (o terço de cima mais de ${REGUA.topoLisoPct}% só fundo) em ${topos.map((q) => `${q.t} s (${q.topo_liso_pct}%)`).join(", ")}: o título, a pergunta da cena ou o objeto sobem para lá.`);
  if (out.letras_pequenas?.length) alertas.push(`Letras abaixo de ${REGUA.letraLeitura} px no index.html: ${out.letras_pequenas.join(", ")}. Texto de leitura fica em ${REGUA.letraLeitura} px ou mais; rótulo em 30 ou mais; menor só detalhe de tela desenhada que ninguém precisa ler.`);
  if (out.fecho_de_modelo) alertas.push(`Fecho de modelo ("link abaixo", "clique no link"): troque pela chamada concreta do fecho do conceito (o que fazer e onde).`);
  if (temAudio && Number.isFinite(out.lufs) && (out.lufs < -16.5 || out.lufs > -12.5)) alertas.push(`Volume em ${out.lufs} LUFS; o alvo é -14.`);
  if (temAudio && Number.isFinite(out.pico_db) && out.pico_db > REGUA.picoMax) alertas.push(`Pico verdadeiro em ${out.pico_db} dBTP: o Instagram e o WhatsApp recomprimem e estouram. A régua é até ${REGUA.picoMax} dBTP (o render.mjs já nivela; se ficou acima, baixe o som mais alto da trilha ou dos efeitos).`);
  if (!temAudio) alertas.push("O vídeo está sem som. A régua pede a trilha e um som em cada movimento (scripts/sons.mjs).");
  if (out.travessao) alertas.push(`${out.travessao} travessão(ões) no texto da tela: troque por vírgula ou ponto.`);
  if (out.emoji) alertas.push(`${out.emoji} emoji(s) no texto da tela: troque por um ícone desenhado.`);
  out.alertas = alertas;
  out.medidas_ok = alertas.length === 0;
  out.abaixo_da_regua = !out.medidas_ok;
  writeFileSync(join(dirC, "relatorio.json"), JSON.stringify(out, null, 2) + "\n");
  return out;
}

export function imprimir(m) {
  console.log(`Vídeo: ${m.largura}x${m.altura}, ${m.fps} qps, ${m.duracao} s, ${m.tamanho_mb} MB${m.audio ? `, som em ${m.lufs} LUFS (pico ${m.pico_db} dB)` : ", sem som"}`);
  console.log(`Parado: ${m.parado_pct}% | maior trecho parado: ${m.maior_parado.segundos} s`);
  if (m.ritmo && !m.ritmo.erro) console.log(`Ritmo: ${m.ritmo.acontecimentos} acontecimentos (${m.ritmo.por_segundo} por segundo) | maior intervalo sem acontecimento: ${m.ritmo.maior_sem_acontecimento.segundos} s (${m.ritmo.maior_sem_acontecimento.de} a ${m.ritmo.maior_sem_acontecimento.ate} s)`);
  if (m.laco) console.log(`Laço (último quadro contra o quadro 0): ${m.laco.media} na média, ${m.laco.pior_celula} na pior parte${m.laco_pedido ? "" : " (o projeto não pede laço: só informação)"}`);
  if (m.tela_final != null) console.log(`Tela final depois da última palavra: ${m.tela_final} s`);
  if (m.cenas_vazias || m.claroes) console.log(`Cenas que começam vazias: ${(m.cenas_vazias || []).length} | clarões: ${(m.claroes || []).length}`);
  if (m.leve) console.log(m.leve.erro ? `Cópia leve: não saiu (${m.leve.erro})` : `Cópia leve: ${m.leve.arquivo} (${m.leve.mb} MB)`);
  if (m.capa?.arquivo) console.log(`Capa: ${m.capa.arquivo}`);
  if (m.area_lisa?.length) console.log(`Área lisa por quadro da folha (%): ${m.area_lisa.map((q) => q.liso_pct).join(" ")}`);
  console.log(m.alertas.length ? "Alertas:\n- " + m.alertas.join("\n- ") : "Medidas dentro da régua.");
  if (m.abaixo_da_regua) console.log(`\nAbaixo da régua em ${m.alertas.length} item(ns). Cada alerta diz o instante e como corrigir (referencias/regua.md); corrija o que der com o material que ela tem e renderize de novo. O que ficar, vai dito numa linha junto do vídeo.`);
  if (m.area_lisa?.length) console.log(`Topo liso por quadro da folha (%): ${m.area_lisa.map((q) => q.topo_liso_pct).join(" ")}`);
  console.log(`\nFolha de quadros: ${m.folha}`);
  console.log(`Instantes da folha (s): ${m.instantes_da_folha.join(", ")}`);
  console.log(`Folha do ritmo (4 por segundo): ${m.ritmo_folha}`);
  console.log(`\nAgora a autoconferência (referencias/regua.md): leia as duas folhas, passe a lista de reprovação em cada um dos 16 quadros e escreva conferencia/AUTOCONFERENCIA.md. Cena reprovada ou medida fora da régua: refaça e renderize de novo.`);
}
