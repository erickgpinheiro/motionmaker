#!/usr/bin/env node
// Instalador do MotionMaker. Rode de dentro da pasta descompactada: node instalar.mjs
//
// 1. Copia a skill para ~/.claude/skills/motionmaker (onde o Claude Code procura as skills) e para
//    ~/.agents/skills/motionmaker (onde o Codex, da OpenAI, procura).
// 2. Instala o motor de render em ~/.motionmaker (o motor, o navegador que desenha os quadros e, se o computador não
//    tiver, uma cópia do ffmpeg). Não pede senha de administrador.
// 3. Confere tudo e diz o que ficou pronto.
//
// Opções: --destino <pasta das skills>   (só esta pasta; padrão: ~/.claude/skills e ~/.agents/skills)
//         --so-skill                     (só copia a skill, sem instalar o motor)
import { cpSync, rmSync, existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const AQUI = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opc = (n) => { const i = argv.indexOf(n); return i >= 0 ? (argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : true) : null; };

const [ma, mi] = process.versions.node.split(".").map(Number);
if (ma < 22 || (ma === 22 && mi < 19)) {
  console.error(`O MotionMaker precisa do Node 22.19 ou mais novo. Este computador tem o ${process.versions.node}. Veja o passo do Node no COMECE-AQUI.md.`);
  process.exit(2);
}

const origem = join(AQUI, "skills", "motionmaker");
if (!existsSync(join(origem, "SKILL.md"))) { console.error("Não achei skills/motionmaker/SKILL.md ao lado deste arquivo. Rode de dentro da pasta descompactada."); process.exit(1); }
const pastas = typeof opc("--destino") === "string" ? [resolve(opc("--destino"))]
  : [join(homedir(), ".claude", "skills"), join(homedir(), ".agents", "skills")];
const destinos = pastas.map((p) => join(p, "motionmaker"));
const destino = destinos[0];

for (const d of destinos) {
  console.log(`${d === destino ? "1/3 " : "    "}Copiando a skill para ${d} ...`);
  mkdirSync(dirname(d), { recursive: true });
  if (existsSync(d)) rmSync(d, { recursive: true, force: true });
  cpSync(origem, d, { recursive: true });
  for (const f of ["LICENSE", "NOTICE"]) if (existsSync(join(AQUI, f))) cpSync(join(AQUI, f), join(d, f));
}

if (opc("--so-skill")) { console.log("Skill copiada. O motor fica para depois: node " + join(destino, "scripts", "motor.mjs") + " instalar"); process.exit(0); }

console.log("\n2/3 Instalando o motor de render (uns minutos na primeira vez) ...");
const r = spawnSync(process.execPath, [join(destino, "scripts", "motor.mjs"), "instalar"], { stdio: "inherit" });
if (r.status !== 0) { console.error("\nA instalação do motor parou (detalhe acima). Veja a tabela de problemas no COMECE-AQUI.md."); process.exit(r.status || 1); }

console.log("\n3/3 Conferindo ...");
const c = spawnSync(process.execPath, [join(destino, "scripts", "motor.mjs"), "conferir"], { stdio: "inherit" });
if (c.status !== 0) process.exit(c.status || 1);
console.log(`\nTudo pronto. A skill está em ${destinos.join(" e ")}.`);
console.log(`Para o primeiro vídeo, siga ${join(destino, "SKILL.md")} a partir da etapa 1.`);
