#!/usr/bin/env node
// Voz provisória de graça, no computador da pessoa: lê o roteiro por batida, gera a fala com o melhor motor de voz
// que existir na máquina e devolve o áudio inteiro e o tempo de cada batida e de cada palavra.
// É voz de máquina: serve para ver o vídeo andando e para quem não quer gravar. A gravação da pessoa fica melhor
// (referencias/narracao.md).
//
//   node narrar.mjs <roteiro.txt|roteiro.json> [--projeto .] [--motor auto|kokoro|piper|say|sapi|espeak]
//                   [--voz <id>] [--velocidade 1] [--pausa 0.35] [--inicio 0]
//   node narrar.mjs --listar          diz que motor de voz existe nesta máquina e por que os outros não
//
// Roteiro .txt: uma batida por linha (linha vazia e linha com # não contam); "[nome] texto" dá nome à batida.
// Roteiro .json: ["texto", ...], [{ nome, texto }, ...] ou { batidas: [...] }.
//
// Escreve no projeto:
//   assets/voz.wav (e assets/voz.mp3 se houver ffmpeg)   a fala inteira, as batidas em sequência com --pausa entre elas
//   assets/voz/batida-01.wav ...                         cada batida solta (para refazer só uma)
//   assets/batidas.json                                  início e fim de cada batida, no tempo do vídeo
//   transcript.json                                      tempo estimado de cada palavra, do texto exato do roteiro;
//                                                        é a entrada do legenda.mjs, como a transcrição de uma gravação
// O tempo de cada palavra é estimado pelo áudio (pausas da fala casadas com a pontuação, o resto pelo tamanho da
// palavra). Para tempo medido, rode depois `hf.mjs transcribe assets/voz.wav` se o transcritor existir.
//
// Ordem dos motores (do melhor para o pior, medido em 15/12/2026 com a mesma frase): kokoro (o `tts` do próprio
// motor, voz pf_dora; precisa de Python com kokoro-onnx), piper (voz pt_BR-faber-medium), say (Mac, Luciana),
// sapi (Windows, Maria), espeak-ng (Linux; robótico). Nenhum existe: sai com o caminho manual (gravar no celular).

import { spawnSync } from "node:child_process";
import { tmpdir, homedir } from "node:os";
import { basename } from "node:path";
import { readdirSync, rmSync } from "node:fs";
import { readFileSync, writeFileSync, existsSync, mkdirSync, join, resolve, args, motor, noPath, ffmpeg, MAC, WIN } from "./lib/comum.mjs";

const a = args();
const MANUAL = `
Caminho manual (funciona sempre): grave a fala no celular, batida por batida, com o roteiro na mão.
  1. Celular a um palmo da boca, num cômodo com tecido (sofá, cortina, guarda-roupa aberto), sem ventilador.
  2. Um segundo de silêncio antes e depois; frase curta; errou, repete só a frase e segue.
  3. Mande o arquivo para o computador e siga "Narração" em referencias/montagem.md (hf.mjs transcribe e legenda.mjs).
O passo a passo inteiro está em referencias/narracao.md.`;

function fim(msg, codigo = 2) { console.error(msg + "\n" + MANUAL); process.exit(codigo); }
function tem(cmd) { return !!noPath(cmd); }
function roda(cmd, lista, o = {}) {
  const r = spawnSync(cmd, lista, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...o });
  return { ok: r.status === 0 && !r.error, saida: (r.stdout || "") + (r.stderr || "") + (r.error ? String(r.error) : "") };
}

// ---------- motores ----------
function pythonKokoro() {
  const cands = [process.env.HYPERFRAMES_PYTHON, WIN ? "python" : "python3", "python"].filter(Boolean);
  for (const p of cands) if (roda(p, ["-c", "import kokoro_onnx, soundfile"]).ok) return p;
  return null;
}
function modeloPiper() {
  if (process.env.MOTIONMAKER_PIPER_MODELO && existsSync(process.env.MOTIONMAKER_PIPER_MODELO)) return process.env.MOTIONMAKER_PIPER_MODELO;
  for (const d of [join(homedir(), ".motionmaker", "piper"), join(homedir(), ".local", "share", "piper"), join(homedir(), "piper")]) {
    try { const f = readdirSync(d).filter((x) => /pt_BR.*\.onnx$/.test(x)).sort((x) => (/faber/.test(x) ? -1 : 1))[0]; if (f) return join(d, f); } catch {}
  }
  return null;
}
function vozesSay() {
  const r = roda("say", ["-v", "?"]);
  return r.ok ? r.saida.split("\n").filter((l) => /\bpt_BR\b/.test(l)).map((l) => l.split(/\s{2,}|\s+pt_BR/)[0].trim()) : [];
}

const MOTORES = {
  kokoro: {
    nome: "kokoro (tts do motor HyperFrames, voz pf_dora)",
    disponivel() {
      const py = pythonKokoro();
      return py ? { ok: true, py } : { ok: false, porque: "falta Python com kokoro-onnx (pip install kokoro-onnx soundfile); o primeiro uso baixa uns 340 MB" };
    },
    gerar(texto, saida, d) {
      const tmp = join(tmpdir(), `mm-narrar-${process.pid}.txt`); writeFileSync(tmp, texto);
      const r = motor(["tts", "--text-file", tmp, "--voice", a.voz || "pf_dora", "--lang", "pt-br", "--speed", String(VEL), "-o", saida],
        { eco: false, extra: { HYPERFRAMES_PYTHON: d.py } });
      return { ok: r.codigo === 0 && existsSync(saida), saida: r.erro || r.saida };
    },
  },
  piper: {
    nome: "piper (voz pt_BR)",
    disponivel() {
      const bin = process.env.MOTIONMAKER_PIPER || noPath("piper");
      const mod = a.voz && /\.onnx$/.test(a.voz) ? a.voz : modeloPiper();
      if (!bin) return { ok: false, porque: "falta o programa piper (pip install piper-tts)" };
      if (!mod) return { ok: false, porque: "falta uma voz pt_BR .onnx em ~/.motionmaker/piper/ (ex.: pt_BR-faber-medium.onnx e o .onnx.json, do repositório rhasspy/piper-voices)" };
      return { ok: true, bin, mod };
    },
    gerar(texto, saida, d) {
      const l = ["-m", d.mod, "-f", saida]; if (VEL !== 1) l.push("--length_scale", String(+(1 / VEL).toFixed(3)));
      const r = roda(d.bin, l, { input: texto });
      return { ok: r.ok && existsSync(saida), saida: r.saida };
    },
  },
  say: {
    nome: "say do macOS",
    disponivel() {
      if (!MAC) return { ok: false, porque: "só no Mac" };
      const vs = vozesSay();
      if (!vs.length) return { ok: false, porque: "nenhuma voz pt_BR instalada (Ajustes > Acessibilidade > Conteúdo falado > Voz do sistema > Gerenciar vozes > Português (Brasil))" };
      const pref = a.voz || vs.find((v) => /Luciana.*(Premium|Enhanced|Melhorad)/i.test(v)) || vs.find((v) => /^Luciana/.test(v)) || vs[0];
      return { ok: true, voz: pref };
    },
    gerar(texto, saida, d) {
      const l = ["-v", d.voz, "-o", saida, "--file-format=WAVE", "--data-format=LEI16@24000"];
      if (VEL !== 1) l.push("-r", String(Math.round(180 * VEL)));
      const r = roda("say", [...l, texto]);
      return { ok: r.ok && existsSync(saida), saida: r.saida };
    },
  },
  sapi: {
    nome: "voz do Windows (SAPI)",
    disponivel() {
      if (!WIN) return { ok: false, porque: "só no Windows" };
      const r = roda("powershell", ["-NoProfile", "-Command", "Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() | % { $_.VoiceInfo.Culture.Name + '|' + $_.VoiceInfo.Name }"]);
      const v = r.saida.split(/\r?\n/).filter((l) => l.startsWith("pt-BR|")).map((l) => l.slice(6));
      return v.length ? { ok: true, voz: a.voz || v[0] } : { ok: false, porque: "nenhuma voz pt-BR no Windows (Configurações > Hora e idioma > Fala > Adicionar vozes > Português (Brasil))" };
    },
    gerar(texto, saida, d) {
      const tmp = join(tmpdir(), `mm-narrar-${process.pid}.txt`); writeFileSync(tmp, texto, "utf8");
      const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SelectVoice('${d.voz.replace(/'/g, "''")}'); $s.Rate = ${Math.max(-10, Math.min(10, Math.round((VEL - 1) * 10)))}; $s.SetOutputToWaveFile('${saida.replace(/'/g, "''")}'); $s.Speak((Get-Content -Raw -Encoding UTF8 '${tmp.replace(/'/g, "''")}')); $s.Dispose()`;
      const r = roda("powershell", ["-NoProfile", "-Command", ps]);
      return { ok: r.ok && existsSync(saida), saida: r.saida };
    },
  },
  espeak: {
    nome: "espeak-ng (robótico)",
    disponivel() {
      const bin = noPath("espeak-ng") || noPath("espeak");
      return bin ? { ok: true, bin } : { ok: false, porque: "falta o espeak-ng (sudo apt install espeak-ng)" };
    },
    gerar(texto, saida, d) {
      const r = roda(d.bin, ["-v", "pt-br", "-s", String(Math.round(165 * VEL)), "-w", saida, texto]);
      return { ok: r.ok && existsSync(saida), saida: r.saida };
    },
  },
};
const ORDEM = ["kokoro", "piper", "say", "sapi", "espeak"];
const VEL = Number(a.velocidade || 1) || 1;

if (a.listar) {
  console.log("Motores de voz nesta máquina (do melhor para o pior):");
  for (const k of ORDEM) { const d = MOTORES[k].disponivel(); console.log(`  ${d.ok ? "sim" : "não"}  ${k.padEnd(7)} ${d.ok ? MOTORES[k].nome + (d.voz ? `, voz ${d.voz}` : "") : d.porque}`); }
  process.exit(0);
}

// ---------- roteiro ----------
const arq = a._[0];
if (!arq || !existsSync(arq)) fim("Uso: node narrar.mjs <roteiro.txt|roteiro.json> [--projeto .] [--motor auto] [--voz <id>] [--velocidade 1] [--pausa 0.35]\n(ou --listar para ver os motores de voz desta máquina)", 1);
let batidas;
try {
  const bruto = readFileSync(arq, "utf8");
  if (/\.json$/i.test(arq)) {
    const j = JSON.parse(bruto); const lista = Array.isArray(j) ? j : j.batidas || [];
    batidas = lista.map((b, i) => (typeof b === "string" ? { nome: `b${i + 1}`, texto: b } : { nome: b.nome || `b${i + 1}`, texto: b.texto || b.text || "" }));
  } else {
    batidas = bruto.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l, i) => {
      const m = l.match(/^\[([^\]]+)\]\s*(.+)$/); return m ? { nome: m[1], texto: m[2] } : { nome: `b${i + 1}`, texto: l };
    });
  }
} catch (e) { fim(`Não consegui ler o roteiro (${e.message}). Escreva uma batida por linha num .txt.`, 1); }
batidas = batidas.filter((b) => b.texto.trim());
if (!batidas.length) fim("O roteiro está vazio: escreva uma batida por linha.", 1);

// ---------- WAV ----------
function lerWav(f) {
  const b = readFileSync(f);
  if (b.toString("ascii", 0, 4) !== "RIFF") return null;
  let p = 12, fmt = null, dados = null;
  while (p + 8 <= b.length) {
    const id = b.toString("ascii", p, p + 4); let tam = b.readUInt32LE(p + 4);
    if (id === "data" && (tam === 0 || tam === 0xffffffff || p + 8 + tam > b.length)) tam = b.length - p - 8;
    if (id === "fmt ") fmt = { tipo: b.readUInt16LE(p + 8), canais: b.readUInt16LE(p + 10), taxa: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) };
    if (id === "data") dados = b.subarray(p + 8, p + 8 + tam);
    p += 8 + tam + (tam % 2);
  }
  if (!fmt || !dados || fmt.bits !== 16 || (fmt.tipo !== 1 && fmt.tipo !== 0xfffe)) return null;
  const n = Math.floor(dados.length / 2 / fmt.canais), am = new Int16Array(n);
  for (let i = 0; i < n; i++) am[i] = dados.readInt16LE(i * 2 * fmt.canais);
  return { taxa: fmt.taxa, am };
}
function paraPcm16(f) {                                    // formato que o leitor não entende: o ffmpeg converte
  let w = lerWav(f); if (w) return w;
  const ff = ffmpeg(); if (!ff) return null;
  const t = f.replace(/\.wav$/, "-pcm.wav");
  if (!roda(ff, ["-y", "-loglevel", "error", "-i", f, "-ac", "1", "-c:a", "pcm_s16le", t]).ok) return null;
  w = lerWav(t); try { rmSync(t); } catch {} return w;
}
function gravarWav(f, taxa, am) {
  const h = Buffer.alloc(44), dl = am.length * 2;
  h.write("RIFF", 0); h.writeUInt32LE(36 + dl, 4); h.write("WAVE", 8); h.write("fmt ", 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(taxa, 24); h.writeUInt32LE(taxa * 2, 28); h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(dl, 40);
  writeFileSync(f, Buffer.concat([h, Buffer.from(am.buffer, am.byteOffset, dl)]));
}
// energia em janelas de 10 ms: onde há voz
function janelas(w) {
  const J = Math.round(w.taxa / 100), n = Math.floor(w.am.length / J), e = new Float32Array(n);
  let max = 1; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < J; k++) s = Math.max(s, Math.abs(w.am[i * J + k])); e[i] = s; max = Math.max(max, s); }
  return { e, lim: max * 0.06, J };
}
function aparar(w) {                                      // tira o silêncio do começo e do fim (deixa 40 ms)
  const { e, lim, J } = janelas(w); let i = 0, j = e.length - 1;
  while (i < e.length && e[i] < lim) i++; while (j > i && e[j] < lim) j--;
  const ini = Math.max(0, (i - 4) * J), fimA = Math.min(w.am.length, (j + 5) * J);
  return { taxa: w.taxa, am: w.am.slice(ini, fimA) };
}
function pausasInternas(w) {                              // silêncios de 120 ms ou mais dentro da fala, em segundos
  const { e, lim } = janelas(w), r = []; let ini = -1;
  for (let i = 0; i < e.length; i++) {
    if (e[i] < lim) { if (ini < 0) ini = i; }
    else { if (ini > 0 && i - ini >= 12) r.push({ a: ini / 100, b: i / 100, d: (i - ini) / 100 }); ini = -1; }
  }
  return r;
}

// ---------- tempo das palavras ----------
const peso = (p) => Math.max(1, p.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").length) + 1.5;
function palavrasDaBatida(texto, dur, w, base) {
  const toks = texto.split(/\s+/).filter(Boolean);
  // frases curtas separadas por pontuação; cada uma casa com uma pausa medida no áudio, se houver
  const grupos = [[]]; toks.forEach((t, i) => { grupos.at(-1).push(t); if (/[,.;:!?]$/.test(t) && i < toks.length - 1) grupos.push([]); });
  const pausas = pausasInternas(w).sort((x, y) => y.d - x.d).slice(0, grupos.length - 1).sort((x, y) => x.a - y.a);
  let trechos;
  if (grupos.length > 1 && pausas.length === grupos.length - 1) {
    trechos = grupos.map((g, i) => ({ g, a: i ? pausas[i - 1].b : 0, b: i < pausas.length ? pausas[i].a : dur }));
  } else {
    const tot = toks.reduce((s, t) => s + peso(t), 0); let c = 0;
    trechos = grupos.map((g) => { const p = g.reduce((s, t) => s + peso(t), 0); const r = { g, a: (c / tot) * dur, b: ((c + p) / tot) * dur }; c += p; return r; });
  }
  const out = [];
  for (const tr of trechos) {
    const tot = tr.g.reduce((s, t) => s + peso(t), 0); let c = 0;
    for (const t of tr.g) {
      const a0 = tr.a + (c / tot) * (tr.b - tr.a); c += peso(t);
      out.push({ text: t, start: +(base + a0).toFixed(3), end: +(base + tr.a + (c / tot) * (tr.b - tr.a)).toFixed(3) });
    }
  }
  return out;
}

// ---------- gerar ----------
const projeto = resolve(a.projeto || ".");
const PAUSA = Number(a.pausa ?? 0.35), INICIO = Number(a.inicio || 0);
const pastaVoz = join(projeto, "assets", "voz"); mkdirSync(pastaVoz, { recursive: true });
const pedidos = a.motor && a.motor !== "auto" ? [a.motor] : ORDEM;
if (pedidos.some((k) => !MOTORES[k])) fim(`Motor "${a.motor}" não existe. Use: ${ORDEM.join(", ")} ou auto.`, 1);

let feito = null; const motivos = [];
for (const k of pedidos) {
  const m = MOTORES[k], d = m.disponivel();
  if (!d.ok) { motivos.push(`${k}: ${d.porque}`); continue; }
  console.log(`Voz: ${m.nome}${d.voz ? ` (${d.voz})` : ""}. ${batidas.length} batidas...`);
  const audios = []; let erro = null;
  for (let i = 0; i < batidas.length; i++) {
    const f = join(pastaVoz, `batida-${String(i + 1).padStart(2, "0")}.wav`);
    try { rmSync(f, { force: true }); } catch {}
    const r = m.gerar(batidas[i].texto, f, d);
    const w = r.ok ? paraPcm16(f) : null;
    if (!w) { erro = `${k} falhou na batida ${i + 1}: ${(r.saida || "arquivo ilegível").trim().split("\n").slice(-2).join(" ")}`; break; }
    const ap = aparar(w); gravarWav(f, ap.taxa, ap.am); audios.push(ap);
  }
  if (erro) { motivos.push(erro); console.log("  " + erro + " (tento o próximo)"); continue; }
  feito = { k, nome: m.nome, voz: d.voz, audios }; break;
}
if (!feito) fim("Nenhuma voz gratuita funcionou nesta máquina:\n  " + motivos.join("\n  "));

// junta as batidas com a pausa entre elas (todas do mesmo motor, mesma taxa)
const taxa = feito.audios[0].taxa;
if (feito.audios.some((x) => x.taxa !== taxa)) fim("As batidas saíram com taxas de áudio diferentes; rode de novo com --motor " + feito.k + ".");
const silIni = Math.round(INICIO * taxa), silPausa = Math.round(PAUSA * taxa);
const total = silIni + feito.audios.reduce((s, x) => s + x.am.length, 0) + silPausa * (feito.audios.length - 1);
const tudo = new Int16Array(total); let pos = silIni; const tabela = [], palavras = [];
feito.audios.forEach((x, i) => {
  tudo.set(x.am, pos); const ini = pos / taxa, dur = x.am.length / taxa;
  tabela.push({ batida: i + 1, nome: batidas[i].nome, texto: batidas[i].texto, ini: +ini.toFixed(3), fim: +(ini + dur).toFixed(3), arquivo: `assets/voz/batida-${String(i + 1).padStart(2, "0")}.wav` });
  palavras.push(...palavrasDaBatida(batidas[i].texto, dur, x, ini));
  pos += x.am.length + silPausa;
});
const wav = join(projeto, "assets", "voz.wav"); gravarWav(wav, taxa, tudo);
let mp3 = null; const ff = ffmpeg();
if (ff) { const f = join(projeto, "assets", "voz.mp3"); if (roda(ff, ["-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-q:a", "3", f]).ok) mp3 = f; }
const durTotal = +(total / taxa).toFixed(3);
writeFileSync(join(projeto, "assets", "batidas.json"), JSON.stringify({ motor: feito.k, voz: feito.voz || a.voz || null, inicio: INICIO, pausa: PAUSA, duracao: durTotal, batidas: tabela }, null, 1) + "\n");
writeFileSync(join(projeto, "transcript.json"), JSON.stringify(palavras, null, 1) + "\n");

console.log("\nBatida  início   fim     texto");
for (const t of tabela) console.log(`${String(t.batida).padStart(6)}  ${t.ini.toFixed(2).padStart(6)}  ${t.fim.toFixed(2).padStart(6)}  ${t.texto.slice(0, 70)}`);
console.log(`\nFala com ${durTotal} s (vídeo: ${(durTotal + 1.5).toFixed(1)} s com a tela final). Escrito: ${basename(mp3 || wav)}, assets/batidas.json, transcript.json.`);
console.log(`Próximo: node <skill>/scripts/legenda.mjs transcript.json --projeto ${a.projeto || "."} (as palavras viram S.t; veja referencias/narracao.md).`);
console.log("Lembre a pessoa: é voz de máquina, para ver o vídeo andando. Com a gravação dela fica melhor.");
