#!/usr/bin/env node
// Do projeto ao vídeo conferido, num comando:
//   1. confere a composição (o check do motor; erro para aqui)
//   2. renderiza (MP4 H.264)
//   3. acerta o volume em -14 LUFS, o padrão das redes, sem recodificar a imagem
//   4. mede (parado, ritmo, área lisa, letra, volume, texto) e monta as folhas para a autoconferência
//
//   node render.mjs <projeto> [--rascunho] [--nome video-final] [--acabamento]
//   --acabamento: depois do render, a camada de pós (grão, vinheta e aberração de lente; scripts/pos.mjs acabar)
//
// Saída: <projeto>/<nome>.mp4 e <projeto>/conferencia/ (folha.jpg, ritmo.jpg e relatorio.json).
import { existsSync, copyFileSync, renameSync, rmSync, mkdirSync } from "node:fs";
import { join, resolve, basename } from "node:path";
import { lerProjeto, motor, ffmpeg, rodar, args, sair, slug } from "./lib/comum.mjs";
import { medir, imprimir } from "./lib/conferencia.mjs";
import { acabar } from "./pos.mjs";

const a = args();
const pasta = resolve(a._[0] || ".");
const p = lerProjeto(pasta);
const nome = a.nome ? slug(a.nome) : slug(basename(pasta).replace(/-\d{4}-\d{2}-\d{2}(-\d+)?$/, ""));
const ff = ffmpeg();
if (!ff) sair("Falta o ffmpeg. Rode: node <skill>/scripts/motor.mjs instalar");

console.log("1/4 Conferindo a composição ...");
const c = motor(["check"], { cwd: pasta, eco: false });
const txtC = c.saida + "\n" + c.erro;
const resumo = txtC.split(/\r?\n/).filter((l) => /^(Lint|Runtime|Layout|Motion|Contrast|Craft|Audio)$|error\(s\)|errors,|⚠|✖|Check (passed|failed)/.test(l.trim())).slice(0, 60).join("\n");
console.log(resumo);
if (c.codigo !== 0 || /Check failed/.test(txtC)) sair("\nO check achou erro. Corrija antes de renderizar (detalhes acima).", 2);

console.log(`\n2/4 Renderizando (${a.rascunho ? "rascunho" : "qualidade final"}) ...`);
mkdirSync(join(pasta, "renders"), { recursive: true });
const bruto = join("renders", `${nome}-bruto.mp4`);
if (existsSync(join(pasta, bruto))) rmSync(join(pasta, bruto));
const r = motor(["render", "--quality", a.rascunho ? "draft" : "delivery", "--fps", String(p.fps || 30), "--output", bruto], { cwd: pasta, eco: true });
if (r.codigo !== 0 || !existsSync(join(pasta, bruto))) sair("O render falhou (detalhes acima). Rode node <skill>/scripts/hf.mjs doctor para ver o ambiente.", 3);

console.log("\n3/4 Acertando o volume ...");
const final = join(pasta, `${nome}${a.rascunho ? "-rascunho" : ""}.mp4`);
const temAudio = /Audio:/.test(rodar(ff, ["-hide_banner", "-i", join(pasta, bruto)]).erro);
if (temAudio) {
  const m = rodar(ff, ["-hide_banner", "-nostats", "-i", join(pasta, bruto), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"]).erro;
  const j = JSON.parse(m.slice(m.lastIndexOf("{"), m.lastIndexOf("}") + 1) || "{}");
  const filtro = j.input_i && Number.isFinite(Number(j.input_i)) && Number(j.input_i) > -70
    ? `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`
    : "anull";
  const tmp = final + ".tmp.mp4";
  const n = rodar(ff, ["-y", "-v", "error", "-i", join(pasta, bruto), "-c:v", "copy", "-af", filtro, "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp]);
  if (n.codigo !== 0) { console.log("Não consegui acertar o volume; fica o original. " + n.erro.slice(-300)); copyFileSync(join(pasta, bruto), final); }
  else renameSync(tmp, final);
} else copyFileSync(join(pasta, bruto), final);

if (a.acabamento) {
  console.log("\n    Camada de pós (grão, vinheta e aberração de lente) ...");
  const tmp = final + ".acab.mp4", r2 = acabar(final, tmp, {});
  if (r2.codigo !== 0) console.log("A camada de pós falhou; fica o vídeo sem ela. " + r2.erro.slice(-300));
  else renameSync(tmp, final);
}

console.log("\n4/4 Conferindo o vídeo ...");
const m = medir(final, pasta);
console.log(`Vídeo: ${final}`);
imprimir(m);
