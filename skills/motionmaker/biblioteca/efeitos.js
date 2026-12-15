/*
  Efeitos do MotionMaker: os termos de motion com os valores padrão medidos quadro a quadro em edições de referência
  (um explicador de termos de motion a 30 qps, um vídeo de lista com telas de cor e uma aula de corte no olhar).

  Fica ao lado do acabamento.js (window.Acab) e não muda nada dele: pode ser usado sozinho, mas aproveita as curvas
  do Acab quando ele está na página. Guia: referencias/biblioteca.md.

  Tudo é determinístico (gerador com semente, nada de Math.random nem relógio). Cada bloco recebe a linha do tempo
  pausada (tl) e tempos absolutos dela. O que roda por quadro é função só do tempo (cada worker do motor começa
  num ponto diferente do filme).

  Blocos (window.Efeitos):
    curvas ........ as curvas medidas com nome ("efe-acelera-freia" etc.)
    pullback ...... recuo de câmera: começa colado num detalhe e recua até mostrar tudo
    parallax ...... camadas em velocidades diferentes, que entram rápidas e assentam
    mergulho ...... zoom que entra numa letra ou num ponto até a cor tomar a tela
    morfo ......... uma forma vira outra (tela cheia, retângulo, círculo) por recorte arredondado
    matchCut ...... corte seco em que a forma do fim de uma cena continua na próxima
    alinharOlhar .. corte no olhar: põe o foco do plano que entra onde estava o foco do que sai
    textoJanela ... track matte: a palavra vira janela para outra cena (imagem ou tela que corre dentro das letras)
    wipe .......... uma cena empurra a outra (ou cortina, com borda que corre)
    glitch ........ o quadro picota em faixas deslocadas, a 15 por segundo, e o corte cai dentro de um quadro picotado
    mascara ....... mask reveal: a linha se desenha do centro e a palavra sobe de trás dela
    splitText ..... palavra por palavra no tempo da voz, caindo com rastro vertical
    acende ........ glow de interface: borda e halo justo que acendem num botão ou pílula
    circular ...... o círculo feito à mão em volta da palavra-chave
    respiro ....... tela lisa de cor entre falas, com uma palavra ou nada, para marcar a frase importante
    escada ........ troca de cena em escada: os elementos saem (ou entram) um depois do outro, com rastro horizontal
    sons .......... o som do MotionMaker que combina com cada bloco (para a tabela SONS do index.html)
*/
(function () {
  "use strict";
  var E = {};
  var FPS = 30;
  E.fps = function (f) { FPS = f; return E; };

  // ------------------------------------------------------------------ utilidades
  // Gerador com semente (mulberry32), igual ao do Acab.
  E.semente = function (s) {
    var a = (s >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // Número de 0 a 1 a partir de um inteiro e uma semente.
  function hash(i, s) {
    var h = Math.imul((i | 0) ^ Math.imul(s | 0, 0x9E3779B1), 0x85EBCA6B);
    h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  E.hash = hash;
  function el(x) { return typeof x === "string" ? document.querySelector(x) : x; }
  function els(x) {
    if (typeof x === "string") return Array.prototype.slice.call(document.querySelectorAll(x));
    if (x && x.length != null && !x.nodeType) return Array.prototype.concat.apply([], Array.prototype.map.call(x, els));
    return x ? [x] : [];
  }
  var NS = "http://www.w3.org/2000/svg", defsSvg = null, nId = 0;
  function defs() {
    if (defsSvg) return defsSvg;
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("width", "0"); s.setAttribute("height", "0"); s.setAttribute("aria-hidden", "true");
    s.style.position = "absolute"; s.style.left = "0"; s.style.top = "0";
    var d = document.createElementNS(NS, "defs"); s.appendChild(d);
    (document.getElementById("root") || document.body).appendChild(s);
    defsSvg = d; return d;
  }
  function novoId(p) { nId += 1; return "efe-" + p + "-" + nId; }
  function svgEl(tag, at, pai) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) e.setAttribute(k, at[k]);
    if (pai) pai.appendChild(e);
    return e;
  }
  function limparIds(n) { n.removeAttribute && n.removeAttribute("id"); if (n.querySelectorAll) n.querySelectorAll("[id]").forEach(function (x) { x.removeAttribute("id"); }); }
  // Chama fn(tempo absoluto) a cada quadro entre ini e fim. Só o que começa no quadro 0 escreve estado na montagem.
  function relogio(tl, ini, fim, fn) {
    var p = { t: 0 };
    if (ini <= 0) fn(ini);
    tl.to(p, { t: 1, duration: Math.max(0.001, fim - ini), ease: "none", onUpdate: function () { fn(ini + p.t * (fim - ini)); } }, ini);
  }
  E.relogio = relogio;
  // Borrão direcional (o rastro do obturador num eixo só): um filtro SVG por grupo de alvos. set(sx, sy) em px.
  function borraoDir(alvos) {
    var id = novoId("bd");
    var f = svgEl("filter", { id: id, x: "-40%", y: "-40%", width: "180%", height: "180%", "color-interpolation-filters": "sRGB" }, defs());
    var g = svgEl("feGaussianBlur", { "in": "SourceGraphic", stdDeviation: "0 0" }, f);
    var lista = els(alvos);
    return {
      id: id,
      set: function (sx, sy) {
        g.setAttribute("stdDeviation", Math.max(0, sx).toFixed(2) + " " + Math.max(0, sy).toFixed(2));
        var liga = sx > 0.05 || sy > 0.05;
        lista.forEach(function (x) { x.style.filter = liga ? "url(#" + id + ")" : "none"; });
      }
    };
  }
  E.borraoDir = borraoDir;
  // Derivada numérica de uma curva (para o rastro sair da velocidade de verdade).
  function derivada(f, u) {
    var h = 0.004, a = Math.max(0, u - h), b = Math.min(1, u + h);
    return (f(b) - f(a)) / (b - a);
  }
  E.derivada = function (curva, u) { return derivada(E.curva(curva), u); };
  // Centro de um elemento em px da composição, medido agora (com as transformações de agora).
  function caixa(x) {
    var r = el(x).getBoundingClientRect(), raiz = (document.getElementById("root") || document.body).getBoundingClientRect();
    var R = document.getElementById("root") || document.body, k = raiz.width ? (R.offsetWidth || raiz.width) / raiz.width : 1;
    return { x: (r.left - raiz.left + r.width / 2) * k, y: (r.top - raiz.top + r.height / 2) * k, w: r.width * k, h: r.height * k, esq: (r.left - raiz.left) * k, topo: (r.top - raiz.top) * k };
  }
  E.caixa = caixa;

  // ------------------------------------------------------------------ curvas medidas
  function p2io(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function expoOut(p) { return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); }
  function expoIn(p) { return p <= 0 ? 0 : Math.pow(2, 10 * p - 10); }
  function sineIO(p) { return -(Math.cos(Math.PI * p) - 1) / 2; }
  E.curvas = {
    "efe-acelera-freia": { f: p2io, de: "medido: power2.inOut. O ponto do 'easing' anda 580 px em 1,50 s (erro 0,0013) e volta em 1,03 s; a mesma curva no rastro (377 px em 0,60 a 0,70 s), no wipe (958 px em 0,50 s), no morfo (0,45 s) e no recuo (1,19 s)", uso: "padrão de tudo que vai de um lugar a outro" },
    "efe-revela":        { f: expoOut, de: "medido: expo.out. A linha do mask reveal se desenha do centro em 0,50 s (erro 0,0018) e a palavra sobe dela em 0,55 s (erro 0,0020)", uso: "linha que se desenha, palavra que sobe de trás da linha" },
    "efe-esconde":       { f: expoIn, de: "medido: expo.in. A palavra volta para trás da linha em 0,21 s (erro 0,0045)", uso: "saída por máscara" },
    "efe-janela":        { f: sineIO, de: "medido: sine.inOut. A cena dentro das letras do track matte corre 730 px em 1,12 s (erro 0,015)", uso: "o que corre dentro de uma janela de texto" },
    "efe-mergulho":      { f: expoIn, de: "a olho na tira: o zoom que entra no 'TRANSIÇÕES' leva 6 quadros e acelera até o fim", uso: "zoom que entra numa letra até a cor tomar a tela" }
  };
  E.curva = function (nome) {
    if (typeof nome === "function") return nome;
    if (E.curvas[nome]) return E.curvas[nome].f;
    if (window.Acab && window.Acab.curvas && window.Acab.curvas[nome]) return window.Acab.curvas[nome].f;
    return gsap.parseEase(nome);
  };
  E.registrarCurvas = function () {
    for (var k in E.curvas) gsap.registerEase(k, E.curvas[k].f);
    return E;
  };

  // ------------------------------------------------------------------ pullback (recuo de câmera)
  // A câmera começa colada num detalhe (foco, em px da cena sem escala) posto no centro da tela, segura com uma
  // deriva lenta e recua até a escala 1, mostrando a tela inteira. A posição chega antes da escala ("adianta"), o que
  // dá a passada que o olho lê como câmera e não como zoom digital. Borrão pela velocidade do log da escala.
  // Medido na referência (11,9 a 15,7 s): escala 3,65 (largura da barra 263 para 72 px), segura 2,5 s com deriva de 2%,
  // recua em 1,19 s com power2.inOut; o detalhe vai do centro (540) a 866 px passando de 944 (adiantado).
  // foco: px da cena sem escala; centro: px da tela (do pai posicionado) onde o foco fica enquanto está colado.
  // A cena precisa estar num invólucro só dele (o bloco escreve x, y e scale a cada quadro, com origem 0 0).
  E.pullback = function (tl, cena, t0, o) {
    o = Object.assign({ foco: [540, 960], centro: [540, 960], escala: 3.65, segura: 1.0, deriva: 0.02, dur: 1.19, curva: "efe-acelera-freia", adianta: 0.25, borrao: 2.5, borraoMax: 8, imediato: true }, o || {});
    var e = el(cena), f = E.curva(o.curva), S = o.escala, S2 = S * (1 - o.deriva);
    var fb = o.borrao ? borraoDir([e]) : null, t1 = t0 + o.segura, t2 = t1 + o.dur;
    var L0 = e.offsetLeft || 0, T0 = e.offsetTop || 0, fx = L0 + o.foco[0], fy = T0 + o.foco[1];
    gsap.set(e, { transformOrigin: "0 0" });
    function estado(t) {
      var s, px = o.centro[0], py = o.centro[1], b = 0;
      if (t <= t1) {
        var u = o.segura > 0 ? Math.min(1, Math.max(0, (t - t0) / o.segura)) : 1;
        s = S * Math.pow(S2 / S, u);
      } else {
        var u2 = Math.min(1, (t - t1) / o.dur), q = f(u2), qa = f(Math.min(1, u2 / (1 - o.adianta)));
        s = Math.exp(Math.log(S2) * (1 - q));
        px = o.centro[0] + (fx - o.centro[0]) * qa;
        py = o.centro[1] + (fy - o.centro[1]) * qa;
        if (u2 < 1) b = Math.min(o.borraoMax, o.borrao * Math.log(S2) * derivada(f, u2) / o.dur);
      }
      // o ponto foco vai para (px, py) na tela: posição do elemento + x + s * foco
      gsap.set(e, { x: px - L0 - s * o.foco[0], y: py - T0 - s * o.foco[1], scale: s });
      if (fb) fb.set(b, b);
    }
    if (o.imediato) estado(t0);
    relogio(tl, t0, t2, estado);
    return { fim: t2 };
  };

  // ------------------------------------------------------------------ parallax (camadas)
  // Camadas da mais longe para a mais perto, cada uma numa velocidade constante, que entram rápidas e assentam.
  // Medido na referência (16,7 a 20,4 s): 35, 150 e 435 px/s (1 : 4,3 : 12,4), as três para a esquerda, entrando a uns
  // 4 vezes a velocidade e assentando em 0,6 s. "periodo" dá a volta (a faixa precisa ter 1080 + periodo de largura,
  // com o conteúdo repetido). O rastro horizontal sai da velocidade de cada camada (obturador 300, o dele).
  E.parallax = function (tl, camadas, t0, t1, o) {
    o = Object.assign({ vel: [35, 150, 435], direcao: -1, entrada: 0.6, arranque: 4, periodo: null, borrao: true, obturador: 300 }, o || {});
    var cs = els(camadas), tau = o.entrada / 3;
    var fbs = cs.map(function (c) { return o.borrao ? borraoDir([c]) : null; });
    function anda(v, u) { return v * (u + (o.arranque - 1) * tau * (1 - Math.exp(-u / tau))); }
    function veloc(v, u) { return v * (1 + (o.arranque - 1) * Math.exp(-u / tau)); }
    function estado(t) {
      var u = Math.max(0, t - t0);
      cs.forEach(function (c, i) {
        var v = o.vel[i % o.vel.length], a = anda(v, u);
        var P = o.periodo ? (Array.isArray(o.periodo) ? o.periodo[i % o.periodo.length] : o.periodo) : 0;
        if (P) a = a % P;
        gsap.set(c, { x: o.direcao * a });
        if (fbs[i]) fbs[i].set(Math.min(24, veloc(v, u) / FPS * (o.obturador / 360) * 0.35), 0);
      });
    }
    estado(t0);
    relogio(tl, t0, t1, estado);
  };

  // ------------------------------------------------------------------ mergulho (zoom que entra na letra)
  // A palavra cresce em volta de um ponto dentro de uma letra até a cor dela tomar a tela. Na referência (21,8 a 22,0 s),
  // o "TRANSIÇÕES" verde vira tela verde em 6 quadros, acelerando. "ponto" em px do elemento (origem do zoom).
  E.mergulho = function (tl, alvo, t0, o) {
    o = Object.assign({ ponto: [0, 0], escala: 45, dur: 0.22, curva: "efe-mergulho", borrao: 6 }, o || {});
    var e = el(alvo), f = E.curva(o.curva), p = { u: 0 }, fb = o.borrao ? borraoDir([e]) : null;
    gsap.set(e, { transformOrigin: o.ponto[0] + "px " + o.ponto[1] + "px" });
    function ap() {
      var q = f(p.u);
      gsap.set(e, { scale: Math.exp(Math.log(o.escala) * q) });
      if (fb) { var b = p.u > 0 && p.u < 1 ? o.borrao * Math.sin(Math.PI * p.u) : 0; fb.set(b, b); }
    }
    tl.to(p, { u: 1, duration: o.dur, ease: "none", onUpdate: ap }, t0);
    return { fim: t0 + o.dur };
  };

  // ------------------------------------------------------------------ morfo (uma forma vira outra)
  // Recorte arredondado (clip-path inset com raio) que vai de uma caixa a outra: tela cheia, retângulo, círculo.
  // Medido na referência (22,27 a 22,72 s): a tela verde vira um círculo de 240 px em (540, 640) em 0,45 s, power2.inOut
  // (erro 0,0024), passando por retângulo e retângulo arredondado. Caixas: {x, y, w, h, raio} em px do elemento
  // (x e y são o centro). "de" vazio é o elemento inteiro.
  E.morfo = function (tl, alvo, t0, o) {
    o = Object.assign({ de: null, para: { x: 540, y: 640, w: 240, h: 240, raio: 120 }, dur: 0.45, curva: "efe-acelera-freia" }, o || {});
    var e = el(alvo), W = e.offsetWidth || 1080, H = e.offsetHeight || 1920, f = E.curva(o.curva);
    function lados(c) { return c ? [c.y - c.h / 2, W - (c.x + c.w / 2), H - (c.y + c.h / 2), c.x - c.w / 2, c.raio || 0] : [0, 0, 0, 0, 0]; }
    var A = lados(o.de), B = lados(o.para), p = { u: 0 };
    function ap() {
      var q = f(p.u), v = A.map(function (a, k) { return (a + (B[k] - a) * q).toFixed(2); });
      e.style.clipPath = "inset(" + v[0] + "px " + v[1] + "px " + v[2] + "px " + v[3] + "px round " + v[4] + "px)";
    }
    ap();
    tl.to(p, { u: 1, duration: o.dur, ease: "none", onUpdate: ap }, t0);
    return { fim: t0 + o.dur };
  };

  // ------------------------------------------------------------------ corte no olhar
  // O plano seguinte começa onde o olho estava no fim do anterior. Dado o foco do que sai (ponto [x, y] na tela, ou
  // um elemento: vale o centro dele agora) e o foco do que entra (ponto [x, y] em px do elemento que entra, sem
  // transformação, ou um elemento dentro dele), põe o elemento que entra com o foco no mesmo lugar da tela.
  // escala: true iguala também o tamanho (largura do foco que sai sobre a do que entra), com origem no foco.
  // Chame depois dos gsap.set da montagem e antes de animar o elemento que entra (ele grava x, y e scale nele).
  // O medidor do ponto do olho num vídeo é o kit/olhar.py (outro estudo); aqui é só o encaixe.
  E.alinharOlhar = function (entra, focoSai, focoEntra, o) {
    o = Object.assign({ escala: false, aplicar: true }, o || {});
    var e = el(entra);
    gsap.set(e, { x: 0, y: 0, scale: 1 });
    var cx = caixa(e);
    var a = Array.isArray(focoSai) ? { x: focoSai[0], y: focoSai[1], w: null } : caixa(focoSai);
    var b = Array.isArray(focoEntra) ? { x: cx.esq + focoEntra[0], y: cx.topo + focoEntra[1], w: null } : caixa(focoEntra);
    var s = (o.escala && a.w && b.w) ? a.w / b.w : (typeof o.escala === "number" ? o.escala : 1);
    var lx = b.x - cx.esq, ly = b.y - cx.topo;   // foco em px do elemento
    var r = { x: a.x - b.x, y: a.y - b.y, escala: s, origem: lx.toFixed(1) + "px " + ly.toFixed(1) + "px" };
    if (o.aplicar) gsap.set(e, { transformOrigin: r.origem, x: r.x, y: r.y, scale: s });
    return r;
  };

  // ------------------------------------------------------------------ match cut
  // Corte seco no instante t. Com formaSai e formaEntra, o elemento que entra é posto com a forma dele exatamente
  // onde estava a do que sai (alinharOlhar); igualar: true iguala o tamanho. Na referência, o círculo de 240 px da
  // "CENA 1" continua na "CENA 2" na mesma caixa, ao pixel (420 a 659 x 520 a 759), sem flash nem fusão.
  E.matchCut = function (tl, saindo, entrando, t, o) {
    o = Object.assign({ formaSai: null, formaEntra: null, igualar: false }, o || {});
    var a = el(saindo), b = el(entrando), r = null;
    if (o.formaSai && o.formaEntra) r = E.alinharOlhar(b, o.formaSai, o.formaEntra, { escala: o.igualar });
    // O que entra já está escondido (S.cenas). Sem gsap.set aqui: voltar a uma cena que já apareceu a apagaria do
    // quadro 0 em diante.
    tl.set(a, { opacity: 0 }, t);
    tl.set(b, { opacity: 1 }, t);
    return r;
  };

  // ------------------------------------------------------------------ texto janela (track matte)
  // A palavra vira janela: o fundo (imagem ou degradê) aparece só dentro das letras e corre lá dentro; um contorno
  // fino por cima desenha as letras. Medido na referência (26,6 a 27,9 s): a cena de dentro corre 730 px em 1,12 s com
  // sine.inOut e volta; contorno claro de 2 px. Devolve o contorno (anime o pai dos dois, não um só).
  E.textoJanela = function (tl, alvo, t0, o) {
    o = Object.assign({ src: null, fundo: null, tamanho: "cover", de: [0, 0], para: [-730, 0], dur: 1.12, curva: "efe-janela", volta: false, pausa: 0.2, contorno: 2, corContorno: "rgba(255,255,255,0.55)" }, o || {});
    var e = el(alvo), f = E.curva(o.curva);
    var c = e.cloneNode(true); limparIds(c);
    c.classList.add("efe-contorno"); c.setAttribute("aria-hidden", "true");
    c.style.color = "transparent"; c.style.webkitTextFillColor = "transparent"; c.style.background = "none";
    c.style.webkitTextStroke = o.contorno + "px " + o.corContorno; c.style.pointerEvents = "none";
    e.parentNode.insertBefore(c, e.nextSibling);
    e.style.backgroundImage = o.fundo || ("url(" + o.src + ")");
    e.style.backgroundSize = o.tamanho; e.style.backgroundRepeat = "no-repeat";
    e.style.webkitBackgroundClip = "text"; e.style.backgroundClip = "text";
    e.style.color = "transparent"; e.style.webkitTextFillColor = "transparent";
    var p = { u: 0 };
    function ap() {
      var q = f(p.u);
      e.style.backgroundPosition = (o.de[0] + (o.para[0] - o.de[0]) * q).toFixed(1) + "px " + (o.de[1] + (o.para[1] - o.de[1]) * q).toFixed(1) + "px";
    }
    ap();
    tl.to(p, { u: 1, duration: o.dur, ease: "none", onUpdate: ap }, t0);
    if (o.volta) tl.to(p, { u: 0, duration: o.dur, ease: "none", onUpdate: ap }, t0 + o.dur + o.pausa);
    return { contorno: c };
  };

  // ------------------------------------------------------------------ wipe
  // "empurra" (o da referência): a cena que entra empurra a que sai, as duas andando juntas, com rastro horizontal forte
  // no meio. Medido (29,53 a 29,93 s): a borda do cartão novo anda 958 px em 0,50 s, power2.inOut (erro 0,010).
  // "cortina": a cena nova aparece atrás de uma borda que corre, com uma linha fina na borda.
  // Antes de t0 a cena que entra fica fora do quadro (empurra) ou fechada (cortina).
  E.wipe = function (tl, saindo, entrando, t0, o) {
    o = Object.assign({ modo: "empurra", direcao: "esq", dur: 0.5, curva: "efe-acelera-freia", distancia: 1080, borrao: 1, obturador: 300, linha: "#dcb2ff", espessura: 5, largura: 1080 }, o || {});
    var s = o.direcao === "esq" ? -1 : 1, f = E.curva(o.curva), a = saindo ? el(saindo) : null, b = el(entrando), p = { u: 0 };
    if (o.modo === "cortina") {
      var W = b.offsetWidth || o.largura, ln = document.createElement("div");
      ln.className = "efe-wipe-linha"; ln.setAttribute("aria-hidden", "true");
      ln.style.cssText = "position:absolute;top:" + b.offsetTop + "px;height:" + (b.offsetHeight || 1920) + "px;width:" + o.espessura + "px;background:" + o.linha + ";opacity:0;pointer-events:none;left:" + (b.offsetLeft - o.espessura / 2) + "px;";
      b.parentNode.appendChild(ln);
      var apC = function () {
        var q = f(p.u), aberto = W * q;
        // direcao "esq": a borda corre da direita para a esquerda
        if (s < 0) { b.style.clipPath = "inset(0px 0px 0px " + (W - aberto).toFixed(1) + "px)"; gsap.set(ln, { x: W - aberto, opacity: p.u > 0 && p.u < 1 ? 1 : 0 }); }
        else { b.style.clipPath = "inset(0px " + (W - aberto).toFixed(1) + "px 0px 0px)"; gsap.set(ln, { x: aberto, opacity: p.u > 0 && p.u < 1 ? 1 : 0 }); }
      };
      apC();
      tl.to(p, { u: 1, duration: o.dur, ease: "none", onUpdate: apC }, t0);
      return { linha: ln };
    }
    var alvos = a ? [a, b] : [b], fb = o.borrao ? borraoDir(alvos) : null;
    function ap() {
      var q = f(p.u);
      if (a) gsap.set(a, { x: s * o.distancia * q });
      gsap.set(b, { x: -s * o.distancia * (1 - q) });
      if (fb) {
        var px = p.u > 0 && p.u < 1 ? o.distancia * derivada(f, p.u) / (o.dur * FPS) * (o.obturador / 360) * 0.35 * o.borrao : 0;
        fb.set(Math.min(40, px), 0);
      }
    }
    // Nada de ap() na montagem: empurraria para fora, do quadro 0 em diante, a cena que entra, e ela pode ser a 1 (volta
    // ao palco no fim). A própria animação põe cada uma no lugar a partir de t0.
    if (fb) fb.set(0, 0);
    tl.to(p, { u: 1, duration: o.dur, ease: "none", onUpdate: ap }, t0);
    return { fim: t0 + o.dur };
  };

  // ------------------------------------------------------------------ glitch
  // O quadro picota: em cada quadro picotado o elemento vira faixas horizontais, parte delas deslocada para os lados,
  // com 1 a 3 linhas finas nas emendas e um leve desvio de cor. O padrão muda 15 vezes por segundo (cada desenho dura
  // 2 quadros a 30), e uns 60% dos quadros picotam. Medido na referência (31,83 a 33,0 s, uns 1,1 s): faixas de 8 a 56 px,
  // deslocamento de até 120 px, linhas verdes e brancas de 2 px; o corte para a cena nova ("troca") cai dentro de um
  // quadro picotado. O elemento precisa estar posicionado (position absolute): as faixas são cópias postas ao lado
  // dele, no mesmo pai. Não anime o próprio elemento durante o glitch (anime um pai ou um filho).
  E.glitch = function (tl, alvo, t0, o) {
    o = Object.assign({ dur: 1.1, fps: 15, prob: 0.6, faixas: [5, 13], desl: 120, linhas: [1, 3], cores: ["#dcb2ff", "#ffffff"], rgb: 5, corRgb: ["rgba(241,68,67,0.55)", "rgba(110,206,178,0.55)"], semente: 7, troca: null }, o || {});
    var fontes = [el(alvo)];
    if (o.troca) { fontes.push(el(o.troca.el)); fontes[1].style.visibility = "hidden"; }
    var K = o.faixas[1], conj = fontes.map(function (f0) {
      var cs = [];
      for (var k = 0; k < K; k++) {
        var c = f0.cloneNode(true); limparIds(c);
        c.classList.add("efe-glitch-faixa"); c.setAttribute("aria-hidden", "true");
        c.style.visibility = "hidden"; c.style.pointerEvents = "none";
        f0.parentNode.insertBefore(c, f0.nextSibling); cs.push(c);
      }
      return cs;
    });
    var base = fontes[0], pai = base.parentNode, L = [];
    for (var j = 0; j < o.linhas[1]; j++) {
      var d = document.createElement("div");
      d.className = "efe-glitch-linha"; d.setAttribute("aria-hidden", "true");
      d.style.cssText = "position:absolute;height:2px;visibility:hidden;pointer-events:none;";
      pai.appendChild(d); L.push(d);
    }
    var qTroca = o.troca ? Math.floor((o.troca.t - t0) * o.fps + 1e-6) : -1;
    function picota(q) { return q > 0 && (q === 1 || q === qTroca || hash(q, o.semente) < o.prob); }
    function estado(t) {
      var u = t - t0, fim = u >= o.dur - 1e-6, q = Math.floor(u * o.fps + 1e-6);
      var depois = o.troca && t >= o.troca.t - 1e-6, k = depois ? 1 : 0, src = fontes[k];
      fontes.forEach(function (f0, i) { f0.style.visibility = (i === k) ? "visible" : "hidden"; });
      conj.forEach(function (cs) { cs.forEach(function (c) { c.style.visibility = "hidden"; }); });
      L.forEach(function (d) { d.style.visibility = "hidden"; });
      if (fim || u <= 0 || !picota(q)) return;
      var r = E.semente(o.semente * 7919 + q * 104729), H = src.offsetHeight, W = src.offsetWidth;
      var n = o.faixas[0] + Math.floor(r() * (o.faixas[1] - o.faixas[0] + 1));
      var cortes = [0];
      for (var i = 1; i < n; i++) cortes.push(Math.round(r() * H));
      cortes.push(H); cortes.sort(function (x, y) { return x - y; });
      var tr = src.style.transform || "", op = getComputedStyle(src).opacity;
      src.style.visibility = "hidden";
      var emendas = [];
      for (var b = 0; b < n; b++) {
        var c = conj[k][b], y0 = cortes[b], y1 = cortes[b + 1];
        if (y1 - y0 < 2) continue;
        var sh = r() < 0.7 ? (r() < 0.5 ? -1 : 1) * Math.round(o.desl * Math.pow(r(), 1.6)) : 0;
        c.style.visibility = "visible"; c.style.opacity = op;
        c.style.clipPath = "inset(" + y0 + "px 0px " + (H - y1) + "px 0px)";
        c.style.transform = tr + " translateX(" + sh + "px)";
        c.style.filter = o.rgb && sh !== 0 ? "drop-shadow(" + o.rgb + "px 0 0 " + o.corRgb[0] + ") drop-shadow(" + (-o.rgb) + "px 0 0 " + o.corRgb[1] + ")" : "none";
        if (b > 0) emendas.push([y0, sh]);
      }
      var nl = o.linhas[0] + Math.floor(r() * (o.linhas[1] - o.linhas[0] + 1));
      for (var m = 0; m < nl && emendas.length; m++) {
        var em = emendas[Math.floor(r() * emendas.length)], d2 = L[m];
        d2.style.visibility = "visible"; d2.style.background = o.cores[m % o.cores.length];
        d2.style.left = (src.offsetLeft - 20 + Math.min(0, em[1])) + "px"; d2.style.width = (W + 40 + Math.abs(em[1])) + "px";
        d2.style.top = (src.offsetTop + em[0] - 1) + "px";
      }
    }
    estado(Math.min(t0, 0));
    relogio(tl, t0, t0 + o.dur, estado);
    var lista = [];
    for (var q = 1; q < Math.ceil(o.dur * o.fps); q++) if (picota(q)) lista.push(+(t0 + q / o.fps).toFixed(3));
    return { quadros: lista };
  };

  // ------------------------------------------------------------------ mask reveal (máscara)
  // Uma linha se desenha do centro para os lados e a palavra sobe de trás dela (a borda de baixo do elemento é a
  // linha; o conteúdo vem de baixo, cortado). Medido na referência (33,72 a 34,83 s): a linha abre em 0,50 s com expo.out,
  // a palavra começa a subir 0,64 s depois e sobe 143 px em 0,55 s com expo.out; a segunda linha começa 0,21 s depois
  // da primeira e a segunda palavra 0,24 s depois da primeira. Para esconder de novo: esconde(tl, t), expo.in 0,21 s.
  // Dê ao elemento uma altura com folga para o acento (line-height de 1,1 a 1,2).
  E.mascara = function (tl, alvo, t0, o) {
    o = Object.assign({ linha: true, cor: "#dcb2ff", espessura: 4, durLinha: 0.5, atrasoTexto: 0.64, durTexto: 0.55, curvaLinha: "efe-revela", curvaTexto: "efe-revela", sobra: 1.08, larguraLinha: null }, o || {});
    var e = el(alvo), dentro = document.createElement("span");
    dentro.className = "efe-mascara-dentro"; dentro.style.display = "block";
    while (e.firstChild) dentro.appendChild(e.firstChild);
    e.appendChild(dentro); e.style.overflow = "hidden";
    var H = e.offsetHeight, ln = null;
    gsap.set(dentro, { y: H * o.sobra });
    tl.to(dentro, { y: 0, duration: o.durTexto, ease: E.curva(o.curvaTexto) }, t0 + o.atrasoTexto);
    if (o.linha) {
      ln = document.createElement("div");
      ln.className = "efe-mascara-linha"; ln.setAttribute("aria-hidden", "true");
      var Wl = o.larguraLinha || e.offsetWidth;
      ln.style.cssText = "position:absolute;left:" + (e.offsetLeft + (e.offsetWidth - Wl) / 2) + "px;top:" + (e.offsetTop + H - o.espessura / 2) + "px;width:" + Wl + "px;height:" + o.espessura + "px;background:" + o.cor + ";border-radius:" + o.espessura + "px;pointer-events:none;";
      e.parentNode.insertBefore(ln, e.nextSibling);
      gsap.set(ln, { scaleX: 0, transformOrigin: "50% 50%" });
      tl.to(ln, { scaleX: 1, duration: o.durLinha, ease: E.curva(o.curvaLinha) }, t0);
    }
    return {
      dentro: dentro, linha: ln,
      esconde: function (tl2, t, dur) { tl2.to(dentro, { y: H * o.sobra, duration: dur || 0.21, ease: E.curva("efe-esconde") }, t); }
    };
  };

  // ------------------------------------------------------------------ split text no tempo da voz
  // Cada palavra entra quando é dita: cai de cima com rastro vertical e pousa nítida. Medido na referência (117 de 152
  // palavras casadas com a fala): a entrada começa 0,13 s depois do início da palavra no áudio (mediana; p25 -0,03,
  // p75 0,18) e leva 5 quadros (0,17 s). O rastro vertical tem quase duas vezes a altura da letra no primeiro quadro.
  // tempos: lista com o início de cada palavra (s, tempo absoluto da linha do tempo), na ordem das palavras do texto.
  // por: "letra" divide em letras (um tempo por letra, sem contar os espaços), para título que cai letra a letra.
  E.splitText = function (tl, alvo, tempos, o) {
    o = Object.assign({ atraso: 0.13, dur: 0.17, y: -34, borrao: 16, escalaY: 1.18, curva: "power3.out", destaque: [], corDestaque: "#dcb2ff", por: "palavra" }, o || {});
    var e = el(alvo), txt = e.textContent, f = E.curva(o.curva);
    e.textContent = "";
    var partes = [];
    (o.por === "letra" ? txt.split(/(\s+)/).reduce(function (acc, c) { return acc.concat(/^\s+$/.test(c) ? [c] : Array.from(c)); }, []) : txt.split(/(\s+)/)).forEach(function (c) {
      if (c === "") return;
      if (/^\s+$/.test(c)) { e.appendChild(document.createTextNode(c)); return; }
      var s = document.createElement("span");
      s.className = "efe-palavra"; s.textContent = c; s.style.display = "inline-block"; s.style.whiteSpace = "pre";
      if (o.destaque.indexOf(partes.length) >= 0) s.style.color = o.corDestaque;
      e.appendChild(s); partes.push(s);
    });
    partes.forEach(function (s, i) {
      var t = (typeof tempos[i] === "object" ? tempos[i].t : tempos[i]);
      if (t == null) t = (typeof tempos[tempos.length - 1] === "object" ? tempos[tempos.length - 1].t : tempos[tempos.length - 1]) + 0.2 * (i - tempos.length + 1);
      var fb = o.borrao ? borraoDir([s]) : null, p = { u: 0 };
      function ap() {
        var q = f(p.u);
        gsap.set(s, { opacity: Math.min(1, p.u * 2.5), y: o.y * (1 - q), scaleY: 1 + (o.escalaY - 1) * (1 - q), transformOrigin: "50% 100%" });
        if (fb) fb.set(0, p.u > 0 && p.u < 1 ? o.borrao * (1 - q) : 0);
      }
      ap();
      tl.to(p, { u: 1, duration: o.dur, ease: "none", onUpdate: ap }, t + o.atraso);
    });
    return partes;
  };

  // ------------------------------------------------------------------ acende (glow de interface)
  // A pílula ou o botão acende: a borda ganha a cor e um halo justo em volta, e o fundo ganha um tom. Medido na referência
  // (44,2 a 44,4 s, o "botão"): sobe em 0,17 s; o halo passa 38 níveis do fundo a 0 a 10 px da borda, 10 a 10 a
  // 20 px e some aos 25 px, o que dá um box-shadow de uns 22 px. Para texto, o Deep Glow é o A.brilho do acabamento.
  function rgba(cor, a) {
    var h = cor.replace("#", "");
    if (h.length === 3) h = h.split("").map(function (x) { return x + x; }).join("");
    return "rgba(" + parseInt(h.slice(0, 2), 16) + "," + parseInt(h.slice(2, 4), 16) + "," + parseInt(h.slice(4, 6), 16) + "," + a.toFixed(3) + ")";
  }
  E.acende = function (tl, alvo, t0, o) {
    o = Object.assign({ cor: "#dcb2ff", raio: 22, alfa: 0.7, borda: 2, tom: 0.16, sobe: 0.17, curva: "power2.out", apaga: null }, o || {});
    var e = el(alvo), f = E.curva(o.curva), p = { u: 0 }, base = getComputedStyle(e).boxShadow;
    base = (base && base !== "none") ? ", " + base : "";
    function ap() {
      var q = f(p.u);
      e.style.boxShadow = q <= 0 ? base.replace(/^, /, "") || "none" :
        "0 0 " + (o.raio * q).toFixed(1) + "px " + rgba(o.cor, o.alfa * q) + ", inset 0 0 0 " + o.borda + "px " + rgba(o.cor, q) +
        ", inset 0 0 0 999px " + rgba(o.cor, o.tom * q) + base;
    }
    ap();
    tl.to(p, { u: 1, duration: o.sobe, ease: "none", onUpdate: ap }, t0);
    if (o.apaga != null) tl.to(p, { u: 0, duration: 0.3, ease: "none", onUpdate: ap }, o.apaga);
  };

  // ------------------------------------------------------------------ círculo feito à mão
  // O traço que rodeia a palavra-chave, como caneta: um pouco mais que uma volta, sem fechar certinho, levemente
  // inclinado. Na referência ("amadora", "Pullback.", "janela", "split text", "Salva"): desenha em uns 5 quadros (0,17 s)
  // e fica até a palavra sair. O elemento precisa ter offsetParent (o SVG vai nele).
  E.circular = function (tl, alvo, t0, o) {
    o = Object.assign({ cor: "#dcb2ff", traco: 4, folgaX: 24, folgaY: 14, voltas: 1.1, giro: -4, dur: 0.18, curva: "power2.out", semente: 5, some: null }, o || {});
    var e = el(alvo), pai = e.offsetParent || e.parentNode, r = E.semente(o.semente);
    var cx = e.offsetLeft + e.offsetWidth / 2, cy = e.offsetTop + e.offsetHeight / 2;
    var rx = e.offsetWidth / 2 + o.folgaX, ry = e.offsetHeight / 2 + o.folgaY;
    var a0 = Math.PI * (0.95 + 0.15 * r()), fase = r() * 6.28, N = 72, d = "";
    for (var i = 0; i <= N; i++) {
      var u = i / N, ang = a0 + 2 * Math.PI * o.voltas * u, k = 1 + 0.03 * Math.sin(2 * ang + fase) + 0.06 * u;
      d += (i ? " L " : "M ") + (cx + rx * k * Math.cos(ang)).toFixed(1) + " " + (cy + ry * k * Math.sin(ang)).toFixed(1);
    }
    var svg = svgEl("svg", { "class": "efe-circulo", "aria-hidden": "true", width: pai.offsetWidth || 1080, height: pai.offsetHeight || 1920 });
    svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;pointer-events:none;transform:rotate(" + o.giro + "deg);transform-origin:" + cx + "px " + cy + "px;";
    var p = svgEl("path", { d: d, fill: "none", stroke: o.cor, "stroke-width": o.traco, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
    pai.appendChild(svg);
    var Lc = p.getTotalLength();
    gsap.set(p, { strokeDasharray: Lc, strokeDashoffset: Lc });
    tl.to(p, { strokeDashoffset: 0, duration: o.dur, ease: E.curva(o.curva) }, t0);
    if (o.some != null) tl.to(svg, { opacity: 0, duration: 0.15, ease: "none" }, o.some);
    return svg;
  };

  // ------------------------------------------------------------------ respiro de cor
  // Uma tela lisa de cor entra entre as falas, com uma palavra ou nada, para marcar a frase importante. Medido num
  // vídeo de lista (43,8 s, 25 qps, oito telas de cor): a cena de antes borra por
  // 1 quadro, uma varredura de cor borrada assenta em 0,32 s (8 quadros) e a tela fica de 1,7 a 3,4 s (mediana 2,3 s);
  // a palavra entra uns 0,4 s depois e deriva devagar; a saída é corte seco de volta para a fala.
  // Use a cor e a fonte da marca (serifa fina sobre creme tem cara de I.A.).
  E.respiro = function (tl, tela, t0, o) {
    o = Object.assign({ cor: "#9233ed", varredura: ["#bb37a6", "#dcb2ff", "#6d22c4"], varre: 0.32, dur: 2.3, palavra: null, palavraEm: 0.4, deriva: [10, -26], antes: null, borraoAntes: 14 }, o || {});
    var e = el(tela);
    e.style.backgroundColor = o.cor;
    e.style.backgroundImage = "linear-gradient(112deg, " + o.varredura.join(", ") + ", " + o.cor + " 62%, " + o.cor + ")";
    e.style.backgroundSize = "340% 100%"; e.style.backgroundRepeat = "no-repeat";
    gsap.set(e, { opacity: 0, backgroundPosition: "0% 50%" });
    if (o.antes) {
      var an = el(o.antes);
      tl.fromTo(an, { filter: "blur(0px)" }, { filter: "blur(" + o.borraoAntes + "px)", duration: 1 / FPS, ease: "none", immediateRender: false }, t0 - 1 / FPS);
    }
    tl.set(e, { opacity: 1 }, t0);
    tl.fromTo(e, { backgroundPosition: "0% 50%" }, { backgroundPosition: "100% 50%", duration: o.varre, ease: "power2.out", immediateRender: false }, t0);
    if (o.palavra) {
      var w = el(o.palavra);
      gsap.set(w, { opacity: 0 });
      tl.fromTo(w, { opacity: 0, filter: "blur(10px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.25, ease: "power2.out", immediateRender: false }, t0 + o.palavraEm);
      tl.fromTo(w, { x: 0, y: 0 }, { x: o.deriva[0], y: o.deriva[1], duration: o.dur, ease: "none", immediateRender: false }, t0);
    }
    tl.set(e, { opacity: 0 }, t0 + o.dur);
    if (o.antes) tl.set(el(o.antes), { filter: "none" }, t0 + o.dur);
    return { fim: t0 + o.dur };
  };

  // ------------------------------------------------------------------ escada (troca de cena)
  // A assinatura da referência entre um termo e outro: os elementos saem para o lado um depois do outro, com rastro
  // horizontal forte, e os da cena nova entram do mesmo lado. Medido (8,27 a 8,57 s e nas outras trocas): cada
  // elemento sai em uns 5 quadros (0,17 s), com 0,04 s entre um e outro; o novo entra em 4 a 5 quadros.
  // Use em invólucros (o bloco escreve x e opacity).
  E.escada = function (tl, alvos, t0, o) {
    o = Object.assign({ modo: "sai", lado: "esq", dist: 240, dur: 0.18, passo: 0.04, borrao: 22, curvaSai: "power2.in", curvaEntra: "power3.out" }, o || {});
    var lista = els(alvos), s = o.lado === "esq" ? -1 : 1, sai = o.modo === "sai";
    lista.forEach(function (a, i) {
      var fb = o.borrao ? borraoDir([a]) : null, p = { u: 0 }, f = E.curva(sai ? o.curvaSai : o.curvaEntra);
      function ap() {
        var q = f(p.u), v = p.u > 0 && p.u < 1 ? derivada(f, p.u) : 0;
        if (sai) gsap.set(a, { x: s * o.dist * q, opacity: 1 - Math.pow(p.u, 3) });
        else gsap.set(a, { x: s * o.dist * (1 - q), opacity: Math.min(1, p.u * 3) });
        if (fb) fb.set(Math.min(o.borrao, o.borrao * v / 2), 0);
      }
      if (!sai) ap();
      tl.to(p, { u: 1, duration: o.dur, ease: "none", onUpdate: ap }, t0 + i * o.passo);
    });
  };

  // ------------------------------------------------------------------ som de cada bloco
  // Cada movimento tem o seu som. Medido na referência: 14 dos 17 acontecimentos fortes têm uma batida no som a até
  // 0,12 s, com atraso mediano de 0,007 s: o pico do som cai no pico do movimento. Os nomes são os sons sintetizados
  // do MotionMaker (scripts/sons.mjs lista); "quando" diz o instante que vai na tabela SONS.
  E.sons = {
    curva:        { som: "sopro-curto", quando: "meio do movimento (pico da velocidade)" },
    rastro:       { som: "sopro-curto", quando: "pico da velocidade" },
    pullback:     { som: "sopro", quando: "meio do recuo" },
    parallax:     { som: "sopro", quando: "entrada das camadas" },
    mergulho:     { som: "chicote", quando: "fim do mergulho, quando a cor toma a tela" },
    matchCut:     { som: "toque", quando: "no corte" },
    alinharOlhar: { som: "toque", quando: "no corte" },
    textoJanela:  { som: "brilho", quando: "quando a cena começa a correr" },
    wipe:         { som: "sopro", quando: "meio do empurrão" },
    glitch:       { som: "picote", quando: "início do glitch" },
    mascara:      { som: "toque", quando: "quando cada palavra começa a subir" },
    acende:       { som: "estalo", quando: "quando acende" },
    circular:     { som: "sopro-curto", quando: "começo do traço" },
    respiro:      { som: "sopro", quando: "na varredura" },
    escada:       { som: "sopro-curto", quando: "saída da cena" }
  };

  window.Efeitos = E;
})();
