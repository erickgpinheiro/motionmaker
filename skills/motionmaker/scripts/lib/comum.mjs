// Peças comuns aos scripts do MotionMaker. Só Node (22.19 ou mais novo), sem dependência.
import { spawnSync, spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync, chmodSync } from "node:fs";
import { homedir, platform } from "node:os";
import { join, dirname, resolve, delimiter } from "node:path";
import { fileURLToPath } from "node:url";

export const VERSAO_MOTOR = "0.10.36";          // versão do motor testada com esta skill
export const NODE_MINIMO = [22, 19, 0];

export const PASTA_SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const CASA = process.env.MOTIONMAKER_CASA || join(homedir(), ".motionmaker");
export const PASTA_MOTOR = join(CASA, "motor");
export const ARQ_CONFIG = join(CASA, "config.json");
export const WIN = platform() === "win32";
export const MAC = platform() === "darwin";

export function lerJSON(arq, padrao = null) {
  try { return JSON.parse(readFileSync(arq, "utf8")); } catch { return padrao; }
}
export function gravarJSON(arq, obj) {
  mkdirSync(dirname(arq), { recursive: true });
  writeFileSync(arq, JSON.stringify(obj, null, 2) + "\n");
}
export function config() { return lerJSON(ARQ_CONFIG, {}) || {}; }

export function versaoNodeOk(v = process.versions.node) {
  const p = v.split(".").map(Number);
  for (let i = 0; i < 3; i++) { if (p[i] > NODE_MINIMO[i]) return true; if (p[i] < NODE_MINIMO[i]) return false; }
  return true;
}

// Procura um programa no PATH (sem depender de which/where).
export function noPath(nome) {
  const exts = WIN ? (process.env.PATHEXT || ".EXE;.CMD;.BAT").split(";").map((e) => e.toLowerCase()) : [""];
  for (const d of (process.env.PATH || "").split(delimiter)) {
    if (!d) continue;
    for (const e of exts) {
      const c = join(d, nome + e);
      try { if (existsSync(c) && statSync(c).isFile()) return c; } catch {}
    }
  }
  return null;
}

// ffmpeg e ffprobe: o do sistema primeiro; senão a cópia que a instalação pôs em ~/.motionmaker.
export function ffmpeg() { return process.env.HYPERFRAMES_FFMPEG_PATH || noPath("ffmpeg") || config().ffmpeg || null; }
export function ffprobe() { return process.env.HYPERFRAMES_FFPROBE_PATH || noPath("ffprobe") || config().ffprobe || null; }

// Variáveis que o motor recebe sempre: sem instalar outras skills, sem telemetria, sem aviso de versão.
// O motor só aceita cache (onde fica o navegador) em pasta que ninguém mais pode alterar. O ~/.cache de muitos
// Linux é gravável pelo grupo e seria recusado; por isso o cache do MotionMaker mora em ~/.motionmaker/cache, privado.
export function cachePrivado() {
  const c = join(CASA, "cache");
  try { mkdirSync(c, { recursive: true, mode: 0o700 }); if (!WIN) { chmodSync(CASA, 0o700); chmodSync(c, 0o700); } } catch {}
  return c;
}
export function ambienteMotor(extra = {}) {
  const env = { ...process.env, HYPERFRAMES_SKIP_SKILLS: "1", HYPERFRAMES_NO_TELEMETRY: "1", HYPERFRAMES_NO_UPDATE_CHECK: "1", ...extra };
  if (!env.HYPERFRAMES_CACHE_DIR) env.HYPERFRAMES_CACHE_DIR = cachePrivado();
  const c = config();
  if (!noPath("ffmpeg") && c.ffmpeg && !env.HYPERFRAMES_FFMPEG_PATH) env.HYPERFRAMES_FFMPEG_PATH = c.ffmpeg;
  if (!noPath("ffprobe") && c.ffprobe && !env.HYPERFRAMES_FFPROBE_PATH) env.HYPERFRAMES_FFPROBE_PATH = c.ffprobe;
  return env;
}

// Caminho do arquivo de entrada do motor instalado em ~/.motionmaker/motor.
export function entradaMotor() {
  const pj = join(PASTA_MOTOR, "node_modules", "hyperframes", "package.json");
  const p = lerJSON(pj);
  if (!p) return null;
  const bin = typeof p.bin === "string" ? p.bin : (p.bin && (p.bin.hyperframes || Object.values(p.bin)[0]));
  if (!bin) return null;
  const arq = join(dirname(pj), bin);
  return existsSync(arq) ? { arquivo: arq, versao: p.version } : null;
}

// Roda o motor e devolve { codigo, saida, erro }. eco: mostra a saída enquanto roda.
export function motor(args, { cwd = process.cwd(), eco = true, extra = {} } = {}) {
  const env = ambienteMotor(extra);
  let cmd, lista;
  if (process.env.MOTIONMAKER_MOTOR) {             // avançado: outro comando no lugar do motor local
    cmd = process.env.MOTIONMAKER_MOTOR; lista = args;
  } else {
    const e = entradaMotor();
    if (e) { cmd = process.execPath; lista = [e.arquivo, ...args]; }
    else { cmd = WIN ? "npx.cmd" : "npx"; lista = ["--yes", `hyperframes@${VERSAO_MOTOR}`, ...args]; }
  }
  const r = spawnSync(cmd, lista, { cwd, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: eco ? ["ignore", "inherit", "inherit"] : "pipe", shell: WIN && cmd.endsWith(".cmd") });
  return { codigo: r.status ?? 1, saida: r.stdout || "", erro: (r.stderr || "") + (r.error ? String(r.error) : "") };
}

export function rodar(cmd, args, { cwd, eco = false, entrada, binario = false } = {}) {
  const r = spawnSync(cmd, args, { cwd, encoding: binario ? "buffer" : "utf8", maxBuffer: 1024 * 1024 * 1024, input: entrada, stdio: eco ? ["ignore", "inherit", "inherit"] : "pipe" });
  if (binario) return { codigo: r.status ?? 1, bruto: r.stdout || Buffer.alloc(0), saida: "", erro: String(r.stderr || "") + (r.error ? String(r.error) : "") };
  return { codigo: r.status ?? 1, saida: r.stdout || "", erro: (r.stderr || "") + (r.error ? String(r.error) : "") };
}

// Lê um objeto literal do index.html: const T = {...}; ou const CENAS = [...];
// É o arquivo do próprio projeto, então avaliar o literal é seguro.
export function lerLiteral(html, nome) {
  const m = html.match(new RegExp("(?:const|let|var)\\s+" + nome + "\\s*=\\s*([\\[{][\\s\\S]*?[\\]}])\\s*;\\s*(?:\\/\\/[^\\n]*)?\\n"));
  if (!m) return null;
  try { return Function('"use strict"; return (' + m[1] + ");")(); } catch (e) { throw new Error(`Não consegui ler "${nome}" no index.html: ${e.message}`); }
}

export function lerProjeto(pasta) {
  const arq = join(pasta, "index.html");
  if (!existsSync(arq)) throw new Error(`Não achei ${arq}. A pasta do projeto é a que tem o index.html.`);
  const html = readFileSync(arq, "utf8");
  const raiz = html.match(/<div[^>]*data-composition-id="([^"]+)"[^>]*>/);
  const at = (n) => { const m = raiz && raiz[0].match(new RegExp(n + '="([^"]+)"')); return m ? m[1] : null; };
  return {
    pasta, arq, html,
    largura: Number(at("data-width")) || 1080,
    altura: Number(at("data-height")) || 1920,
    duracao: Number(at("data-duration")) || null,
    fps: Number(at("data-fps")) || 30,
    T: lerLiteral(html, "T") || {},
    CENAS: lerLiteral(html, "CENAS") || []
  };
}

export function tempo(T, v) {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const m = v.match(/^([A-Za-z_$][\w$]*)\s*([+-]\s*[\d.]+)?$/);
    if (m && T[m[1]] != null) return T[m[1]] + (m[2] ? Number(m[2].replace(/\s/g, "")) : 0);
    const n = Number(v); if (!Number.isNaN(n)) return n;
  }
  throw new Error(`Tempo desconhecido: ${JSON.stringify(v)} (use um número ou um nome da tabela T).`);
}

export function slug(t) {
  return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "video";
}

export function pastaVideos() {
  return process.env.MOTIONMAKER_VIDEOS || join(homedir(), "MotionMaker");
}

export function sair(msg, codigo = 1) { console.error(msg); process.exit(codigo); }

export function args(argv = process.argv.slice(2)) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      if (v !== undefined) o[k] = v;
      else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) o[k] = argv[++i];
      else o[k] = true;
    } else o._.push(a);
  }
  return o;
}

export { spawn, existsSync, readFileSync, writeFileSync, mkdirSync, join, dirname, resolve };
