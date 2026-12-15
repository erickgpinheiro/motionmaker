#!/usr/bin/env node
// Do projeto ao vídeo conferido, num comando:
//   1. confere a composição (o check do motor): para só em erro que quebra o vídeo (lint, script que estoura);
//      texto coberto, área segura e contraste viram aviso com o instante, para olhar na folha
//   2. renderiza (MP4 H.264)
//   3. acerta o volume em -14 LUFS, o padrão das redes, sem recodificar a imagem
//   4. faz a cópia leve (abaixo de 15 MB, para WhatsApp e celular) e a capa (o quadro de 0,2 s)
//   5. mede (parado, ritmo, área lisa, letra, volume e pico, quadro 0, emenda do laço, cena que começa vazia, clarão,
//      tela final depois da última palavra, texto) e monta as folhas para a autoconferência
//
//   node render.mjs <projeto> [--rascunho] [--nome video-final] [--acabamento] [--laco] [--sem-leve] [--gente]
//                             [--reaproveitar] [--mesmo-assim]
//   --mesmo-assim:  renderiza mesmo com erro de lint ou de script no check (o render pode falhar)
//   --acabamento:   depois do render, a camada de pós (grão, vinheta e aberração de lente; scripts/pos.mjs acabar)
//   --laco:         confere a emenda do laço mesmo sem S.trava, S.volta ou S.ciclo no index.html
//   --sem-leve:     não faz a cópia leve nem a capa (o rascunho já não faz)
//   --gente:        a cópia leve comprime pensando em gente filmada (o padrão pensa em motion)
//   --reaproveitar: não renderiza de novo; usa renders/<nome>-bruto.mp4 que já existe (refazer volume, leve, conferência)
//
// Saída: <projeto>/<nome>.mp4, <nome>-leve.mp4, <nome>-capa.jpg e <projeto>/conferencia/ (folha.jpg, ritmo.jpg e
// relatorio.json).
import { existsSync, copyFileSync, renameSync, rmSync, mkdirSync } from "node:fs";
import { join, resolve, basename } from "node:path";
import { lerProjeto, motor, ffmpeg, ffprobe, rodar, args, sair, slug } from "./lib/comum.mjs";
import { medir, imprimir } from "./lib/conferencia.mjs";
import { acabar } from "./pos.mjs";
import { copiaLeve, capa } from "./lib/entrega.mjs";
import { ultimoRelatorio, classificar, imprimirClassificacao } from "./lib/checagem.mjs";

const a = args();
const pasta = resolve(a._[0] || ".");
const p = lerProjeto(pasta);
const nome = a.nome ? slug(a.nome) : slug(basename(pasta).replace(/-\d{4}-\d{2}-\d{2}(-\d+)?$/, ""));
const ff = ffmpeg();
if (!ff) sair("Falta o ffmpeg. Rode: node <skill>/scripts/motor.mjs instalar");

console.log("1/5 Conferindo a composição ...");
const inicioCheck = Date.now();
const c = motor(["check"], { cwd: pasta, eco: false });
const cl = classificar(ultimoRelatorio(pasta, inicioCheck), pasta);
if (cl.lido) imprimirClassificacao(cl);
else {
  // Sem relatório: mostra o resumo do motor e segue; quem decide se trava é o render, não a conferência.
  const txtC = c.saida + "\n" + c.erro;
  console.log(txtC.split(/\r?\n/).filter((l) => /error\(s\)|errors,|⚠|✖|✗|Check (passed|failed)/.test(l.trim())).slice(0, 30).join("\n"));
  imprimirClassificacao(cl);
}
if (cl.travam.length && !a["mesmo-assim"])
  sair("\nO check achou erro que quebra o vídeo (lista acima). Corrija e rode de novo; para tentar o render mesmo assim, --mesmo-assim.", 2);
if (cl.travam.length) console.log("Seguindo com --mesmo-assim.");

mkdirSync(join(pasta, "renders"), { recursive: true });
const bruto = join("renders", `${nome}-bruto.mp4`);
if (a.reaproveitar) {
  if (!existsSync(join(pasta, bruto))) sair(`Não achei ${join(pasta, bruto)} para reaproveitar. Rode sem --reaproveitar.`);
  console.log(`\n2/5 Reaproveitando ${bruto} (sem renderizar de novo).`);
} else {
  console.log(`\n2/5 Renderizando (${a.rascunho ? "rascunho" : "qualidade final"}) ...`);
  if (existsSync(join(pasta, bruto))) rmSync(join(pasta, bruto));
  const r = motor(["render", "--quality", a.rascunho ? "draft" : "delivery", "--fps", String(p.fps || 30), "--output", bruto], { cwd: pasta, eco: true });
  if (r.codigo !== 0 || !existsSync(join(pasta, bruto))) sair("O render falhou (detalhes acima). Rode node <skill>/scripts/hf.mjs doctor para ver o ambiente.", 3);
}

console.log("\n3/5 Acertando o volume (-14 LUFS, pico até -1,5 dBTP) ...");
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

const extra = { laco: !!a.laco };
if (a.rascunho || a["sem-leve"]) console.log(`\n4/5 Cópia leve e capa: ${a.rascunho ? "só na qualidade final" : "puladas (--sem-leve)"}.`);
else {
  console.log("\n4/5 Cópia leve (WhatsApp e celular) e capa ...");
  const base = final.replace(/\.mp4$/, "");
  extra.leve = copiaLeve(ff, ffprobe(), final, `${base}-leve.mp4`, { tune: a.gente ? "film" : "animation" });
  extra.capa = capa(ff, final, `${base}-capa.jpg`);
  if (extra.leve.erro) console.log("A cópia leve não saiu: " + extra.leve.erro);
  if (extra.capa.erro) console.log("A capa não saiu: " + extra.capa.erro);
}

console.log("\n5/5 Conferindo o vídeo ...");
const m = medir(final, pasta, extra);
console.log(`Vídeo: ${final}`);
imprimir(m);
