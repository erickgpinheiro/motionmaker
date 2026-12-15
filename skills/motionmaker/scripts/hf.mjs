#!/usr/bin/env node
// Passa o comando para o motor. Dois cuidados a mais:
// - `check`: imprime o resumo do MotionMaker (o que trava e o que é só aviso).
// - `transcribe`: o transcript.json sai na pasta do projeto (não em assets/), e o comando só diz "ok" se o arquivo
//   saiu. Sem transcritor, instala o Parakeet (local, uma vez) e tenta de novo; se ainda falhar, diz o motivo e o
//   caminho manual. `--sem-instalar` pula a instalação.
import { resolve, dirname, basename, extname } from "node:path";
import { statSync } from "node:fs";
import { motor, existsSync, readFileSync, join } from "./lib/comum.mjs";
import { ultimoRelatorio, classificar, imprimirClassificacao } from "./lib/checagem.mjs";

const args = process.argv.slice(2);
const inicio = Date.now();

if (args[0] === "transcribe") process.exit(transcrever(args.slice(1)));

const r = motor(args, { cwd: process.cwd(), eco: true });
if (args[0] === "check" && !args.includes("--json")) {
  const pasta = args[1] && !args[1].startsWith("-") ? resolve(args[1]) : process.cwd();
  const cl = classificar(ultimoRelatorio(pasta, inicio), pasta);
  if (cl.lido) {
    console.log("\nResumo do MotionMaker:");
    imprimirClassificacao(cl);
    process.exit(cl.travam.length ? 1 : 0);
  }
}
process.exit(r.codigo);

function valorDe(lista, ...nomes) {
  for (let i = 0; i < lista.length; i++) {
    for (const n of nomes) {
      if (lista[i] === n && i + 1 < lista.length) return lista[i + 1];
      if (lista[i].startsWith(n + "=")) return lista[i].slice(n.length + 1);
    }
  }
  return null;
}
function semOpcao(lista, ...nomes) {
  const out = [];
  for (let i = 0; i < lista.length; i++) {
    if (nomes.includes(lista[i])) { i++; continue; }
    if (nomes.some((n) => lista[i].startsWith(n + "="))) continue;
    out.push(lista[i]);
  }
  return out;
}
function parakeetInstalado() {
  const m = motor(["models", "list", "--json"], { eco: false });
  try { return !!JSON.parse(m.saida.slice(m.saida.indexOf("{"))).models.find((x) => x.engine === "parakeet")?.installed; }
  catch { return null; }
}
function palavrasNoArquivo(arq) {
  try {
    const j = JSON.parse(readFileSync(arq, "utf8"));
    const ws = Array.isArray(j) ? j : j.words || (j.segments || []).flatMap((s) => s.words || []);
    return ws.filter((w) => w && (w.type == null || w.type === "word")).length;
  } catch { return 0; }
}

function transcrever(resto) {
  const entrada = resto.find((x, i) => !x.startsWith("-") && !(i > 0 && /^-/.test(resto[i - 1]) && !resto[i - 1].includes("=") && resto[i - 1] !== "--json"));
  const ehImport = entrada && [".json", ".srt", ".vtt"].includes(extname(entrada).toLowerCase());
  if (!entrada || !existsSync(entrada)) {
    console.error(`Não achei o arquivo de áudio${entrada ? ": " + entrada : ""}. Uso: node hf.mjs transcribe assets/voz.mp3 --language pt`);
    return 2;
  }
  const semInstalar = resto.includes("--sem-instalar");
  let lista = resto.filter((x) => x !== "--sem-instalar");
  let pasta = valorDe(lista, "--dir", "-d");
  if (!pasta) {
    const daEntrada = dirname(resolve(entrada));
    pasta = basename(daEntrada) === "assets" ? dirname(daEntrada) : process.cwd();
    lista = [...lista, "--dir", pasta];
  }
  pasta = resolve(pasta);
  const saida = join(pasta, "transcript.json");
  const saiu = () => existsSync(saida) && statSync(saida).mtimeMs >= inicio - 1000 && palavrasNoArquivo(saida) > 0;

  motor(["transcribe", ...lista], { eco: true });
  if (saiu() || ehImport) return relatar(saida, saiu());

  if (!semInstalar && parakeetInstalado() === false) {
    console.log("\nO transcritor não rodou (o motivo está acima). Instalando o Parakeet, o transcritor local que a skill usa");
    console.log("(baixa o modelo uma vez só, algumas centenas de MB; depois funciona sem internet) ...");
    const inst = motor(["models", "install", "parakeet"], { eco: true });
    if (inst.codigo === 0) {
      console.log("Parakeet instalado. Transcrevendo de novo ...");
      motor(["transcribe", ...semOpcao(lista, "--engine", "-e", "--model", "-m"), "--engine", "parakeet"], { eco: true });
      if (saiu()) return relatar(saida, true);
    }
  }
  const skill = "node <skill>/scripts/hf.mjs";
  console.error(`
A transcrição NÃO saiu: não existe ${saida} novo. O motivo está nas linhas acima.
O que fazer, em ordem:
  1. Instalar o Parakeet (local, sem chave) e repetir:
       ${skill} models install parakeet
       ${skill} transcribe ${entrada} --language pt --engine parakeet
  2. Ou usar o whisper, que precisa do cmake para se montar na primeira vez:
       Mac: brew install cmake   |   Linux: sudo apt install cmake build-essential   |   Windows: instale o CMake e o
       "Build Tools for Visual Studio" (C++), abra um terminal novo
       ${skill} transcribe ${entrada} --language pt --engine whisper --model small
  3. Sem nenhum dos dois: transcreva em outro programa que dê tempo por palavra (arquivo .srt, .vtt ou .json) e importe:
       ${skill} transcribe legenda.srt --dir .
     Com tempo só por frase (.srt comum), as legendas saem por frase e S.t("palavra") vale a primeira de cada uma.`);
  return 1;
}

function relatar(saida, ok) {
  if (!ok) { console.error(`Não achei ${saida} depois da importação. Confira o arquivo de entrada.`); return 1; }
  console.log(`\nTranscrição pronta: ${saida} (${palavrasNoArquivo(saida)} palavras). Próximo: node <skill>/scripts/legenda.mjs transcript.json --escrever-t`);
  return 0;
}
