// Lê o relatório do check do motor e separa o que trava o render do que é aviso para olhar no quadro.
//
// Trava só o que quebra o vídeo: erro de lint (composição mal escrita) e de execução (script que estoura).
// O resto (texto coberto, área segura, sobreposição, contraste, ritmo) é medida de layout: vira aviso com o
// instante e o elemento, para a pessoa olhar a folha de quadros e decidir. O motor erra nesse grupo (texto por
// cima de uma faixa acusado de "escondido", palavra solta que o S.entra cria sem a marca do bloco), e falso
// positivo não pode segurar a entrega.
import { existsSync, readdirSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";

const TRAVA = ["lint", "runtime"];
const SECOES = ["lint", "runtime", "layout", "motion", "contrast", "craft", "audio"];

// O relatório mais novo em .hyperframes/artifacts/checks/ (o motor grava um por rodada).
export function ultimoRelatorio(pasta, depoisDe = 0) {
  const dir = join(pasta, ".hyperframes", "artifacts", "checks");
  if (!existsSync(dir)) return null;
  let melhor = null, quando = 0;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json")) continue;
    const t = statSync(join(dir, f)).mtimeMs;
    if (t > quando) { quando = t; melhor = join(dir, f); }
  }
  if (!melhor || quando < depoisDe - 2000) return null;
  try { return JSON.parse(readFileSync(melhor, "utf8")); } catch { return null; }
}

// Ids marcados no index.html com um data-layout-allow-*: a marca de um bloco vale para tudo o que está dentro dele
// (a palavra com id dentro do título marcado, por exemplo).
const VAZIOS = new Set(["img", "br", "hr", "input", "meta", "link", "source", "track", "wbr", "area", "base", "col", "embed", "param"]);
function marcados(pasta) {
  const tipos = ["occlusion", "overlap", "safe-zone", "overflow"];
  const m = Object.fromEntries(tipos.map((k) => [k, new Set()]));
  let html = "";
  try { html = readFileSync(join(pasta, "index.html"), "utf8"); } catch { return m; }
  html = html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  const pilha = [];
  for (const t of html.matchAll(/<(\/?)([a-z][\w-]*)\b([^>]*?)(\/?)>/gi)) {
    const [, fecha, nome, attrs, auto] = t, tag = nome.toLowerCase();
    if (fecha) { const i = pilha.map((x) => x.tag).lastIndexOf(tag); if (i >= 0) pilha.length = i; continue; }
    const pai = pilha.at(-1)?.marca || {};
    const marca = Object.fromEntries(tipos.map((k) => [k, !!pai[k] || attrs.includes(`data-layout-allow-${k}`)]));
    const id = (/\bid="([^"]+)"/.exec(attrs) || [])[1];
    if (id) for (const k of tipos) if (marca[k]) m[k].add(id);
    if (!auto && !VAZIOS.has(tag)) pilha.push({ tag, marca });
  }
  return m;
}

// O id do bloco dono do achado: "#c4-frase > span:nth-of-type(4)" -> "c4-frase".
const dono = (sel) => (/^#([\w-]+)/.exec(sel || "") || [])[1];

const PT = {
  text_occluded: "texto coberto por outro elemento",
  outside_safe_zone: "texto fora da área segura",
  content_overlap: "dois textos se sobrepondo",
  text_box_overflow: "texto vazando da caixa",
  clipped_text: "texto cortado",
  canvas_overflow: "texto saindo do quadro",
  text_not_painted: "texto que não aparece",
};
const DICA = {
  text_occluded: "se o texto está por cima (faixa, placa) no quadro desse instante, é falso positivo: siga. Se está mesmo coberto, suba o z-index do texto ou mude de lugar.",
  outside_safe_zone: "se o texto está dentro da faixa no HTML, quem empurra é a deriva, o empurrão ou a escala da cena: afaste da borda (referencias/cenas.md, Área segura).",
};

// Classifica o relatório. Devolve { lido, travam: [...], avisos: [...], ignorados: n }.
export function classificar(relatorio, pasta) {
  if (!relatorio) return { lido: false, travam: [], avisos: [], ignorados: 0 };
  const marca = marcados(pasta);
  const travam = [], avisos = [];
  let ignorados = 0;
  for (const s of SECOES) {
    for (const f of relatorio[s]?.findings || []) {
      if (f.severity !== "error" && f.severity !== "warning") continue;
      const id = dono(f.selector);
      // Palavra solta que o S.entra cria herda a marca do bloco; texto pouco coberto (menos de 15%) não some.
      if (f.code === "text_occluded" && (marca.occlusion.has(id) || (f.coveredFraction ?? 1) < 0.15)) { ignorados++; continue; }
      if (f.code === "content_overlap" && marca.overlap.has(id)) { ignorados++; continue; }
      if (f.code === "outside_safe_zone" && marca["safe-zone"].has(id)) { ignorados++; continue; }
      const item = {
        secao: s, codigo: f.code, grave: f.severity === "error",
        em: typeof f.time === "number" ? f.time : null, onde: f.selector || f.file || "", texto: (f.text || "").slice(0, 40),
        diz: PT[f.code] || f.message || f.code, dica: DICA[f.code] || f.fixHint || "",
      };
      if (TRAVA.includes(s) && f.severity === "error") travam.push(item); else avisos.push(item);
    }
  }
  return { lido: true, travam, avisos, ignorados };
}

export function imprimirClassificacao(c, { limite = 12 } = {}) {
  if (!c.lido) { console.log("Não consegui ler o relatório do check; sigo sem ele (olhe a folha de quadros no fim)."); return; }
  const linha = (i) => `  - ${i.em != null ? `${String(i.em).replace(".", ",")} s ` : ""}${i.onde}${i.texto ? ` "${i.texto}"` : ""}${i.onde || i.texto ? ": " : ""}${i.diz}`;
  if (c.travam.length) {
    console.log(`Erros que quebram o vídeo (${c.travam.length}):`);
    c.travam.slice(0, limite).forEach((i) => console.log(linha(i) + (i.dica ? `\n      ${i.dica}` : "")));
  }
  if (c.avisos.length) {
    console.log(`Avisos para olhar no quadro (${c.avisos.length}; não seguram o render):`);
    const vistos = new Set();
    c.avisos.slice(0, limite).forEach((i) => {
      console.log(linha(i));
      if (i.dica && !vistos.has(i.codigo)) { vistos.add(i.codigo); console.log(`      ${i.dica}`); }
    });
    if (c.avisos.length > limite) console.log(`  ... e mais ${c.avisos.length - limite}.`);
  }
  if (c.ignorados) console.log(`(${c.ignorados} achado(s) do motor em bloco marcado ou texto quase todo visível: não contam.)`);
  if (!c.travam.length && !c.avisos.length) console.log("Composição sem erro nem aviso.");
}
