#!/usr/bin/env node
// Confere e instala o motor de render do MotionMaker em ~/.motionmaker (fora da pasta da skill, para uma
// atualização da skill não apagar o motor).
//
//   node motor.mjs conferir [--json]   diz o que está pronto e o que falta
//   node motor.mjs instalar            instala o que falta (motor, ffmpeg próprio se o sistema não tiver, navegador)
//
// Não pede senha de administrador e não mexe no resto do computador: tudo fica em ~/.motionmaker.
import { createRequire } from "node:module";
import {
  VERSAO_MOTOR, NODE_MINIMO, CASA, PASTA_MOTOR, ARQ_CONFIG, WIN, MAC,
  versaoNodeOk, noPath, config, gravarJSON, lerJSON, entradaMotor, motor, rodar,
  existsSync, mkdirSync, writeFileSync, join, dirname, args, sair
} from "./lib/comum.mjs";

const a = args();
const acao = a._[0] || "conferir";

function chromeDoMotor() {
  const r = motor(["browser", "path"], { eco: false });
  const p = (r.saida || "").trim().split(/\r?\n/).pop();
  return r.codigo === 0 && p && existsSync(p) ? p : null;
}

// Sem o motor em ~/.motionmaker, os scripts rodam o motor pelo npx (baixado uma vez e guardado no cache do npm).
// Aqui só se confere se ele já está no cache, sem baixar nada.
function motorPeloNpx() {
  if (process.env.MOTIONMAKER_MOTOR) return "comando próprio (MOTIONMAKER_MOTOR)";
  const r = rodar(WIN ? "npx.cmd" : "npx", ["--no-install", `hyperframes@${VERSAO_MOTOR}`, "--version"]);
  return r.codigo === 0 && r.saida.trim().split(/\r?\n/).pop() === VERSAO_MOTOR ? VERSAO_MOTOR : null;
}

function conferir() {
  const nodeOk = versaoNodeOk();
  const e = entradaMotor();
  const npx = e ? null : motorPeloNpx();
  const ff = noPath("ffmpeg") || config().ffmpeg || null;
  const fp = noPath("ffprobe") || config().ffprobe || null;
  const chrome = e || npx ? chromeDoMotor() : null;
  const falta = [];
  if (!nodeOk) falta.push(`Node ${NODE_MINIMO.join(".")} ou mais novo (este é o ${process.versions.node})`);
  if (!e && !npx) falta.push("motor de render");
  else if (e && e.versao !== VERSAO_MOTOR) falta.push(`motor na versão ${VERSAO_MOTOR} (instalado: ${e.versao})`);
  if (!ff || !existsSync(ff)) falta.push("ffmpeg");
  if (!fp || !existsSync(fp)) falta.push("ffprobe");
  if ((e || npx) && !chrome) falta.push("navegador do motor");
  let transcritor = null;   // só a narração precisa; não entra no "falta"
  if (e || npx) {
    const m = motor(["models", "list", "--json"], { eco: false });
    try { transcritor = JSON.parse(m.saida.slice(m.saida.indexOf("{"))).models.find((x) => x.engine === "parakeet")?.installed ? "parakeet" : null; } catch {}
  }
  return {
    pronto: falta.length === 0,
    falta,
    node: process.versions.node,
    sistema: `${process.platform}-${process.arch}`,
    motor: e ? e.versao : npx,
    modo: e ? "instalado" : (npx ? (process.env.MOTIONMAKER_MOTOR ? "comando próprio" : "npx") : null),
    ffmpeg: ff, ffprobe: fp, navegador: chrome, transcritor,
    casa: CASA
  };
}

function npm(argsNpm, cwd) {
  // o npm que vem junto com este Node
  const cli = [join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js"),
               join(dirname(process.execPath), "..", "lib", "node_modules", "npm", "bin", "npm-cli.js")].find(existsSync);
  if (cli) return rodar(process.execPath, [cli, ...argsNpm], { cwd, eco: true });
  return rodar(WIN ? "npm.cmd" : "npm", argsNpm, { cwd, eco: true });
}

function instalar() {
  if (!versaoNodeOk()) sair(`Precisa do Node ${NODE_MINIMO.join(".")} ou mais novo. Este é o ${process.versions.node}. Veja o COMECE-AQUI.md, passo do Node.`, 2);
  mkdirSync(PASTA_MOTOR, { recursive: true });
  const precisaFfmpeg = !noPath("ffmpeg") || !noPath("ffprobe");
  const deps = { hyperframes: VERSAO_MOTOR };
  if (precisaFfmpeg) { deps["ffmpeg-static"] = "5.3.0"; deps["@ffprobe-installer/ffprobe"] = "2.1.2"; }
  writeFileSync(join(PASTA_MOTOR, "package.json"), JSON.stringify({ name: "motionmaker-motor", private: true, description: "Motor de render do MotionMaker", dependencies: deps }, null, 2) + "\n");

  console.log(`Instalando o motor ${VERSAO_MOTOR}${precisaFfmpeg ? " e uma cópia própria do ffmpeg" : ""} em ${PASTA_MOTOR} ...`);
  const r = npm(["install", "--no-audit", "--no-fund", "--loglevel=error"], PASTA_MOTOR);
  if (r.codigo !== 0) sair("A instalação pelo npm falhou. Confira a internet e rode de novo. Detalhe acima.", 3);

  const cfg = lerJSON(ARQ_CONFIG, {}) || {};
  if (precisaFfmpeg) {
    const req = createRequire(join(PASTA_MOTOR, "package.json"));
    try { const p = req("ffmpeg-static"); if (p && existsSync(p)) cfg.ffmpeg = p; } catch {}
    try { const p = req("@ffprobe-installer/ffprobe").path; if (p && existsSync(p)) cfg.ffprobe = p; } catch {}
    if (!cfg.ffmpeg || !cfg.ffprobe) sair("Não consegui a cópia do ffmpeg. Instale o ffmpeg pelo sistema (veja o COMECE-AQUI.md) e rode de novo.", 4);
    if (!WIN) { try { rodar("chmod", ["+x", cfg.ffmpeg, cfg.ffprobe]); } catch {} }
  }
  cfg.versao = VERSAO_MOTOR; cfg.instaladoEm = new Date().toISOString();
  gravarJSON(ARQ_CONFIG, cfg);

  console.log("Baixando o navegador que o motor usa para desenhar os quadros ...");
  const b = motor(["browser", "ensure"]);
  if (b.codigo !== 0) sair("Não consegui baixar o navegador do motor. Confira a internet e rode de novo.", 5);

  console.log("Baixando o transcritor (Parakeet, local, sem chave) que dá o tempo de cada palavra da narração ...");
  const t = motor(["models", "install", "parakeet"]);
  if (t.codigo !== 0) console.log("Aviso: o transcritor não instalou agora (o vídeo sem narração não precisa dele). Quando precisar: node <skill>/scripts/hf.mjs models install parakeet");

  const d = motor(["doctor", "--json"], { eco: false });
  let doc = null; try { doc = JSON.parse(d.saida.slice(d.saida.indexOf("{"))); } catch {}
  const est = conferir();
  // do diagnóstico do motor, só o que importa para render (os opcionais, como voz e Docker, o MotionMaker não usa)
  const avisos = doc ? (doc.checks || []).filter((c) => c.ok === false && !c.optional).map((c) => `${c.name}: ${c.detail || ""}${c.hint ? " (" + c.hint + ")" : ""}`) : ["diagnóstico sem leitura"];
  console.log(JSON.stringify({ ...est, avisos_do_diagnostico: avisos }, null, 2));
  if (!est.pronto) process.exit(6);
  console.log("\nMotor pronto.");
}

if (acao === "instalar") instalar();
else if (acao === "conferir") {
  const r = conferir();
  if (a.json) console.log(JSON.stringify(r, null, 2));
  else {
    if (r.pronto && r.modo === "npx") console.log("Motor pronto, pelo npx (versão " + r.motor + "). Para não depender da internet nem do cache do npm: node motor.mjs instalar");
    else console.log(r.pronto ? "Motor pronto." : "Falta: " + r.falta.join("; "));
    console.log(`Node ${r.node} | motor ${r.motor || "-"} | ffmpeg ${r.ffmpeg || "-"} | navegador ${r.navegador ? "ok" : "-"} | transcritor ${r.transcritor || "- (só para narração: node hf.mjs models install parakeet)"}`);
  }
  process.exit(r.pronto ? 0 : 1);
} else sair("Uso: node motor.mjs conferir [--json] | instalar");
