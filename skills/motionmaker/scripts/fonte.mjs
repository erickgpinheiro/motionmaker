#!/usr/bin/env node
// Baixa uma fonte do Google Fonts para dentro do projeto e escreve o @font-face no index.html
// (entre /* fontes:inicio */ e /* fontes:fim */). Assim o vídeo sai igual em qualquer computador.
//
//   node fonte.mjs <pasta do projeto> "Nome da Fonte" [pesos]     ex.: node fonte.mjs . "Archivo Black" 400
//                                                                    node fonte.mjs . "Montserrat" 400,600,800
//   node fonte.mjs parecida "Helvetica"                             sugere uma fonte livre parecida
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { args, sair, slug } from "./lib/comum.mjs";

// Fontes comerciais comuns em marcas e uma parente livre no Google Fonts.
const PARENTES = {
  "helvetica": ["Inter Tight", "Schibsted Grotesk"], "helvetica neue": ["Inter Tight", "Schibsted Grotesk"], "arial": ["Inter Tight", "Arimo"],
  "sf pro": ["Inter", "Inter Tight"], "san francisco": ["Inter"], "segoe ui": ["Open Sans", "Noto Sans"],
  "futura": ["Jost", "Kumbh Sans"], "gotham": ["Montserrat", "Figtree"], "avenir": ["Figtree", "Nunito Sans"], "avenir next": ["Figtree", "Mulish"],
  "proxima nova": ["Figtree", "Plus Jakarta Sans"], "circular": ["DM Sans", "Plus Jakarta Sans"], "gilroy": ["Urbanist", "Outfit"],
  "graphik": ["Inter Tight", "Hanken Grotesk"], "neue haas grotesk": ["Inter Tight"], "akzidenz": ["Schibsted Grotesk"], "din": ["Barlow", "Barlow Semi Condensed"],
  "eurostile": ["Michroma", "Orbitron"], "brandon grotesque": ["Josefin Sans", "Figtree"], "museo sans": ["Mulish"], "sofia pro": ["Urbanist", "Figtree"],
  "garamond": ["EB Garamond", "Cormorant Garamond"], "didot": ["Playfair Display", "Bodoni Moda"], "bodoni": ["Bodoni Moda"], "times": ["Tinos", "Source Serif 4"],
  "georgia": ["Gelasio"], "baskerville": ["Libre Baskerville"], "bebas": ["Bebas Neue"], "impact": ["Anton", "Oswald"], "trajan": ["Cinzel"]
};

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

async function baixar(pasta, familia, pesos) {
  const pj = resolve(pasta), arqHtml = join(pj, "index.html");
  if (!existsSync(arqHtml)) sair("Não achei o index.html em " + pj);
  const lista = String(pesos || "400,700").split(/[,;\s]+/).filter(Boolean).map(Number).sort((a, b) => a - b);
  const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(familia).replace(/%20/g, "+")}:wght@${lista.join(";")}&display=swap`;
  let css;
  let r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) {
    // fonte sem eixo de peso (só 400): tenta sem os pesos
    r = await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(familia).replace(/%20/g, "+")}&display=swap`, { headers: { "User-Agent": UA } });
    if (!r.ok) {
      const sug = PARENTES[familia.toLowerCase()];
      sair(`"${familia}" não está no Google Fonts.${sug ? " Parecidas e livres: " + sug.join(", ") + "." : " Escolha uma parecida em fonts.google.com."}`, 2);
    }
  }
  css = await r.text();
  const blocos = css.split("/*").slice(1).map((b) => ({ subset: b.slice(0, b.indexOf("*/")).trim(), corpo: b.slice(b.indexOf("*/") + 2) }))
    .filter((b) => b.subset === "latin" || b.subset === "latin-ext");
  if (!blocos.length) sair("O Google Fonts não devolveu os arquivos latinos dessa fonte.");
  const dir = join(pj, "assets", "fonts"); mkdirSync(dir, { recursive: true });
  const saidas = [], baixados = {};
  for (const b of blocos) {
    const m = b.corpo.match(/src:\s*url\(([^)]+)\)/), w = (b.corpo.match(/font-weight:\s*([^;]+);/) || [])[1] || "400";
    const st = (b.corpo.match(/font-style:\s*([^;]+);/) || [])[1] || "normal", ur = (b.corpo.match(/unicode-range:\s*([^;]+);/) || [])[1];
    if (!m) continue;
    const nome = `${slug(familia)}-${b.subset}-${String(w).replace(/\s+/g, "_")}.woff2`;
    if (!baixados[m[1]]) {
      const f = await fetch(m[1], { headers: { "User-Agent": UA } });
      if (!f.ok) sair("Falhou ao baixar " + m[1]);
      writeFileSync(join(dir, nome), Buffer.from(await f.arrayBuffer()));
      baixados[m[1]] = nome;
    }
    saidas.push(`@font-face { font-family: "${familia}"; font-style: ${st}; font-weight: ${w}; font-display: block; src: url("assets/fonts/${baixados[m[1]]}") format("woff2");${ur ? " unicode-range: " + ur + ";" : ""} }`);
  }
  let html = readFileSync(arqHtml, "utf8");
  if (!/\/\* fontes:inicio \*\/[\s\S]*\/\* fontes:fim \*\//.test(html)) sair("Faltam as marcas /* fontes:inicio */ e /* fontes:fim */ no <style> do index.html.");
  html = html.replace(/\/\* fontes:inicio \*\/([\s\S]*?)\/\* fontes:fim \*\//, (_, dentro) => {
    const outras = dentro.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("@font-face") && !l.includes(`font-family: "${familia}";`));
    return "/* fontes:inicio */\n" + [...outras, ...saidas].map((l) => "  " + l).join("\n") + "\n  /* fontes:fim */";
  });
  writeFileSync(arqHtml, html);
  console.log(`${familia}: ${Object.keys(baixados).length} arquivo(s) em assets/fonts, ${saidas.length} @font-face no index.html.`);
}

const a = args();
if (a._[0] === "parecida") {
  const k = (a._[1] || "").toLowerCase();
  const sug = PARENTES[k] || Object.entries(PARENTES).find(([n]) => k.includes(n))?.[1];
  console.log(sug ? sug.join(", ") : "Sem sugestão pronta: procure uma parecida em fonts.google.com.");
} else if (a._.length >= 2) {
  await baixar(a._[0], a._[1], a._[2]);
} else sair('Uso: node fonte.mjs <projeto> "Nome da Fonte" [pesos]  |  node fonte.mjs parecida "Helvetica"');
