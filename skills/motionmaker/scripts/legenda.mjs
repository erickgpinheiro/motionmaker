#!/usr/bin/env node
// Prende o vídeo à fala: lê o tempo de cada palavra e escreve, para o index.html usar,
//   - a tabela T por palavra (o instante em que cada palavra começa), para tudo na tela cair na palavra;
//   - as legendas de 1 ou 2 palavras (3 quando começa por palavra de ligação), com troca seca.
//
//   node legenda.mjs <transcrição.json> [--projeto .] [--inicio 0] [--por 2] [--pausa 0.3] [--ate <s>]
//        [--destaque "palavra,palavra"] [--verde "..."] [--alerta "..."] [--grande "..."] [--sem-numeros]
//        [--escrever-t]
//
// A transcrição vem de `node hf.mjs transcribe assets/voz.mp3 --model small --language pt` (o transcript.json que o
// motor escreve na pasta). Também lê lista de palavras { text|word|w, start|a, end|b }, { words: [...] },
// { palavras: [...] } ou { segments: [{ words }] }.
//   --inicio   segundo em que a voz começa no vídeo (o data-start do <audio>); 0,4 s dá folga ao começo do laço.
//   --por      palavras por legenda (2 é o padrão do Reel; 1 para fala muito rápida).
//   --pausa    silêncio que força troca de legenda mesmo no meio da frase.
//   --ate      nenhuma legenda começa a partir deste segundo (a chamada final escreve grande o que a voz diz).
//   --destaque, --verde, --alerta: palavras que ganham cor (classes d, v, a); --grande: a legenda inteira cresce (g).
//   --escrever-t  troca a linha `const T = {...};` do index.html pela tabela nova (sem isso, só imprime).
// Escreve <projeto>/assets/fala.js (window.FALA) e imprime a tabela T para conferir.
import { readFileSync, writeFileSync, existsSync, join, resolve, args, sair } from "./lib/comum.mjs";

const a = args();
const arq = a._[0];
if (!arq || !existsSync(arq)) sair("Uso: node legenda.mjs <transcrição.json> [--projeto .] [--inicio 0] [--por 2] [--ate <s>] [--destaque \"a,b\"] [--escrever-t]");
const projeto = resolve(a.projeto || ".");
const INICIO = Number(a.inicio || 0), POR = Math.max(1, Number(a.por || 2)), PAUSA = Number(a.pausa || 0.3);
const ATE = a.ate != null ? Number(a.ate) : Infinity;

// palavras que não terminam legenda sozinhas (a legenda empurra para a seguinte)
const LIGACAO = new Set("a o e de do da dos das no na nos nas em com pro pra por que um uma os as ao sem se é so ate mas para seu sua te eu me lhe nem ou".split(" ").map(norma));

function norma(w) { return String(w).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9%$]/g, ""); }
const lista = (s) => new Set(String(s || "").split(",").map((x) => norma(x.trim())).filter(Boolean));
const DESTAQUE = lista(a.destaque), VERDE = lista(a.verde), ALERTA = lista(a.alerta), GRANDE = lista(a.grande);

// ---------------------------------------------------------------- leitura
function palavras(bruto) {
  let ws = Array.isArray(bruto) ? bruto : bruto.words || bruto.palavras || null;
  if (!ws && Array.isArray(bruto.segments)) ws = bruto.segments.flatMap((s) => s.words || []);
  if (!Array.isArray(ws) || !ws.length) sair("Não achei palavras com tempo nessa transcrição.");
  return ws.filter((p) => p.type == null || p.type === "word").map((p) => ({ w: String(p.text ?? p.word ?? p.w ?? "").trim(), a: Number(p.start ?? p.a), b: Number(p.end ?? p.b) }))
    .filter((p) => p.w && isFinite(p.a) && isFinite(p.b));
}

// ---------------------------------------------------------------- número falado vira algarismo
const UNI = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19,
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90,
  cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quatrocentas: 400,
  quinhentos: 500, quinhentas: 500, seiscentos: 600, seiscentas: 600, setecentos: 700, setecentas: 700, oitocentos: 800,
  oitocentas: 800, novecentos: 900, novecentas: 900 };
const pont = (w) => (w.match(/[.,:;?!]+$/) || [""])[0];
function juntaNumeros(ps) {
  if (a["sem-numeros"]) return ps.map((p, i) => ({ ...p, n: [norma(p.w)], i }));
  const out = [];
  for (let i = 0; i < ps.length;) {
    let j = i, total = 0, parcial = 0, achou = 0;
    while (j < ps.length) {
      const n = norma(ps[j].w);
      if (n in UNI) { parcial += UNI[n]; achou++; j++; }
      else if (n === "mil" && (achou || true)) { total += (parcial || 1) * 1000; parcial = 0; achou++; j++; }
      else if (n === "e" && achou && j + 1 < ps.length && (norma(ps[j + 1].w) in UNI) && !pont(ps[j - 1].w)) j++;
      else break;
      if (pont(ps[j - 1].w)) break;
    }
    const sozinho = achou === 1 && ["um", "uma", "mil"].includes(norma(ps[i].w));   // "um vídeo" é artigo
    if (!achou || sozinho) { out.push({ ...ps[i], n: [norma(ps[i].w)], i }); i++; continue; }
    const v = total + parcial;
    let tela = v >= 1000 ? v.toLocaleString("pt-BR") : String(v), fim = j - 1, resto = pont(ps[fim].w);
    const n1 = j < ps.length ? norma(ps[j].w) : "", n2 = j + 1 < ps.length ? norma(ps[j + 1].w) : "";
    if (!resto && n1 === "por" && n2 === "cento") { tela += "%"; fim = j + 1; resto = pont(ps[fim].w); j += 2; }
    else if (!resto && n1 === "reais") { tela = "R$ " + tela; fim = j; resto = pont(ps[fim].w); j += 1; }
    out.push({ w: tela + resto, a: ps[i].a, b: ps[fim].b, n: ps.slice(i, fim + 1).map((p) => norma(p.w)), i });
    i = j;
  }
  return out;
}

// ---------------------------------------------------------------- legendas
const lig = (tk) => LIGACAO.has(norma(tk.w)) && !pont(tk.w);
function classe(tk) {
  const ns = new Set([...tk.n, norma(tk.w)]);
  for (const [c, s] of [["a", ALERTA], ["v", VERDE], ["d", DESTAQUE]]) if ([...ns].some((x) => s.has(x))) return c;
  return "";
}
function mostra(w) {   // o que vai na tela: sem vírgula nem ponto final (I.A. fica)
  if (/^([A-ZÀ-Ú]\.)+$/.test(w)) return w;
  return w.replace(/[.,:;]+$/, "");
}
function legendas(toks) {
  const ped = []; let at = [];
  const cap = () => POR + (at.length && lig(at[0]) ? 1 : 0);
  toks.forEach((tk, k) => {
    if (at.length && tk.a - toks[k - 1].b > PAUSA) { ped.push(at); at = []; }
    at.push(tk);
    if (/[.,:;?!]$/.test(tk.w)) { ped.push(at); at = []; return; }
    if (at.length >= cap()) {
      if (at.length > 1 && lig(at[at.length - 1])) { const s = at.pop(); ped.push(at); at = [s]; }
      else { ped.push(at); at = []; }
    }
  });
  if (at.length) ped.push(at);
  // legenda que ficaria menos de 0,32 s na tela (palavra falada rápido) junta com a anterior, ou com a seguinte
  const fimDe = (p) => /[.,:;?!]$/.test(p[p.length - 1].w);
  for (let k = 0; k < ped.length; k++) {
    const dura = (k + 1 < ped.length ? ped[k + 1][0].a : ped[k][ped[k].length - 1].b + 0.25) - ped[k][0].a;
    if (dura >= 0.32 || ped.length < 2) continue;
    if (k > 0 && !fimDe(ped[k - 1]) && ped[k - 1].length + ped[k].length <= 3) { ped[k - 1].push(...ped[k]); ped.splice(k, 1); k--; }
    else if (k + 1 < ped.length && !fimDe(ped[k]) && ped[k].length + ped[k + 1].length <= 3) { ped[k].push(...ped[k + 1]); ped.splice(k + 1, 1); k--; }
  }
  const out = ped.map((p) => {
    const ws = p.map((tk) => [mostra(tk.w), +(INICIO + tk.a).toFixed(3), classe(tk)]);
    const g = p.some((tk) => tk.n.some((x) => GRANDE.has(x)));
    return { a: +(INICIO + p[0].a - 0.04).toFixed(3), b: +(INICIO + p[p.length - 1].b + 0.25).toFixed(3), txt: ws.map((w) => w[0]).join(" "), ws, c: g ? "g" : "", w0: INICIO + p[0].a };
  }).filter((l) => l.w0 < ATE - 0.001);   // --ate corta pela primeira palavra (a legenda nasce 0,04 s antes dela)
  out.forEach((l, i) => {   // segura pelo menos 0,45 s e nunca encosta na seguinte nem passa do --ate
    delete l.w0;
    const prox = i + 1 < out.length ? out[i + 1].a - 0.03 : ATE - 0.03;
    l.b = +Math.min(Math.max(l.b, l.a + 0.45), prox).toFixed(3);
    if (l.a < 0) l.a = 0;
  });
  if (isFinite(ATE) && out.length) console.log(`--ate ${ATE}: última legenda "${out[out.length - 1].txt}" até ${out[out.length - 1].b} s; nada de legenda depois.`);
  return out;
}

// ---------------------------------------------------------------- tabela T por palavra
function tabelaT(toks) {
  const T = {}, vistos = {};
  toks.forEach((tk) => {
    let k = norma(tk.w).replace(/[%$]/g, "") || "p";
    if (/^[0-9]/.test(k)) k = "n" + k;
    vistos[k] = (vistos[k] || 0) + 1;
    T[vistos[k] > 1 ? k + vistos[k] : k] = +(INICIO + tk.a).toFixed(3);
  });
  return T;
}

const brutas = palavras(JSON.parse(readFileSync(arq, "utf8")));
const toks = juntaNumeros(brutas);
const LEG = legendas(toks);
const T = tabelaT(toks);
const fimFala = +(INICIO + brutas[brutas.length - 1].b).toFixed(3);
T.fim_fala = fimFala;
const FALA = { inicio: INICIO, fimFala, durSugerida: +(fimFala + 1.5).toFixed(2), T,
  palavras: toks.map((tk) => [mostra(tk.w), +(INICIO + tk.a).toFixed(3), +(INICIO + tk.b).toFixed(3)]), legendas: LEG };

const saida = join(projeto, "assets", "fala.js");
writeFileSync(saida, "// Escrito por scripts/legenda.mjs. Não edite à mão: rode de novo.\nwindow.FALA = " + JSON.stringify(FALA) + ";\n");
const literal = "const T = " + JSON.stringify(T).replace(/"([a-z_][a-z0-9_]*)":/g, "$1: ").replace(/,/g, ", ") + ";";
if (a["escrever-t"]) {
  const ih = join(projeto, "index.html");
  const html = readFileSync(ih, "utf8");
  if (!/^const T = .*;$/m.test(html)) sair("Não achei a linha `const T = {...};` no index.html.");
  writeFileSync(ih, html.replace(/^const T = .*;$/m, literal));
}
console.log(`${toks.length} palavras, ${LEG.length} legendas, fala até ${fimFala} s (duração sugerida ${FALA.durSugerida} s).`);
console.log("Escrito: " + saida + (a["escrever-t"] ? " e a linha T do index.html" : ""));
LEG.forEach((l) => console.log(`  ${l.a.toFixed(2)}-${l.b.toFixed(2)}  ${l.txt}${l.c ? "  [" + l.c + "]" : ""}${l.ws.some((w) => w[2]) ? "  (" + l.ws.filter((w) => w[2]).map((w) => w[0] + ":" + w[2]).join(" ") + ")" : ""}`));
if (!a["escrever-t"]) console.log("\n" + literal);
