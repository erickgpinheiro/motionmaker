#!/usr/bin/env node
// Cria um projeto de vídeo a partir do modelo do MotionMaker.
//
//   node novo.mjs "Título do vídeo" [--formato vertical|quadrado|horizontal] [--duracao 15] [--pasta <onde>]
//
// Sem --pasta, o projeto nasce em ~/MotionMaker/<titulo>-<data>/ (MOTIONMAKER_VIDEOS muda a pasta-mãe).
// Imprime o caminho da pasta criada. Também serve para atualizar a biblioteca de um projeto antigo:
//   node novo.mjs --atualizar <pasta do projeto>
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { PASTA_SKILL, args, sair, slug, pastaVideos } from "./lib/comum.mjs";

const FORMATOS = { vertical: [1080, 1920], quadrado: [1080, 1080], horizontal: [1920, 1080] };
const a = args();

function copiarBiblioteca(pasta) {
  const dest = join(pasta, "assets", "estudio"); mkdirSync(dest, { recursive: true });
  for (const f of ["acabamento.js", "efeitos.js", "estudio.js"]) cpSync(join(PASTA_SKILL, "biblioteca", f), join(dest, f));
}

if (a.atualizar) {
  const p = resolve(typeof a.atualizar === "string" ? a.atualizar : a._[0] || ".");
  if (!existsSync(join(p, "index.html"))) sair("Não achei o index.html em " + p);
  copiarBiblioteca(p); console.log("Biblioteca atualizada em " + join(p, "assets", "estudio")); process.exit(0);
}

const titulo = a._[0];
if (!titulo) sair('Uso: node novo.mjs "Título do vídeo" [--formato vertical|quadrado|horizontal] [--duracao 15] [--pasta <onde>]');
const formato = a.formato || "vertical";
if (!FORMATOS[formato]) sair("Formato desconhecido: " + formato + " (vertical, quadrado ou horizontal)");
const [W, H] = FORMATOS[formato];
const d = new Date(), data = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
let pasta = a.pasta ? resolve(a.pasta) : join(pastaVideos(), `${slug(titulo)}-${data}`);
if (existsSync(pasta) && readdirSync(pasta).length) { let i = 2; while (existsSync(`${pasta}-${i}`)) i++; pasta = `${pasta}-${i}`; }
mkdirSync(pasta, { recursive: true });

let html = readFileSync(join(PASTA_SKILL, "modelo", "index.html"), "utf8");
html = html.replace('<meta name="viewport" content="width=1080, height=1920" />', `<meta name="viewport" content="width=${W}, height=${H}" />`)
  .replace('data-width="1080" data-height="1920"', `data-width="${W}" data-height="${H}"`)
  .replace("<title>motionmaker</title>", `<title>${titulo.replace(/</g, "")}</title>`);
if (a.duracao) html = html.replace(/data-duration="[\d.]+" data-fps/, `data-duration="${Number(a.duracao)}" data-fps`);
writeFileSync(join(pasta, "index.html"), html);
copiarBiblioteca(pasta);
mkdirSync(join(pasta, "assets", "marca"), { recursive: true });
writeFileSync(join(pasta, ".gitignore"), "renders/\nsnapshots/\naprovacao/\n*.mp4\n");
console.log(pasta);
