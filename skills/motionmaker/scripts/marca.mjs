#!/usr/bin/env node
// Tira a marca da pessoa e aplica no projeto: cores, fontes e logo.
//
//   node marca.mjs site <endereço> <projeto>         lê o site (cores do CSS, fontes, logo) e propõe a paleta
//   node marca.mjs logo <arquivo> <projeto>          tira as cores da logo (png, jpg, webp ou svg) e copia a logo
//   node marca.mjs cores "#0B3D2E,#F2C14E" <projeto> usa as cores que a pessoa passou
//   node marca.mjs aplicar <projeto>                 reescreve o bloco /* marca:inicio */ do index.html a partir do marca.json
//
// Saída: <projeto>/marca.json (a proposta, que você pode ajustar à mão) e o bloco de variáveis no index.html.
// Papéis: fundo, tinta (texto sobre o fundo), destaque (uma cor só, a da marca), apoio (segunda cor), suave (texto menor).
import { writeFileSync, mkdirSync, existsSync, readFileSync, copyFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve, extname, basename } from "node:path";
import { args, sair, ffmpeg, lerJSON, gravarJSON } from "./lib/comum.mjs";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

// ------------------------------------------------------------------ cor
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
function hexRgb(h) {
  h = h.replace("#", "").trim();
  if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split("").map((c) => c + c).join("");
  if (h.length === 8) h = h.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
const rgbHex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("").toUpperCase();
function rgbHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return [h, s, l];
}
function hslRgb([h, s, l]) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}
function lum(c) { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function parseCor(s) {
  s = s.trim().toLowerCase();
  if (s.startsWith("#")) return hexRgb(s);
  let m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)$/);
  if (m) { if (m[4] && parseFloat(m[4]) < (m[4].endsWith("%") ? 50 : 0.5)) return null; return [m[1], m[2], m[3]].map(Number); }
  m = s.match(/^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/);
  if (m) return hslRgb([Number(m[1]), Number(m[2]) / 100, Number(m[3]) / 100]);
  return null;
}
const saturada = (c) => { const [, s, l] = rgbHsl(c); return s >= 0.3 && l >= 0.18 && l <= 0.82; };
const distancia = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Agrupa cores parecidas e soma o peso.
function agrupar(lista) {
  const g = [];
  for (const { cor, peso } of lista) {
    const x = g.find((k) => distancia(k.cor, cor) < 28);
    if (x) x.peso += peso; else g.push({ cor, peso });
  }
  return g.sort((a, b) => b.peso - a.peso);
}

// Monta os papéis a partir das cores encontradas.
// Escuro neutro (preto, grafite, marrom quase preto) numa logo é contorno ou letra, não a cor da marca.
const contorno = (c) => { const [, s, l] = rgbHsl(c); return l < 0.24 && (s < 0.3 || l < 0.12); };
// Peso de uma cor candidata a principal: a área que ela ocupa vezes o quanto ela é viva.
const nota = (c) => c.peso * (0.4 + rgbHsl(c.cor)[1]);

function papeis(cores, dica = {}) {
  const alertas = [];
  const doDesenho = !!dica.doDesenho;               // as cores vieram de uma imagem (logo), não de uma lista
  const sat = cores.filter((c) => saturada(c.cor)).sort((a, b) => nota(b) - nota(a));
  // Na logo, um escuro só vira fundo se ocupa área de verdade (um selo, uma placa), não um detalhe do desenho.
  const maior = cores.reduce((m, c) => Math.max(m, c.peso), 0);
  const escuras = cores.filter((c) => lum(c.cor) < 0.06 && !(doDesenho && (contorno(c.cor) || c.peso < maior / 2)));
  const claras = cores.filter((c) => lum(c.cor) > 0.75);
  // Duas cores vivas com área parecida: o script não sabe qual a pessoa reconhece como a da marca.
  const duvida = !dica.destaque && sat.length >= 2 && nota(sat[1]) >= nota(sat[0]) / 2 && distancia(sat[0].cor, sat[1].cor) > 90;
  let destaque = dica.destaque || (sat[0] && sat[0].cor) || null;
  let tomFundo = null;
  if (duvida) {
    // Proposta de partida: a mais escura das duas dá o tom do fundo, a mais clara fica de destaque (é a que salta).
    const [x, y] = lum(sat[0].cor) <= lum(sat[1].cor) ? [sat[0], sat[1]] : [sat[1], sat[0]];
    tomFundo = x.cor; destaque = y.cor;
  }
  let apoio = (sat.find((c) => destaque && distancia(c.cor, destaque) > 90) || {}).cor || null;
  if (!destaque) { destaque = [255, 92, 56]; alertas.push("Não achei uma cor forte na marca: usei um laranja de partida. Pergunte a cor principal."); }
  const [h, s] = rgbHsl(destaque);
  // fundo: o escuro da marca, se ela tiver (contorno de logo não conta); senão um escuro puxado do tom da cor
  // mais escura da marca (na dúvida) ou do destaque
  const [th, ts] = rgbHsl(tomFundo || destaque);
  let fundo = dica.fundo || (escuras[0] && escuras[0].cor) || hslRgb([th, clamp(ts * 0.45, 0.12, 0.4), 0.075]);
  let tinta = dica.tinta || (claras.find((c) => contraste(c.cor, fundo) >= 7) || {}).cor || hslRgb([h, 0.18, 0.96]);
  if (contraste(tinta, fundo) < 7) tinta = lum(fundo) > 0.4 ? hslRgb([h, 0.3, 0.08]) : hslRgb([h, 0.15, 0.97]);
  if (contraste(destaque, fundo) < 3) {
    // destaque escuro demais para o fundo escuro: a marca vira o fundo e o texto fica claro
    if (lum(destaque) < 0.2) { alertas.push("A cor da marca é escura: ela virou o fundo, e o destaque passou a ser a segunda cor ou um tom claro dela."); fundo = destaque; destaque = apoio && contraste(apoio, fundo) >= 3 ? apoio : hslRgb([h, clamp(s, 0.5, 0.9), 0.62]); }
    else alertas.push("Destaque e fundo com pouco contraste: confira na prancha.");
  }
  if (!apoio) apoio = hslRgb([h, clamp(s * 0.6, 0.15, 0.6), lum(fundo) > 0.4 ? 0.85 : 0.2]);
  const suave = (() => { const [fh, fs] = rgbHsl(fundo); return lum(fundo) > 0.4 ? hslRgb([fh, clamp(fs, 0, 0.2), 0.38]) : hslRgb([fh, clamp(fs, 0, 0.2), 0.68]); })();
  const [dh, ds] = rgbHsl(destaque);
  // Só é "dourado sobre preto" se o fundo for neutro (preto, grafite); amarelo sobre azul-noite é marca, não clichê.
  if (dh >= 36 && dh <= 56 && ds > 0.4 && lum(fundo) < 0.03 && rgbHsl(fundo)[1] < 0.25) alertas.push("Dourado sobre preto tem cara de vídeo feito por I.A.: prefira um fundo com o tom da marca ou um fundo claro.");
  if (duvida) alertas.push(`Duas cores fortes com área parecida (${sat.slice(0, 3).map((c) => rgbHex(c.cor)).join(", ")}): a principal é decisão sua, não do script (referencias/marca.md, "Qual é a principal"). Proposta de partida: ${rgbHex(destaque)} de destaque e o fundo no tom de ${rgbHex(tomFundo)}.`);
  const candidatas = sat.slice(0, 4).map((c) => ({ cor: rgbHex(c.cor), area: +c.peso.toFixed(2), viva: +rgbHsl(c.cor)[1].toFixed(2) }));
  const deContorno = doDesenho ? cores.filter((c) => contorno(c.cor)).slice(0, 3).map((c) => rgbHex(c.cor)) : [];
  return { candidatas_principal: candidatas, principal_em_duvida: duvida, ...(deContorno.length ? { contorno_ignorado: deContorno } : {}), fundo: rgbHex(fundo), tinta: rgbHex(tinta), destaque: rgbHex(destaque), apoio: rgbHex(apoio), suave: rgbHex(suave), alertas,
    contraste: { tinta_fundo: +contraste(tinta, fundo).toFixed(1), destaque_fundo: +contraste(destaque, fundo).toFixed(1) } };
}

// ------------------------------------------------------------------ site
async function pegar(url, tipo = "text") {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8" }, redirect: "follow", signal: ctl.signal });
    if (!r.ok) return null;
    return tipo === "buf" ? { buf: Buffer.from(await r.arrayBuffer()), tipo: r.headers.get("content-type") || "", url: r.url } : { texto: await r.text(), url: r.url };
  } catch { return null; } finally { clearTimeout(t); }
}
function coresDoCss(css, pesoBase = 1) {
  const out = [];
  const reVar = /--([\w-]+)\s*:\s*([^;}{]+)[;}]/g; let m;
  while ((m = reVar.exec(css))) {
    const c = parseCor(m[2]); if (!c) continue;
    const forte = /(primary|brand|accent|main|marca|principal|destaque|cta|button|botao|highlight|theme)/i.test(m[1]);
    out.push({ cor: c, peso: pesoBase * (forte ? 8 : 1.5) });
  }
  const reDecl = /(background(?:-color)?|color|fill|stroke|border(?:-color)?)\s*:\s*([^;}{]+)[;}]/gi;
  while ((m = reDecl.exec(css))) {
    for (const tok of m[2].match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/gi) || []) {
      const c = parseCor(tok); if (c) out.push({ cor: c, peso: pesoBase * (/background/i.test(m[1]) ? 1.6 : 1) });
    }
  }
  return out;
}
function fontesDoCss(css) {
  const f = {};
  for (const m of css.matchAll(/font-family\s*:\s*([^;}{]+)/gi)) {
    const nome = m[1].split(",")[0].replace(/["']/g, "").trim();
    if (nome && !/^(inherit|initial|var\(|sans-serif|serif|monospace|system-ui|-apple-system|ui-|blinkmacsystemfont|icons?|font ?awesome|material)/i.test(nome)) f[nome] = (f[nome] || 0) + 1;
  }
  return Object.entries(f).sort((a, b) => b[1] - a[1]).map(([n]) => n);
}
function abs(base, u) { try { return new URL(u.replace(/&amp;/g, "&"), base).href; } catch { return null; } }

async function site(url, pasta) {
  if (!/^https?:\/\//.test(url)) url = "https://" + url;
  const pg = await pegar(url);
  if (!pg) sair(`Não consegui abrir ${url}. Peça a logo ou as cores.`, 2);
  const html = pg.texto, base = pg.url;
  let cores = [], css = "";
  const theme = html.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)/i);
  if (theme) { const c = parseCor(theme[1]); if (c) cores.push({ cor: c, peso: 12 }); }
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) css += m[1] + "\n";
  for (const m of html.matchAll(/style=["']([^"']+)["']/gi)) css += "x{" + m[1] + "}\n";
  const folhas = [...html.matchAll(/<link[^>]+rel=["'][^"']*stylesheet[^"']*["'][^>]*>/gi)].map((m) => (m[0].match(/href=["']([^"']+)/i) || [])[1]).filter(Boolean).map((h) => abs(base, h)).filter(Boolean);
  const google = [];
  for (const f of folhas.slice(0, 8)) {
    if (/fonts\.googleapis\.com/.test(f)) { for (const m of f.matchAll(/family=([^&:]+)/g)) google.push(decodeURIComponent(m[1]).replace(/\+/g, " ")); continue; }
    const r = await pegar(f); if (r) css += r.texto + "\n";
  }
  cores = cores.concat(coresDoCss(css));
  const fontes = [...new Set([...google, ...fontesDoCss(css)])].slice(0, 6);

  // logo: <img> com "logo", svg com "logo", ícone grande, og:image
  const cand = [];
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0], src = (tag.match(/\s(?:src|data-src)=["']([^"']+)/i) || [])[1];
    if (src && /logo|marca|brand/i.test(tag)) cand.push({ url: abs(base, src), nota: 10 });
  }
  const svgLogo = html.match(/<svg\b[^>]*(?:class|id|aria-label)=["'][^"']*logo[^"']*["'][\s\S]*?<\/svg>/i) || html.match(/<a\b[^>]*(?:class|id)=["'][^"']*logo[^"']*["'][^>]*>\s*(<svg[\s\S]*?<\/svg>)/i);
  for (const m of html.matchAll(/<link\b[^>]*rel=["'](?:apple-touch-icon|icon|shortcut icon)["'][^>]*>/gi)) {
    const h = (m[0].match(/href=["']([^"']+)/i) || [])[1]; const tam = Number(((m[0].match(/sizes=["'](\d+)/i) || [])[1]) || 0);
    if (h) cand.push({ url: abs(base, h), nota: 3 + tam / 100 });
  }
  const og = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i);
  if (og) cand.push({ url: abs(base, og[1]), nota: 1 });
  cand.sort((a, b) => b.nota - a.nota);

  const dirMarca = join(pasta, "assets", "marca"); mkdirSync(dirMarca, { recursive: true });
  let logo = null, logoCores = [];
  if (svgLogo) {
    const svg = (svgLogo[1] || svgLogo[0]).replace(/^<svg\b(?![^>]*xmlns=)/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    writeFileSync(join(dirMarca, "logo.svg"), svg); logo = "assets/marca/logo.svg"; logoCores = coresDoSvg(svg);
  }
  for (const c of cand) {
    if (logo) break;
    const r = await pegar(c.url, "buf"); if (!r || r.buf.length < 200) continue;
    const ext = /svg/.test(r.tipo) || /\.svg(\?|$)/i.test(c.url) ? ".svg" : /png/.test(r.tipo) ? ".png" : /webp/.test(r.tipo) ? ".webp" : /jpe?g/.test(r.tipo) ? ".jpg" : /icon/.test(r.tipo) ? ".ico" : extname(new URL(c.url).pathname) || ".png";
    if (ext === ".ico") continue;
    const nome = "logo" + ext; writeFileSync(join(dirMarca, nome), r.buf); logo = "assets/marca/" + nome;
    logoCores = ext === ".svg" ? coresDoSvg(r.buf.toString("utf8")) : coresDaImagem(join(dirMarca, nome));
  }
  cores = cores.concat(logoCores.map((c) => ({ cor: c.cor, peso: c.peso * 6 })));
  const grupos = agrupar(cores);
  return { origem: base, cores_encontradas: grupos.slice(0, 12).map((g) => ({ cor: rgbHex(g.cor), peso: +g.peso.toFixed(1) })), fontes_do_site: fontes, logo, ...papeis(grupos) };
}

// ------------------------------------------------------------------ logo
function coresDoSvg(svg) {
  const out = [];
  for (const m of svg.matchAll(/(?:fill|stroke|stop-color|color)\s*[:=]\s*["']?(#[0-9a-f]{3,8}|rgba?\([^)]*\))/gi)) { const c = parseCor(m[1]); if (c) out.push({ cor: c, peso: 1 }); }
  return agrupar(out);
}
function coresDaImagem(arq) {
  const ff = ffmpeg(); if (!ff) return [];
  const r = spawnSync(ff, ["-v", "error", "-i", arq, "-vf", "scale=64:64:flags=area,format=rgba", "-frames:v", "1", "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 });
  if (r.status !== 0 || !r.stdout) return [];
  const px = [];
  for (let i = 0; i + 3 < r.stdout.length; i += 4) {
    if (r.stdout[i + 3] < 128) continue;
    px.push({ cor: [r.stdout[i] & 0xF8, r.stdout[i + 1] & 0xF8, r.stdout[i + 2] & 0xF8], peso: 1 / 64 });
  }
  return agrupar(px).slice(0, 6);
}

async function logoArquivo(arq, pasta) {
  if (!existsSync(arq)) sair("Não achei o arquivo " + arq);
  const dirMarca = join(pasta, "assets", "marca"); mkdirSync(dirMarca, { recursive: true });
  const ext = extname(arq).toLowerCase() || ".png", nome = "logo" + ext;
  copyFileSync(arq, join(dirMarca, nome));
  const cores = ext === ".svg" ? coresDoSvg(readFileSync(arq, "utf8")) : coresDaImagem(arq);
  const fundoClaro = cores.length && lum(cores[0].cor) > 0.85;
  const alertas = [];
  if (ext === ".jpg" || ext === ".jpeg") alertas.push("A logo é JPG (sem fundo transparente): ela aparece dentro de um cartão claro, ou peça o PNG ou SVG.");
  const p = papeis(cores.filter((c) => !(lum(c.cor) > 0.92 || lum(c.cor) < 0.004) || saturada(c.cor)), { doDesenho: true });
  return { origem: basename(arq), cores_encontradas: cores.map((c) => ({ cor: rgbHex(c.cor), peso: +c.peso.toFixed(2) })), fontes_do_site: [], logo: "assets/marca/" + nome, fundo_da_logo_claro: !!fundoClaro, ...p, alertas: [...alertas, ...p.alertas] };
}

function cores(lista) {
  const cs = lista.split(/[,\s]+/).map(parseCor).filter(Boolean);
  if (!cs.length) sair("Não entendi as cores. Exemplo: \"#0B3D2E,#F2C14E\".");
  // a primeira cor que a pessoa passa é a principal
  const g = cs.map((c, i) => ({ cor: c, peso: 10 - i }));
  return { origem: "cores informadas", cores_encontradas: cs.map(rgbHex), fontes_do_site: [], logo: null, ...papeis(g, { destaque: saturada(cs[0]) || cs.length === 1 ? cs[0] : undefined }) };
}

// ------------------------------------------------------------------ aplicar no index.html
function aplicar(pasta) {
  const m = lerJSON(join(pasta, "marca.json"));
  if (!m) sair("Não achei o marca.json no projeto.");
  const arq = join(pasta, "index.html"); let html = readFileSync(arq, "utf8");
  if (!/\/\* marca:inicio \*\/[\s\S]*\/\* marca:fim \*\//.test(html)) sair("Faltam as marcas /* marca:inicio */ e /* marca:fim */ no index.html.");
  const ft = m.fonte_titulo || "Archivo Black", fx = m.fonte_texto || "Montserrat";
  const bloco = `/* marca:inicio */
  :root {
    --fundo: ${m.fundo}; --tinta: ${m.tinta}; --destaque: ${m.destaque}; --apoio: ${m.apoio}; --suave: ${m.suave};
    --fonte-titulo: "${ft}", sans-serif; --fonte-texto: "${fx}", sans-serif;
  }
  /* marca:fim */`;
  html = html.replace(/\/\* marca:inicio \*\/[\s\S]*?\/\* marca:fim \*\//, bloco);
  writeFileSync(arq, html);
  console.log(`Marca aplicada: fundo ${m.fundo}, tinta ${m.tinta}, destaque ${m.destaque}, apoio ${m.apoio}; títulos em ${ft}, texto em ${fx}.`);
}

// ------------------------------------------------------------------ comando
const a = args(), [acao, alvo, pastaArg] = a._;
if (acao === "aplicar") { aplicar(resolve(alvo || ".")); process.exit(0); }
if (!acao || !alvo) sair('Uso: node marca.mjs site <endereço> <projeto> | logo <arquivo> <projeto> | cores "#123,#abc" <projeto> | aplicar <projeto>');
const pasta = resolve(pastaArg || ".");
if (!existsSync(join(pasta, "index.html"))) sair("O terceiro argumento é a pasta do projeto (a que tem o index.html).");
let r;
if (acao === "site") r = await site(alvo, pasta);
else if (acao === "logo") r = await logoArquivo(resolve(alvo), pasta);
else if (acao === "cores") r = cores(alvo);
else sair("Ação desconhecida: " + acao);
const anterior = lerJSON(join(pasta, "marca.json"), {}) || {};
const final = { ...anterior, ...r, fonte_titulo: anterior.fonte_titulo || null, fonte_texto: anterior.fonte_texto || null, logo: r.logo || anterior.logo || null };
gravarJSON(join(pasta, "marca.json"), final);
aplicar(pasta);
console.log(JSON.stringify({ ...final, cores_encontradas: final.cores_encontradas.slice(0, 8) }, null, 2));
