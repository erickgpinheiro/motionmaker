// Medidas da conferência, usadas por conferir.mjs e render.mjs.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { ffmpeg, ffprobe, rodar } from "./comum.mjs";

export function medir(video, projeto) {
  const ff = ffmpeg(), fp = ffprobe();
  if (!ff || !fp) throw new Error("Falta o ffmpeg. Rode: node <skill>/scripts/motor.mjs instalar");
  const info = JSON.parse(rodar(fp, ["-v", "error", "-show_entries", "format=duration,size:stream=codec_type,width,height,r_frame_rate", "-of", "json", video]).saida || "{}");
  const v = (info.streams || []).find((s) => s.codec_type === "video") || {};
  const temAudio = (info.streams || []).some((s) => s.codec_type === "audio");
  const dur = Number(info.format?.duration || 0);
  const [n, d] = String(v.r_frame_rate || "30/1").split("/").map(Number);
  const out = { video, duracao: +dur.toFixed(2), largura: v.width, altura: v.height, fps: +(n / (d || 1)).toFixed(2), tamanho_mb: +(Number(info.format?.size || 0) / 1048576).toFixed(1), audio: temAudio };

  // folha de quadros
  const dirC = join(dirname(video), "conferencia"); mkdirSync(dirC, { recursive: true });
  const folha = join(dirC, "folha.jpg");
  const larg = (v.width || 1080) >= (v.height || 1920) ? 480 : 270;
  rodar(ff, ["-y", "-v", "error", "-i", video, "-vf", `fps=${(16 / Math.max(dur, 0.5)).toFixed(4)},scale=${larg}:-2,tile=4x4:padding=6:color=0x202020`, "-frames:v", "1", "-q:v", "3", folha]);
  out.folha = folha;
  out.instantes_da_folha = Array.from({ length: 16 }, (_, i) => +((i + 0.5) * dur / 16).toFixed(2));

  // tempo parado: trechos de 0,4 s ou mais sem mudança visível (em tamanho pequeno e borrado, para o grão não contar)
  const fz = rodar(ff, ["-v", "info", "-i", video, "-vf", "scale=270:-2,gblur=sigma=1.5,freezedetect=n=-60dB:d=0.4", "-map", "0:v", "-f", "null", "-"]).erro;
  const ini = [...fz.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const fim = [...fz.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const trechos = ini.map((s, i) => [s, fim[i] != null ? fim[i] : dur]);
  // o fecho (último 1,6 s) pode segurar a marca parada: fica fora da conta
  const corte = Math.max(0, dur - 1.6);
  const parado = trechos.reduce((t, [s, e]) => t + Math.max(0, Math.min(e, corte) - s), 0);
  const semFecho = trechos.filter(([s]) => s < dur - 1.6);
  const maior = semFecho.reduce((m, [s, e]) => (e - s > m[1] - m[0] ? [s, e] : m), [0, 0]);
  out.parado_pct = corte ? +(100 * parado / corte).toFixed(1) : 0;
  out.maior_parado = { de: +maior[0].toFixed(2), ate: +maior[1].toFixed(2), segundos: +(maior[1] - maior[0]).toFixed(2) };
  out.trechos_parados = trechos.map(([s, e]) => [+s.toFixed(2), +e.toFixed(2)]);

  // volume
  if (temAudio) {
    const eb = rodar(ff, ["-v", "info", "-nostats", "-i", video, "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"]).erro;
    const sum = eb.slice(eb.lastIndexOf("Summary:"));
    out.lufs = Number((sum.match(/I:\s+(-?[\d.]+) LUFS/) || [])[1]);
    out.pico_db = Number((sum.match(/Peak:\s+(-?[\d.]+) dBFS/) || [])[1]);
  }

  // texto na tela
  if (projeto && existsSync(join(projeto, "index.html"))) {
    const html = readFileSync(join(projeto, "index.html"), "utf8");
    const corpo = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ");
    out.travessao = (corpo.match(/[\u2014\u2013]/g) || []).length;
    out.emoji = (corpo.match(/\p{Extended_Pictographic}/gu) || []).length;
  }

  // veredito
  const alertas = [];
  if (out.parado_pct > 15) alertas.push(`Parado demais: ${out.parado_pct}% do vídeo sem mudança (a régua é até 15%). Dê deriva de câmera ou um acontecimento aos trechos: ${out.trechos_parados.map((t) => t.join(" a ")).join("; ")} s.`);
  if (out.maior_parado.segundos > 1.2) alertas.push(`Trecho parado de ${out.maior_parado.segundos} s (${out.maior_parado.de} a ${out.maior_parado.ate} s), fora o fecho. Até 1,2 s.`);
  if (temAudio && Number.isFinite(out.lufs) && (out.lufs < -16.5 || out.lufs > -12.5)) alertas.push(`Volume em ${out.lufs} LUFS; o alvo é -14.`);
  if (temAudio && Number.isFinite(out.pico_db) && out.pico_db > -0.5) alertas.push(`Pico em ${out.pico_db} dB: risco de estourar. Até -1 dB.`);
  if (!temAudio) alertas.push("O vídeo está sem som. A régua pede um som em cada movimento (scripts/sons.mjs).");
  if (out.travessao) alertas.push(`${out.travessao} travessão(ões) no texto da tela: troque por vírgula ou ponto.`);
  if (out.emoji) alertas.push(`${out.emoji} emoji(s) no texto da tela: troque por um ícone desenhado.`);
  out.alertas = alertas;
  out.medidas_ok = alertas.length === 0;
  writeFileSync(join(dirC, "relatorio.json"), JSON.stringify(out, null, 2) + "\n");
  return out;
}

