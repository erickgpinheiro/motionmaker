// A entrega para o celular: a cópia leve (WhatsApp, Instagram pelo celular, e-mail) e a capa.
//
// Cópia leve: H.264 em duas passadas, com a taxa calculada pela duração para o arquivo caber em uns 14,5 MB (o WhatsApp
// manda como vídeo até 16 MB sem recomprimir de novo), teto de 2600 kbps (acima disso não se vê diferença no celular),
// som AAC 96 kbps e o índice no começo do arquivo (toca antes de baixar tudo).
// Capa: o quadro de 0,2 s em JPG (o primeiro quadro pode estar no meio de uma entrada; 0,2 s já mostra a cena).
import { existsSync, statSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { rodar } from "./comum.mjs";

export const LEVE = { alvoMb: 14.5, limiteMb: 15, tetoKbps: 2600, pisoKbps: 300, audioKbps: 96, capaS: 0.2 };

export function duracao(fp, video) {
  const j = JSON.parse(rodar(fp, ["-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", video]).saida || "{}");
  return { dur: Number(j.format?.duration || 0), audio: (j.streams || []).some((s) => s.codec_type === "audio") };
}

const mb = (arq) => +(statSync(arq).size / 1048576).toFixed(1);

// tune: "animation" para motion (cores chapadas, bordas limpas); "film" quando a maior parte é gente filmada.
export function copiaLeve(ff, fp, video, saida, { tune = "animation" } = {}) {
  const { dur, audio } = duracao(fp, video);
  if (!dur) return { erro: "não consegui ler a duração do vídeo" };
  let kbps = Math.min(LEVE.tetoKbps, Math.floor((LEVE.alvoMb * 8 * 1024) / dur - LEVE.audioKbps - 14));
  if (kbps < LEVE.pisoKbps) return { erro: `vídeo longo demais para caber em ${LEVE.limiteMb} MB com imagem boa (${dur.toFixed(0)} s); mande o arquivo inteiro por link` };
  const log = join(tmpdir(), `motionmaker-leve-${process.pid}`);
  const base = ["-y", "-v", "error", "-i", video, "-c:v", "libx264", "-preset", "slow", "-tune", tune, "-pix_fmt", "yuv420p"];
  let r;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const taxa = ["-b:v", `${kbps}k`, "-maxrate", `${kbps * 2}k`, "-bufsize", `${kbps * 2}k`, "-passlogfile", log];
    r = rodar(ff, [...base, ...taxa, "-pass", "1", "-an", "-f", "null", "-"]);
    if (r.codigo === 0) r = rodar(ff, [...base, ...taxa, "-pass", "2", ...(audio ? ["-c:a", "aac", "-b:a", `${LEVE.audioKbps}k`, "-ar", "48000"] : ["-an"]), "-movflags", "+faststart", saida]);
    for (const s of ["-0.log", "-0.log.mbtree", "-0.log.temp", "-0.log.mbtree.temp"]) if (existsSync(log + s)) rmSync(log + s);
    if (r.codigo !== 0) return { erro: (r.erro || "").slice(-300) };
    if (mb(saida) <= LEVE.limiteMb) break;
    kbps = Math.floor(kbps * 0.85); // o teto de taxa pode deixar passar um pouco: tenta de novo mais baixo
  }
  return { arquivo: saida, mb: mb(saida), kbps };
}

export function capa(ff, video, saida, t = LEVE.capaS) {
  const r = rodar(ff, ["-y", "-v", "error", "-ss", String(t), "-i", video, "-frames:v", "1", "-q:v", "2", saida]);
  return r.codigo === 0 && existsSync(saida) ? { arquivo: saida } : { erro: (r.erro || "").slice(-300) };
}
