import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { ffmpeg, ffprobe, rodar } from "./comum.mjs";

// A régua medida (referencias/regua.md). O fecho é o último segundo: ali o quadro pode assentar.
export const REGUA = { paradoPct: 2, paradoMaior: 0.5, semAcontecimento: 1.2, lisoPct: 40, letraLeitura: 40, fecho: 1.0 };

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
  const qs = quadrosCrus(ff, video, `fps=30,scale=${w}:${h}:flags=area,format=gray`, w, h, 1);
  // janela de 0,2 s (6 quadros): pega também a entrada que leva meio segundo, não só o corte seco. A mudança é a da
  // célula que mais mudou numa grade de 4 x 6, para uma palavra pequena que entra contar tanto quanto uma troca.
  const J = 6, GX = 4, GY = 6, cw = Math.floor(w / GX), ch = Math.floor(h / GY), dif = [];
  for (let i = 0; i < qs.length; i++) {
    if (i < J) { dif.push(0); continue; }
    const a = qs[i - J], b = qs[i]; let maior = 0;
    for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
      let s = 0; for (let y = gy * ch; y < (gy + 1) * ch; y++) for (let x = gx * cw; x < (gx + 1) * cw; x++) { const k = y * w + x; s += Math.abs(a[k] - b[k]); }
      maior = Math.max(maior, s / (cw * ch));
    }
    dif.push(maior);
  }
  const ord = dif.slice(J).sort((x, y) => x - y), mediana = ord[Math.floor(ord.length / 2)] || 0;
  const limiar = Math.max(12, mediana * 1.8);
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
    const lisos = blocos.filter((k) => k.dp < 3);
    const caixas = {}; for (const k of lisos) { const c = [k.r, k.g, k.b].map((v) => Math.floor(v / 20)).join(","); caixas[c] = (caixas[c] || 0) + 1; }
    const fundoC = Object.entries(caixas).sort((x, y) => y[1] - x[1])[0];
    let pct = 0;
    if (fundoC) {
      const doFundo = lisos.filter((k) => [k.r, k.g, k.b].map((v) => Math.floor(v / 20)).join(",") === fundoC[0]);
      const f = doFundo.reduce((s, k) => [s[0] + k.r, s[1] + k.g, s[2] + k.b], [0, 0, 0]).map((v) => v / doFundo.length);
      pct = 100 * lisos.filter((k) => Math.hypot(k.r - f[0], k.g - f[1], k.b - f[2]) < 26).length / blocos.length;
    }
    return { t: instantes[idx], liso_pct: +pct.toFixed(0) };
  });
}

export function medir(video, projeto) {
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
    out.fecho_de_modelo = /link\s+(est[aá]\s+)?(logo\s+)?(aqui\s+)?(abaixo|embaixo|na bio)|clique\s+(abaixo|no link)/i.test(corpo);
  }

  const alertas = [];
  if (out.parado_pct > REGUA.paradoPct) alertas.push(`Parado demais: ${out.parado_pct}% do vídeo sem mudança nenhuma (a régua é até ${REGUA.paradoPct}%). Trechos: ${out.trechos_parados.map((t) => t.join(" a ")).join("; ")} s.`);
  if (out.maior_parado.segundos >= REGUA.paradoMaior) alertas.push(`Trecho parado de ${out.maior_parado.segundos} s (${out.maior_parado.de} a ${out.maior_parado.ate} s), fora o fecho. A régua é menos de ${REGUA.paradoMaior} s.`);
  if (out.ritmo?.trechos_sem_acontecimento?.length) alertas.push(`Sem acontecimento por mais de ${REGUA.semAcontecimento} s em ${out.ritmo.trechos_sem_acontecimento.map((t) => t.join(" a ")).join("; ")} s: ponha ali uma entrada, uma palavra que bate, um objeto que pousa ou a câmera mudando de direção, na grade da batida.`);
  const lisos = (out.area_lisa || []).filter((q) => q.liso_pct > REGUA.lisoPct);
  if (lisos.length) alertas.push(`Área lisa acima de ${REGUA.lisoPct}% em ${lisos.map((q) => `${q.t} s (${q.liso_pct}%)`).join(", ")}: aumente o objeto, aproxime a câmera ou ponha o palco no vazio (só um respiro de cor feito de propósito pode).`);
  if (out.letras_pequenas?.length) alertas.push(`Letras abaixo de ${REGUA.letraLeitura} px no index.html: ${out.letras_pequenas.join(", ")}. Texto de leitura fica em ${REGUA.letraLeitura} px ou mais; rótulo em 30 ou mais; menor só detalhe de tela desenhada que ninguém precisa ler.`);
  if (out.fecho_de_modelo) alertas.push(`Fecho de modelo ("link abaixo", "clique no link"): troque pela chamada concreta do fecho do conceito (o que fazer e onde).`);
  if (temAudio && Number.isFinite(out.lufs) && (out.lufs < -16.5 || out.lufs > -12.5)) alertas.push(`Volume em ${out.lufs} LUFS; o alvo é -14.`);
  if (temAudio && Number.isFinite(out.pico_db) && out.pico_db > -0.5) alertas.push(`Pico em ${out.pico_db} dB: risco de estourar. Até -1 dB.`);
  if (!temAudio) alertas.push("O vídeo está sem som. A régua pede a trilha e um som em cada movimento (scripts/sons.mjs).");
  if (out.travessao) alertas.push(`${out.travessao} travessão(ões) no texto da tela: troque por vírgula ou ponto.`);
  if (out.emoji) alertas.push(`${out.emoji} emoji(s) no texto da tela: troque por um ícone desenhado.`);
  out.alertas = alertas;
  out.medidas_ok = alertas.length === 0;
  writeFileSync(join(dirC, "relatorio.json"), JSON.stringify(out, null, 2) + "\n");
  return out;
}

export function imprimir(m) {
  console.log(`Vídeo: ${m.largura}x${m.altura}, ${m.fps} qps, ${m.duracao} s, ${m.tamanho_mb} MB${m.audio ? `, som em ${m.lufs} LUFS (pico ${m.pico_db} dB)` : ", sem som"}`);
  console.log(`Parado: ${m.parado_pct}% | maior trecho parado: ${m.maior_parado.segundos} s`);
  if (m.ritmo && !m.ritmo.erro) console.log(`Ritmo: ${m.ritmo.acontecimentos} acontecimentos (${m.ritmo.por_segundo} por segundo) | maior intervalo sem acontecimento: ${m.ritmo.maior_sem_acontecimento.segundos} s (${m.ritmo.maior_sem_acontecimento.de} a ${m.ritmo.maior_sem_acontecimento.ate} s)`);
  if (m.area_lisa?.length) console.log(`Área lisa por quadro da folha (%): ${m.area_lisa.map((q) => q.liso_pct).join(" ")}`);
  console.log(m.alertas.length ? "Alertas:\n- " + m.alertas.join("\n- ") : "Medidas dentro da régua.");
  console.log(`\nFolha de quadros: ${m.folha}`);
  console.log(`Instantes da folha (s): ${m.instantes_da_folha.join(", ")}`);
  console.log(`Folha do ritmo (4 por segundo): ${m.ritmo_folha}`);
  console.log(`\nAgora a autoconferência (referencias/regua.md): leia as duas folhas, passe a lista de reprovação em cada um dos 16 quadros e escreva conferencia/AUTOCONFERENCIA.md. Cena reprovada ou medida fora da régua: refaça e renderize de novo.`);
}
