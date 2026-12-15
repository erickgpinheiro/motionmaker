/*
  Biblioteca de acabamento do MotionMaker: o que um editor faz no After Effects para a edição parecer viva, feito no
  motor de render da composição (HTML e GSAP), sem plugin e sem serviço pago. Guia: referencias/biblioteca.md.

  Um arquivo só, sem dependência além do GSAP que a composição já carrega. Tudo é determinístico: ruído com semente,
  nada de Math.random, nada de relógio. Cada bloco recebe a linha do tempo pausada (tl) e tempos absolutos dela.

  Blocos (window.Acab):
    curvas ........ curvas de aceleração com nome e origem, registradas no GSAP ("acab-chegada-longa" etc.)
    wiggle ........ o wiggle(freq, amp, octaves, amp_mult) do After Effects, com ruído suave fractal
    tremor ........ câmera na mão: wiggle em posição, giro e zoom, num invólucro próprio
    impacto ....... tranco que morre (pancada, batida da música)
    mover ......... movimento com desfoque de movimento calculado pela velocidade real (o "Motion Blur" do AE)
    textoFoco ..... texto que entra do borrado ao nítido, letra a letra ou palavra a palavra
    brilho ........ Deep Glow: várias camadas de borrão somadas, com queda exponencial
    aberracao ..... aberração cromática (canais deslocados), em pico curto
    grao .......... grão de filme em ladrilhos com semente, trocados a cada quadro (o de pós no ffmpeg é melhor)
    luz ........... luz vazada (light leak): manchas quentes em modo tela, deriva lenta e clarão na transição
    boil .......... borda tremida quadro a quadro (Turbulent Displace com posterizeTime)
    turbulento .... distorção de transição (Turbulent Displace animado)
    eco ........... Echo: cópias atrasadas que somem
    transicao ..... zoom que atravessa, chicote (whip) e giro, com borrão no pico
    profundidade .. câmera com profundidade de campo: borrão por distância ao foco, foco que corre
    particulas .... poeira e estouro com semente
    saber ......... traço de luz que se desenha (Saber)
    colar ......... cola um elemento num rastreio medido (camera_encadeada.py, cabeca.json)
*/
(function () {
  "use strict";
  var A = {};
  var FPS = 30, BORRAO = true;
  A.fps = function (f) { FPS = f; return A; };
  // Com um render de várias amostras por quadro o borrão vem de verdade: desligue o borrão por elemento,
  // senão ele soma por cima. A.borraoPorElemento(false) vale para mover e para as transições.
  A.borraoPorElemento = function (v) { BORRAO = !!v; return A; };

  // ------------------------------------------------------------------ utilidades
  // Gerador com semente (mulberry32): o mesmo número sempre dá a mesma sequência.
  A.semente = function (s) {
    var a = (s >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  function hash(i, s) {
    var h = Math.imul((i | 0) ^ Math.imul(s | 0, 0x9E3779B1), 0x85EBCA6B);
    h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  // Ruído de gradiente 1D (Perlin), suave, em torno de -1 a 1. Nunca seno puro: seno repete e o olho percebe.
  A.ruido = function (x, s) {
    var i = Math.floor(x), f = x - i;
    var g0 = hash(i, s) * 2 - 1, g1 = hash(i + 1, s) * 2 - 1;
    var u = f * f * f * (f * (f * 6 - 15) + 10);
    return 2 * ((1 - u) * g0 * f + u * g1 * (f - 1));
  };
  // wiggle do After Effects: wiggle(freq, amp, octaves = 1, amp_mult = 0.5). Cada oitava dobra a frequência e
  // multiplica a amplitude por amp_mult. Sem normalizar, como no AE (pode passar um pouco de amp).
  A.wiggle = function (t, freq, amp, oitavas, multAmp, s) {
    oitavas = oitavas || 1; multAmp = multAmp == null ? 0.5 : multAmp;
    var v = 0, f = freq, a = amp;
    for (var k = 0; k < oitavas; k++) { v += a * A.ruido(t * f + 17.3 * k, (s || 1) * 131 + k * 7); f *= 2; a *= multAmp; }
    return v;
  };
  function el(x) { return typeof x === "string" ? document.querySelector(x) : x; }
  // aceita seletor, elemento, NodeList ou lista misturada de seletores e elementos
  function els(x) {
    if (typeof x === "string") return Array.prototype.slice.call(document.querySelectorAll(x));
    if (x && x.length != null && !x.nodeType) return Array.prototype.concat.apply([], Array.prototype.map.call(x, els));
    return x ? [x] : [];
  }
  var NS = "http://www.w3.org/2000/svg";
  var defsSvg = null, nId = 0;
  function defs() {
    if (defsSvg) return defsSvg;
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("width", "0"); s.setAttribute("height", "0"); s.setAttribute("aria-hidden", "true");
    s.style.position = "absolute"; s.style.left = "0"; s.style.top = "0";
    var d = document.createElementNS(NS, "defs"); s.appendChild(d);
    (document.getElementById("root") || document.body).appendChild(s);
    defsSvg = d; return d;
  }
  function novoId(p) { nId += 1; return "acab-" + p + "-" + nId; }
  function svgEl(tag, at, pai) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) e.setAttribute(k, at[k]);
    if (pai) pai.appendChild(e);
    return e;
  }
  // Uma tween "relógio": chama fn(tempo absoluto) a cada quadro entre ini e fim. É assim que o ruído anda com o
  // seek do HyperFrames (a ordem dos quadros não importa: o valor é função só do tempo).
  function relogio(tl, ini, fim, fn) {
    var p = { t: 0 };
    if (ini <= 0) fn(ini);   // só o que começa no quadro 0 ganha estado na montagem; o resto não pode vazar para antes
    tl.to(p, { t: 1, duration: Math.max(0.001, fim - ini), ease: "none", onUpdate: function () { fn(ini + p.t * (fim - ini)); } }, ini);
  }
  A.relogio = relogio;

  // ------------------------------------------------------------------ curvas
  // Bézier cúbica como no CSS e no gráfico de velocidade do AE: o primeiro par é a alça de saída do primeiro
  // quadro-chave, o segundo a alça de chegada do segundo. No AE, influência de saída a% e de chegada b% com
  // velocidade 0 nos dois = bezier(a/100, 0, 1 - b/100, 1).
  A.bezier = function (x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    function sx(t) { return ((ax * t + bx) * t + cx) * t; }
    function sy(t) { return ((ay * t + by) * t + cy) * t; }
    function dx(t) { return (3 * ax * t + 2 * bx) * t + cx; }
    function resolve(x) {
      var t = x, i, d;
      for (i = 0; i < 8; i++) { var e = sx(t) - x; if (Math.abs(e) < 1e-6) return t; d = dx(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      var lo = 0, hi = 1; t = x;
      for (i = 0; i < 40; i++) { var v = sx(t); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return t;
    }
    return function (p) { if (p <= 0) return 0; if (p >= 1) return 1; return sy(resolve(p)); };
  };
  // Caminho com vários trechos, no formato do CustomEase do GSAP ("M0,0 C... C..."), sem precisar do plugin.
  A.caminho = function (d) {
    var n = d.replace(/[MC]/g, " ").trim().split(/[\s,]+/).map(Number), seg = [];
    for (var i = 2; i + 5 < n.length; i += 6) seg.push([n[i - 2], n[i - 1], n[i], n[i + 1], n[i + 2], n[i + 3], n[i + 4], n[i + 5]]);
    function b(a, c1, c2, z, t) { var u = 1 - t; return u * u * u * a + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * z; }
    return function (p) {
      if (p <= 0) return 0; if (p >= 1) return 1;
      for (var k = 0; k < seg.length; k++) {
        var s = seg[k];
        if (p <= s[6] || k === seg.length - 1) {
          var lo = 0, hi = 1, t = 0.5;
          for (var j = 0; j < 40; j++) { t = (lo + hi) / 2; if (b(s[0], s[2], s[4], s[6], t) < p) lo = t; else hi = t; }
          return b(s[1], s[3], s[5], s[7], t);
        }
      }
      return 1;
    };
  };
  // Curvas com nome. "de" diz de onde vieram; "uso", onde caem bem. Assimétricas de propósito: a simétrica
  // (Easy Ease) é o que dá cara de I.A. quando vai em tudo.
  A.curvas = {
    "acab-easy-ease":       { f: A.bezier(0.333, 0, 0.667, 1), de: "Easy Ease do After Effects (F9): influência 33,33% dos dois lados", uso: "referência da versão seca; não use como padrão" },
    "acab-chegada-longa":   { f: A.bezier(0.25, 0, 0, 1), de: "AE com saída do 1º quadro-chave a 25% e chegada do 2º a 100% de influência; quase a 'standard' do Material 3 (0.2, 0, 0, 1)", uso: "entrada de texto e de cartão: arranca e pousa devagar" },
    "acab-desacelera":      { f: A.bezier(0.05, 0.7, 0.1, 1), de: "Material 3, emphasized decelerate", uso: "palavra que bate: já entra rápida e assenta" },
    "acab-acelera":         { f: A.bezier(0.3, 0, 0.8, 0.15), de: "Material 3, emphasized accelerate", uso: "saída: some ganhando velocidade" },
    "acab-enfatizada":      { f: A.caminho("M0,0 C0.05,0 0.133333,0.06 0.166666,0.4 C0.208333,0.82 0.25,1 1,1"), de: "Material 3, emphasized (dois trechos, o mesmo caminho do CustomEase)", uso: "mudança de enquadramento e de cena: começo contido, pico curto e chegada muito longa" },
    "acab-gaveta":          { f: A.bezier(0.32, 0.72, 0, 1), de: "folha do iOS (o valor que o Vaul e o Emil Kowalski usam)", uso: "cartão ou painel que sobe" },
    "acab-expo-saida":      { f: A.bezier(0.16, 1, 0.3, 1), de: "easeOutExpo (easings.net), o 'Expo Out' do Flow", uso: "zoom que pousa, número que cresce" },
    "acab-pancada":         { f: A.bezier(0.34, 1.56, 0.64, 1), de: "easeOutBack (easings.net), overshoot de 10%", uso: "número ou selo que pula e volta; no máximo um por cena" },
    "acab-chicote":         { f: null, de: "whip sweep do HyperFrames (motion-blur-streak): 0,12 s power3.in até 10%, 0,10 s linear até 75%, 0,35 s power4.out", uso: "chicote (whip pan) e câmera que corre para outra região" },
    // Medidas num explainer de produto feito por editor: 31 movimentos ajustados quadro a quadro. Entradas: circ.out
    // em 10 e expo.out em 5; saídas: circ.in e circ.inOut; câmera que desliza: circ.inOut e power3.inOut.
    "acab-circ-chegada":  { f: function (p) { return Math.sqrt(1 - (p - 1) * (p - 1)); }, de: "medido: circ.out (10 de 31 entradas; 9 a 26 quadros, mediana 15)", uso: "palavra, pílula, painel que entra freando" },
    "acab-circ-saida":    { f: function (p) { return 1 - Math.sqrt(1 - p * p); }, de: "medido: circ.in (zoom para trás e rolagem acelerando; 12 a 15 quadros)", uso: "saída que acelera para fora" },
    "acab-circ-camera":   { f: function (p) { return p < 0.5 ? (1 - Math.sqrt(1 - 4 * p * p)) / 2 : (Math.sqrt(1 - Math.pow(-2 * p + 2, 2)) + 1) / 2; }, de: "medido: circ.inOut (câmera desliza e zoom de saída; 13 a 46 quadros)", uso: "câmera que vai de um lugar a outro dentro da cena" },
    // Peso (0.3.0): o movimento de quem tem massa. Três trechos com tangente contínua nas emendas.
    "acab-peso":          { f: A.caminho("M0,0 C0.06,0 0.1,-0.045 0.16,-0.03 C0.24,-0.01 0.32,1.09 0.52,1.07 C0.68,1.055 0.8,1 1,1"), de: "antecipa 4% para trás nos primeiros 16%, dispara, passa 7% do ponto e volta devagar", uso: "o que já está na tela e muda de lugar ou de tamanho (S.salta); tampa que abre" },
    "acab-passa":         { f: A.caminho("M0,0 C0.1,0.45 0.3,1.1 0.5,1.08 C0.66,1.065 0.8,1 1,1"), de: "arranca forte, passa 8% do ponto e volta (sem antecipar: quem entra ainda não estava lá)", uso: "o que entra (S.chega), cartão que pousa no fim de um arco" }
  };
  A.curvas["acab-chicote"].f = function (p) {
    var T = 0.57, t = p * T;
    if (t <= 0.12) { var a = t / 0.12; return 0.1 * a * a * a; }
    if (t <= 0.22) return 0.1 + 0.65 * (t - 0.12) / 0.10;
    var c = (t - 0.22) / 0.35; return 0.75 + 0.25 * (1 - Math.pow(1 - c, 4));
  };
  A.curva = function (nome) {
    if (typeof nome === "function") return nome;
    if (A.curvas[nome]) return A.curvas[nome].f;
    return gsap.parseEase(nome);
  };
  A.registrarCurvas = function () {
    for (var k in A.curvas) gsap.registerEase(k, A.curvas[k].f);
    return A;
  };

  // ------------------------------------------------------------------ tremor de câmera
  // O "wiggle na câmera" do editor. Vai num invólucro só dele (o tremor escreve x, y, rotation e scale a cada
  // quadro; outra tween no mesmo elemento brigaria). Valores típicos em 1080 de largura:
  //   mão sutil (talking head): freq 1,2 a 2, amp 4 a 8 px, giro 0,2 a 0,5 grau, zoom 0,2 a 0,5%, 2 oitavas
  //   caminhando / energia: freq 2 a 3, amp 12 a 20 px, giro 0,6 a 1 grau
  //   escala de base 1,02 a 1,04 para não mostrar a borda
  //   quadrosPorSeg: 0 = suave; 8 a 12 = posterizeTime (passo de stop motion)
  A.tremor = function (tl, alvo, o) {
    o = Object.assign({ ini: 0, fim: 10, freq: 1.5, amp: 6, giro: 0.35, zoom: 0.003, oitavas: 2, multAmp: 0.5, semente: 1, escalaBase: 1.025, quadrosPorSeg: 0, forca: null }, o || {});
    var e = el(alvo);
    relogio(tl, o.ini, o.fim, function (t) {
      var tt = o.quadrosPorSeg ? Math.floor(t * o.quadrosPorSeg) / o.quadrosPorSeg : t;
      var k = o.forca ? o.forca(t) : 1;
      gsap.set(e, {
        x: k * A.wiggle(tt, o.freq, o.amp, o.oitavas, o.multAmp, o.semente),
        y: k * A.wiggle(tt, o.freq, o.amp, o.oitavas, o.multAmp, o.semente + 101),
        rotation: k * A.wiggle(tt, o.freq * 0.7, o.giro, o.oitavas, o.multAmp, o.semente + 202),
        scale: o.escalaBase * (1 + k * A.wiggle(tt, o.freq * 0.5, o.zoom, 1, 0.5, o.semente + 303))
      });
    });
  };
  // Tranco que morre: amp * e^(-decai*t) com ruído de alta frequência. Batida, pancada, número que bate.
  // Típico: amp 18 a 40 px, freq 14 a 22, decai 7 a 10, dur 0,4 a 0,6 s. Também num invólucro só dele.
  A.impacto = function (tl, alvo, t0, o) {
    o = Object.assign({ amp: 26, freq: 18, decai: 8, dur: 0.5, giro: 1.2, zoom: 0.03, semente: 7 }, o || {});
    var e = el(alvo);
    relogio(tl, t0, t0 + o.dur, function (t) {
      var u = Math.max(0, t - t0), k = Math.exp(-o.decai * u) * (u < o.dur ? 1 : 0);
      gsap.set(e, {
        x: k * A.wiggle(u, o.freq, o.amp, 2, 0.5, o.semente),
        y: k * A.wiggle(u, o.freq, o.amp, 2, 0.5, o.semente + 11),
        rotation: k * A.wiggle(u, o.freq * 0.6, o.giro, 1, 0.5, o.semente + 22),
        scale: 1 + k * o.zoom
      });
    });
  };

  // ------------------------------------------------------------------ desfoque de movimento por elemento
  // O "Motion Blur" do AE num elemento: o rastro é a velocidade vezes o tempo do obturador. Aqui a velocidade sai
  // da derivada da curva, então o borrão nasce com o movimento, chega ao máximo no pico de velocidade e some quando
  // ele para. Translação vira borrão no eixo do movimento; zoom e giro, borrão por igual (aproximação: o AE faz
  // radial). obturador: 180 é o padrão do AE (metade do quadro); 270 a 360 para transição exagerada.
  // Para o quadro inteiro (vídeo, câmera, tudo junto), o caminho fiel é o supersample (render com várias amostras por quadro).
  function filtroBorrao(e) {
    var id = novoId("mb");
    var f = svgEl("filter", { id: id, x: "-60%", y: "-60%", width: "220%", height: "220%", "color-interpolation-filters": "sRGB" }, defs());
    var g = svgEl("feGaussianBlur", { "in": "SourceGraphic", stdDeviation: "0 0" }, f);
    return { id: id, no: g };
  }
  A.mover = function (tl, alvo, de, para, t0, dur, o) {
    // imediato: o estado "de" vale desde o quadro 0, como num fromTo; false para elemento que já aparece antes de t0
    o = Object.assign({ curva: "acab-chegada-longa", obturador: 180, maximo: 60, ligado: true, imediato: true }, o || {});
    var e = el(alvo), f = A.curva(o.curva);
    var chaves = Object.keys(para), ini = {}, fim = {};
    chaves.forEach(function (k) { ini[k] = de[k] != null ? de[k] : gsap.getProperty(e, k); fim[k] = para[k]; });
    var larg = e.offsetWidth || 400, alt = e.offsetHeight || 200;
    var fb = (o.ligado && BORRAO) ? filtroBorrao(e) : null;
    if (fb) e.style.filter = "url(#" + fb.id + ")";
    var p = { v: 0 }, h = 0.004, frac = o.obturador / 360;
    function aplica() {
      var q = p.v, s = {};
      var y = f(q);
      chaves.forEach(function (k) { var a = ini[k], b = fim[k]; s[k] = (typeof a === "number" && typeof b === "number") ? a + (b - a) * y : (q < 1 ? a : b); });
      gsap.set(e, s);
      if (!fb) return;
      var d = (f(Math.min(1, q + h)) - f(Math.max(0, q - h))) / (Math.min(1, q + h) - Math.max(0, q - h));
      var porQuadro = d / (dur * FPS) * frac;   // fração do caminho andada com o obturador aberto
      function delta(k) { return (typeof ini[k] === "number" && typeof fim[k] === "number") ? Math.abs(fim[k] - ini[k]) : 0; }
      var lx = delta("x") * porQuadro, ly = delta("y") * porQuadro;
      var sc = gsap.getProperty(e, "scale") || 1;
      var lz = delta("scale") * porQuadro * 0.5 * Math.max(larg, alt) * sc;
      var lr = delta("rotation") * Math.PI / 180 * porQuadro * 0.5 * Math.max(larg, alt) * sc;
      var iso = Math.hypot(lz, lr) * 0.35;
      var sx = Math.min(o.maximo, Math.hypot(lx * 0.35, iso)), sy = Math.min(o.maximo, Math.hypot(ly * 0.35, iso));
      if (q <= 0 || q >= 1) { sx = 0; sy = 0; }
      fb.no.setAttribute("stdDeviation", sx.toFixed(2) + " " + sy.toFixed(2));
    }
    if (o.imediato) aplica();
    tl.to(p, { v: 1, duration: dur, ease: "none", onUpdate: aplica, onComplete: aplica, onReverseComplete: aplica }, t0);
  };

  // ------------------------------------------------------------------ texto do borrado ao nítido
  // Entrada de foco: a opacidade chega rápido (primeiros 40%), o borrão demora (curva longa) e a escala pousa.
  // É a assimetria que lê como lente. Valores: desfoque 14 a 24 px, escala 1,08 a 1,2, y 16 a 30 px,
  // 0,35 a 0,6 s por letra, passo de 0,025 a 0,045 s entre letras (palavra: 0,06 a 0,12 s).
  // Os filhos do texto (um <span id> de destaque, uma cor) são mantidos: cada um é dividido por dentro, então o
  // destaque continua achável pelo id depois da entrada.
  A.dividir = function (alvo, por) {
    var e = el(alvo);
    if (e.dataset.acabDividido) return Array.prototype.slice.call(e.querySelectorAll(".acab-p"));
    var partes = [];
    function pedacos(txt, pai) {
      // Letra a letra: as letras de cada palavra ficam dentro de um invólucro que não quebra, senão a linha
      // quebra no meio da palavra ("vi / ra").
      txt.split(/(\s+)/).forEach(function (c) {
        if (/^\s+$/.test(c)) { pai.appendChild(document.createTextNode(c)); return; }
        if (c === "") return;
        if (por === "palavra") {
          var s = document.createElement("span");
          s.className = "acab-p"; s.textContent = c; s.style.display = "inline-block"; s.style.whiteSpace = "pre";
          pai.appendChild(s); partes.push(s); return;
        }
        var w = document.createElement("span");
        w.className = "acab-palavra"; w.style.display = "inline-block"; w.style.whiteSpace = "nowrap";
        Array.from(c).forEach(function (l) {
          var s = document.createElement("span");
          s.className = "acab-p"; s.textContent = l; s.style.display = "inline-block"; s.style.whiteSpace = "pre";
          w.appendChild(s); partes.push(s);
        });
        pai.appendChild(w);
      });
    }
    function percorrer(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (f) {
        if (f.nodeType === 3) { var frag = document.createDocumentFragment(); pedacos(f.textContent, frag); no.replaceChild(frag, f); }
        else if (f.nodeType === 1 && f.tagName !== "BR" && f.tagName !== "svg") percorrer(f);
      });
    }
    percorrer(e);
    e.dataset.acabDividido = "1";
    return partes;
  };
  A.textoFoco = function (tl, alvo, t0, o) {
    o = Object.assign({ por: "letra", desfoque: 18, escala: 1.14, y: 22, x: 0, espaco: 0, dur: 0.48, passo: 0.035, curva: "acab-chegada-longa", ordem: "normal", semente: 3 }, o || {});
    var partes = A.dividir(alvo, o.por), n = partes.length, r = A.semente(o.semente);
    var ordem = partes.map(function (_, i) { return i; });
    if (o.ordem === "centro") ordem.sort(function (a, b) { return Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2); });
    if (o.ordem === "acaso") ordem = ordem.map(function (i) { return [r(), i]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
    gsap.set(partes, { opacity: 0 });
    ordem.forEach(function (i, k) {
      var t = t0 + k * o.passo, s = partes[i];
      tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: o.dur * 0.4, ease: "power1.out", immediateRender: false }, t);
      tl.fromTo(s, { filter: "blur(" + o.desfoque + "px)", scale: o.escala, y: o.y, x: o.x },
        { filter: "blur(0px)", scale: 1, y: 0, x: 0, duration: o.dur, ease: A.curva(o.curva), immediateRender: false }, t);
    });
    if (o.espaco) tl.fromTo(el(alvo), { letterSpacing: o.espaco + "em" }, { letterSpacing: "0em", duration: o.dur + n * o.passo, ease: A.curva(o.curva), immediateRender: false }, t0);
    return partes;
  };
  // Pulso na palavra dita: sobe rápido e volta devagar (a ênfase que o editor põe com dois quadros-chave de escala).
  // Típico: escala 1,05 a 1,1, sobe em 0,07 s, volta em 0,25 a 0,35 s; numa palavra por frase, na sílaba forte.
  A.pulso = function (tl, alvo, t0, o) {
    o = Object.assign({ escala: 1.07, sobe: 0.07, volta: 0.3, y: -6 }, o || {});
    tl.to(alvo, { scale: o.escala, y: o.y, duration: o.sobe, ease: "power2.out" }, t0);
    tl.to(alvo, { scale: 1, y: 0, duration: o.volta, ease: A.curva("acab-chegada-longa") }, t0 + o.sobe);
  };

  // Versão seca, para comparar: só opacidade e y com curva simétrica.
  A.textoSeco = function (tl, alvo, t0, o) {
    o = Object.assign({ por: "letra", y: 22, dur: 0.48, passo: 0.035 }, o || {});
    var partes = A.dividir(alvo, o.por);
    gsap.set(partes, { opacity: 0 });
    partes.forEach(function (s, k) {
      tl.fromTo(s, { opacity: 0, y: o.y }, { opacity: 1, y: 0, duration: o.dur, ease: "acab-easy-ease", immediateRender: false }, t0 + k * o.passo);
    });
    return partes;
  };

  // ------------------------------------------------------------------ brilho (Deep Glow)
  // O Deep Glow soma várias passadas de borrão com raio que dobra e peso que cai (queda exponencial, "física").
  // Aqui: cópias do elemento atrás dele, cada uma com blur(raio * 2^i) e peso exposicao * queda^i, em modo tela.
  // Com moderação: raio 20 a 60 px em 1080, exposição 0,3 a 0,8, 3 a 4 camadas, numa palavra por cena.
  // Dourado sobre preto e brilho em tudo é cara de I.A.
  A.brilho = function (alvo, o) {
    o = Object.assign({ raio: 24, exposicao: 0.6, camadas: 4, queda: 0.55, cor: null, modo: "screen" }, o || {});
    var e = el(alvo), pai = e.parentNode;
    var caixa = document.createElement("div");
    caixa.className = "acab-brilho"; caixa.setAttribute("aria-hidden", "true");
    caixa.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:" + o.modo + ";";
    for (var i = 0; i < o.camadas; i++) {
      var c = e.cloneNode(true);
      c.removeAttribute("id"); c.querySelectorAll("[id]").forEach(function (x) { x.removeAttribute("id"); });
      c.classList.add("acab-brilho-copia");
      var r = o.raio * Math.pow(2, i), w = Math.min(1, o.exposicao * Math.pow(o.queda, i));
      c.style.filter = "blur(" + r.toFixed(1) + "px)" + (o.cor ? " drop-shadow(0 0 0 " + o.cor + ")" : "");
      if (o.cor) c.style.color = o.cor;
      c.style.opacity = w.toFixed(3);
      c.style.textShadow = "none";
      caixa.appendChild(c);
    }
    // a caixa entra antes do elemento: o brilho fica atrás e o miolo continua nítido
    var envolto = document.createElement("div");
    envolto.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;";
    envolto.appendChild(caixa);
    pai.insertBefore(envolto, e);
    return {
      caixa: caixa,
      // copia as tweens de transformação e opacidade do elemento: chame depois de animar o elemento
      seguir: function (tl, t0, t1) {
        relogio(tl, t0, t1, function () {
          var s = { x: gsap.getProperty(e, "x"), y: gsap.getProperty(e, "y"), scale: gsap.getProperty(e, "scale"), rotation: gsap.getProperty(e, "rotation") };
          var op = parseFloat(getComputedStyle(e).opacity);
          Array.prototype.forEach.call(caixa.children, function (c) { gsap.set(c, s); });
          caixa.style.opacity = op;
        });
      },
      anima: function (tl, t0, de, para, dur, curva) {
        tl.fromTo(caixa, { opacity: de }, { opacity: para, duration: dur || 0.4, ease: A.curva(curva || "acab-chegada-longa"), immediateRender: false }, t0);
      }
    };
  };

  // ------------------------------------------------------------------ aberração cromática
  // Canais deslocados: vermelho para um lado, azul para o outro, verde parado. No editor: 1 a 3 px no constante,
  // 6 a 14 px em pico de 2 a 6 quadros na transição ou no impacto. Radial de lente (bordas mais que o centro) fica
  // no pós (pós no ffmpeg).
  A.aberracao = function (alvo, o) {
    o = Object.assign({ px: 0, angulo: 0 }, o || {});
    var id = novoId("ca"), d = defs();
    var f = svgEl("filter", { id: id, x: "-10%", y: "-10%", width: "120%", height: "120%", "color-interpolation-filters": "sRGB" }, d);
    svgEl("feColorMatrix", { "in": "SourceGraphic", type: "matrix", values: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "r" }, f);
    svgEl("feColorMatrix", { "in": "SourceGraphic", type: "matrix", values: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "g" }, f);
    svgEl("feColorMatrix", { "in": "SourceGraphic", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0", result: "b" }, f);
    var or = svgEl("feOffset", { "in": "r", dx: "0", dy: "0", result: "r2" }, f);
    var ob = svgEl("feOffset", { "in": "b", dx: "0", dy: "0", result: "b2" }, f);
    svgEl("feBlend", { "in": "r2", in2: "g", mode: "screen", result: "rg" }, f);
    svgEl("feBlend", { "in": "rg", in2: "b2", mode: "screen" }, f);
    var alvos = els(alvo);
    var api = {
      id: id,
      px: function (v) {
        var a = o.angulo * Math.PI / 180, dx = (v * Math.cos(a)).toFixed(2), dy = (v * Math.sin(a)).toFixed(2);
        or.setAttribute("dx", dx); or.setAttribute("dy", dy); ob.setAttribute("dx", -dx); ob.setAttribute("dy", -dy);
        alvos.forEach(function (x) { x.style.filter = Math.abs(v) < 0.05 ? "none" : "url(#" + id + ")"; });
      },
      // pico: sobe em 1/3 do tempo, desce no resto (assimétrico, como um tranco)
      pico: function (tl, t0, o2) {
        o2 = Object.assign({ px: 10, dur: 0.2 }, o2 || {});
        var p = { v: 0 };
        tl.to(p, { v: o2.px, duration: o2.dur / 3, ease: "power2.out", onUpdate: function () { api.px(p.v); } }, t0);
        tl.to(p, { v: 0, duration: o2.dur * 2 / 3, ease: "power2.in", onUpdate: function () { api.px(p.v); } }, t0 + o2.dur / 3);
      }
    };
    api.px(o.px);
    return api;
  };

  // ------------------------------------------------------------------ grão
  // Ladrilhos de ruído com semente, trocados a cada quadro, em modo sobrepor. Serve para a prévia e para render
  // sem pós. O grão de pós no ffmpeg é melhor: muda com o brilho e não pesa no navegador.
  // Típico: opacidade 0,06 a 0,14, tamanho 1,3 a 2 px.
  A.grao = function (tl, o) {
    o = Object.assign({ ini: 0, fim: 10, opacidade: 0.1, tamanho: 1.5, ladrilhos: 6, lado: 256, semente: 9, pai: "#root", modo: "overlay" }, o || {});
    var r = A.semente(o.semente), urls = [];
    var cv = document.createElement("canvas"); cv.width = o.lado; cv.height = o.lado;
    var cx = cv.getContext("2d");
    for (var k = 0; k < o.ladrilhos; k++) {
      var img = cx.createImageData(o.lado, o.lado);
      for (var i = 0; i < img.data.length; i += 4) {
        var g = (r() + r() + r() - 1.5) * 2;   // quase gaussiano
        var v = Math.max(0, Math.min(255, 128 + g * 70));
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      cx.putImageData(img, 0, 0); urls.push(cv.toDataURL("image/png"));
    }
    var camada = document.createElement("div");
    camada.className = "acab-grao"; camada.setAttribute("aria-hidden", "true");
    var tam = Math.round(o.lado * o.tamanho);
    camada.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:" + o.modo + ";opacity:" + o.opacidade + ";background-size:" + tam + "px " + tam + "px;";
    el(o.pai).appendChild(camada);
    relogio(tl, o.ini, o.fim, function (t) {
      var q = Math.floor(t * FPS + 1e-6), h1 = hash(q, o.semente), h2 = hash(q, o.semente + 1), h3 = hash(q, o.semente + 2);
      camada.style.backgroundImage = "url(" + urls[Math.floor(h1 * urls.length)] + ")";
      camada.style.backgroundPosition = Math.floor(h2 * tam) + "px " + Math.floor(h3 * tam) + "px";
    });
    return camada;
  };

  // Textura parada (papel, cartão impresso): um ladrilho de ruído fixo, em modo multiplicar (fundo claro) ou
  // sobrepor (fundo escuro). Cartão liso de cor chapada é cara de I.A.; com textura e a câmera andando, ele vive.
  // Típico: opacidade 0,05 a 0,12, tamanho 1,5 a 2,5.
  A.textura = function (pai, o) {
    o = Object.assign({ opacidade: 0.08, tamanho: 2, lado: 256, semente: 17, modo: "multiply", contraste: 70 }, o || {});
    var r = A.semente(o.semente), cv = document.createElement("canvas"); cv.width = cv.height = o.lado;
    var cx = cv.getContext("2d"), img = cx.createImageData(o.lado, o.lado);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = Math.max(0, Math.min(255, 160 + (r() + r() + r() - 1.5) * o.contraste));
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    var c = document.createElement("div"), tam = Math.round(o.lado * o.tamanho);
    c.className = "acab-textura"; c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:" + o.modo + ";opacity:" + o.opacidade + ";background-image:url(" + cv.toDataURL("image/png") + ");background-size:" + tam + "px " + tam + "px;";
    var p = el(pai); p.insertBefore(c, p.firstChild);
    return c;
  };

  // ------------------------------------------------------------------ luz vazada (light leak)
  // No editor: filmagem de vazamento de luz em Screen ou Add, 30 a 70% de opacidade, entrando na transição.
  // Aqui: duas ou três manchas quentes (radial), em modo tela, que derivam com ruído. "base" é a luz que fica
  // (0 a 0,12); "clarao" é o pico na transição (0,35 a 0,6, sobe em 0,1 s e cai em 0,4 a 0,7 s).
  A.luz = function (tl, o) {
    o = Object.assign({ ini: 0, fim: 10, base: 0.06, cores: ["rgba(255,150,60,0.95)", "rgba(255,90,70,0.7)", "rgba(255,210,140,0.8)"], semente: 4, pai: "#root", lado: "dir", deriva: 0.25 }, o || {});
    var camada = document.createElement("div");
    camada.className = "acab-luz"; camada.setAttribute("aria-hidden", "true");
    camada.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen;opacity:" + o.base + ";";
    var raiz = document.getElementById("root"), W = (raiz && raiz.offsetWidth) || 1080, H = (raiz && raiz.offsetHeight) || 1920, manchas = [];
    var pos = o.lado === "esq" ? [[-0.15, 0.2], [0.05, 0.62], [-0.05, 0.95]] : [[1.15, 0.2], [0.95, 0.62], [1.05, 0.95]];
    o.cores.forEach(function (c, i) {
      var m = document.createElement("div"), r = [900, 700, 1100][i % 3];
      m.style.cssText = "position:absolute;left:" + (pos[i % 3][0] * W - r / 2) + "px;top:" + (pos[i % 3][1] * H - r / 2) + "px;width:" + r + "px;height:" + r + "px;border-radius:50%;background:radial-gradient(circle at 50% 50%, " + c + " 0%, rgba(0,0,0,0) 68%);";
      camada.appendChild(m); manchas.push(m);
    });
    el(o.pai).appendChild(camada);
    relogio(tl, o.ini, o.fim, function (t) {
      manchas.forEach(function (m, i) {
        gsap.set(m, { x: A.wiggle(t, o.deriva, 140, 2, 0.5, o.semente + i * 9), y: A.wiggle(t, o.deriva, 220, 2, 0.5, o.semente + i * 9 + 3), scale: 1 + 0.15 * A.ruido(t * o.deriva, o.semente + i) });
      });
    });
    return {
      camada: camada,
      clarao: function (tl2, t0, o2) {
        o2 = Object.assign({ pico: 0.5, sobe: 0.1, desce: 0.55 }, o2 || {});
        tl2.to(camada, { opacity: o2.pico, duration: o2.sobe, ease: "power2.out" }, t0);
        tl2.to(camada, { opacity: o.base, duration: o2.desce, ease: "power2.in" }, t0 + o2.sobe);
      }
    };
  };

  // ------------------------------------------------------------------ boil e Turbulent Displace
  // Boil: a borda treme como desenho à mão. No AE: Turbulent Displace com Evolution andando e posterizeTime(8 a 12).
  // Aqui: feTurbulence + feDisplacementMap, com a semente trocando "nos dois" (12 por segundo). Valores: escala 2 a 6
  // (sutil) ou 8 a 14 (rabisco), frequência 0,02 a 0,05.
  function filtroTurb(o) {
    var id = novoId("tb");
    var f = svgEl("filter", { id: id, x: "-10%", y: "-10%", width: "120%", height: "120%" }, defs());
    var tu = svgEl("feTurbulence", { type: o.tipo || "fractalNoise", baseFrequency: String(o.freq), numOctaves: String(o.oitavas || 2), seed: String(o.semente || 1), result: "n" }, f);
    var dm = svgEl("feDisplacementMap", { "in": "SourceGraphic", in2: "n", scale: String(o.escala), xChannelSelector: "R", yChannelSelector: "G" }, f);
    return { id: id, tu: tu, dm: dm };
  }
  A.boil = function (tl, alvo, o) {
    o = Object.assign({ ini: 0, fim: 10, escala: 4, freq: 0.035, oitavas: 2, quadrosPorSeg: 12, semente: 1 }, o || {});
    var ft = filtroTurb(o);
    els(alvo).forEach(function (x) { x.style.filter = "url(#" + ft.id + ")"; });
    relogio(tl, o.ini, o.fim, function (t) { ft.tu.setAttribute("seed", String(o.semente + Math.floor(t * o.quadrosPorSeg + 1e-6))); });
    return ft;
  };
  // Turbulent Displace de transição: a imagem derrete e volta. Pico 60 a 200, freq 0,006 a 0,015, 0,3 a 0,6 s.
  A.turbulento = function (tl, alvo, t0, o) {
    o = Object.assign({ pico: 120, freq: 0.01, dur: 0.45, oitavas: 2, semente: 5, escala: 0 }, o || {});
    var ft = filtroTurb(o), alvos = els(alvo), p = { v: 0 };
    function ap() { ft.dm.setAttribute("scale", p.v.toFixed(2)); ft.tu.setAttribute("seed", String(o.semente + Math.floor(p.v / 12))); alvos.forEach(function (x) { x.style.filter = p.v < 0.2 ? "none" : "url(#" + ft.id + ")"; }); }
    ap();
    tl.to(p, { v: o.pico, duration: o.dur * 0.45, ease: "power2.in", onUpdate: ap }, t0);
    tl.to(p, { v: 0, duration: o.dur * 0.55, ease: "power3.out", onUpdate: ap }, t0 + o.dur * 0.45);
    return ft;
  };

  // ------------------------------------------------------------------ Echo
  // Cópias que repetem a animação atrasada e somem. No AE: Echo Time -1 a -2 quadros, 6 a 12 ecos, intensidade
  // inicial 0,6 a 1, decay 0,5 a 0,8, operador "Composite in Back". anima(elemento, atraso) cria as tweens.
  A.eco = function (tl, alvo, anima, o) {
    o = Object.assign({ ecos: 6, passo: 1 / 30, inicial: 0.6, decai: 0.7 }, o || {});
    var e = el(alvo), copias = [];
    for (var k = o.ecos; k >= 1; k--) {
      var c = e.cloneNode(true); c.removeAttribute("id"); c.setAttribute("aria-hidden", "true");
      c.classList.add("acab-eco"); c.style.opacity = "0";
      e.parentNode.insertBefore(c, e);
      copias.push([c, k]);
    }
    anima(e, 0, 1);
    copias.forEach(function (ck) { anima(ck[0], ck[1] * o.passo, o.inicial * Math.pow(o.decai, ck[1] - 1)); });
    return copias.map(function (c) { return c[0]; });
  };

  // ------------------------------------------------------------------ transições com borrão
  // Duração típica de 6 a 12 quadros (0,2 a 0,4 s). O borrão vai no eixo do movimento, chega ao pico no meio e some.
  // Os dois lados (saindo e entrando) andam na mesma direção: é isso que esconde o corte.
  // Com o supersample ligado no pós, use borrao: 0.4 (o resto vem do obturador de verdade).
  A.transicao = {};
  function borraoXY(alvos) {
    var fb = filtroBorrao();
    els(alvos).forEach(function (x) { x.style.filter = "url(#" + fb.id + ")"; });
    return fb;
  }
  function envelope(tl, fb, t0, dur, picoX, picoY, alvos) {
    if (!BORRAO) { if (alvos) els(alvos).forEach(function (x) { x.style.filter = "none"; }); return; }
    var p = { v: 0 };
    function ap() {
      fb.no.setAttribute("stdDeviation", (picoX * p.v).toFixed(2) + " " + (picoY * p.v).toFixed(2));
      if (alvos) els(alvos).forEach(function (x) { x.style.filter = p.v < 0.01 ? "none" : "url(#" + fb.id + ")"; });
    }
    ap();
    tl.to(p, { v: 1, duration: dur / 2, ease: "power2.in", onUpdate: ap }, t0);
    tl.to(p, { v: 0, duration: dur / 2, ease: "power2.out", onUpdate: ap }, t0 + dur / 2);
  }
  // Chicote (whip pan): a cena sai para um lado e a próxima entra do outro, com borrão horizontal forte no meio.
  A.transicao.chicote = function (tl, saindo, entrando, t0, o) {
    o = Object.assign({ dur: 0.34, direcao: "esq", largura: 1080, borrao: 1, curva: "acab-enfatizada" }, o || {});
    var s = o.direcao === "esq" ? -1 : 1, f = A.curva(o.curva);
    tl.fromTo(saindo, { x: 0 }, { x: s * o.largura, duration: o.dur, ease: f, immediateRender: false }, t0);
    if (entrando) tl.fromTo(entrando, { x: -s * o.largura }, { x: 0, duration: o.dur, ease: f, immediateRender: false }, t0);
    if (o.borrao) { var alvos = entrando ? [el(saindo), el(entrando)] : [el(saindo)]; envelope(tl, borraoXY(alvos), t0, o.dur, 42 * o.borrao, 0, alvos); }
  };
  // Zoom que atravessa: a cena cresce para dentro da câmera e a próxima entra já grande e pousa no lugar. O corte
  // cai no pico do borrão, onde o olho não lê a direção. escalaEntra abaixo de 1 deixa borda preta em volta da cena
  // que entra (rodada 2 da prova, 11/12/2026): use 1,4 a 1,8.
  A.transicao.zoom = function (tl, saindo, entrando, t0, o) {
    o = Object.assign({ dur: 0.4, escalaSai: 3.2, escalaEntra: 1.6, borrao: 1, sumir: true }, o || {});
    var meio = t0 + o.dur * 0.5;
    tl.fromTo(saindo, { scale: 1 }, { scale: o.escalaSai, duration: o.dur * 0.5, ease: "acab-acelera", immediateRender: false }, t0);
    if (o.sumir) tl.to(saindo, { opacity: 0, duration: 0.05, ease: "none" }, meio - 0.05);
    if (entrando) {
      // Na linha do tempo, nunca gsap.set: a cena que entra pode ser uma que já apareceu (a 1, no laço), e um
      // gsap.set aqui a apagaria desde o quadro 0.
      tl.set(entrando, { opacity: 0 }, t0);
      tl.set(entrando, { opacity: 1 }, meio - 0.034);
      tl.fromTo(entrando, { scale: o.escalaEntra }, { scale: 1, duration: o.dur * 0.75, ease: "acab-expo-saida", immediateRender: false }, meio - 0.034);
    }
    if (o.borrao) {
      var fs = borraoXY(saindo); envelope(tl, fs, t0, o.dur * 0.5 * 2, 18 * o.borrao, 18 * o.borrao, saindo);
      if (entrando) { var fe = borraoXY(entrando); envelope(tl, fe, meio - o.dur * 0.5, o.dur * 0.5 * 2, 16 * o.borrao, 16 * o.borrao, entrando); }
    }
  };
  // Giro: a cena gira e cresce saindo; a próxima vem do giro contrário. A escala tem de cobrir os cantos do quadro
  // girado: num quadro em pé (1080x1920) girado de a graus, escala >= cos(a) + 1,78 * sen(a): 15 graus pedem 1,43,
  // 25 graus pedem 1,66. "escala" null calcula sozinho. No AE o Motion Tile espelha as bordas; no CSS não há espelho.
  A.transicao.giro = function (tl, saindo, entrando, t0, o) {
    o = Object.assign({ dur: 0.38, graus: 50, escala: null, borrao: 1, proporcao: 1920 / 1080 }, o || {});
    if (!o.escala) { var a = Math.abs(o.graus / 2) * Math.PI / 180; o.escala = Math.cos(a) + o.proporcao * Math.sin(a) + 0.03; }
    var meio = t0 + o.dur / 2;
    tl.fromTo(saindo, { rotation: 0, scale: 1 }, { rotation: o.graus / 2, scale: o.escala, duration: o.dur / 2, ease: "power3.in", immediateRender: false }, t0);
    tl.to(saindo, { opacity: 0, duration: 0.034, ease: "none" }, meio - 0.034);
    if (entrando) {
      // Na linha do tempo, nunca gsap.set: a cena que entra pode ser uma que já apareceu (a 1, no laço), e um
      // gsap.set aqui a apagaria desde o quadro 0.
      tl.set(entrando, { opacity: 0 }, t0);
      tl.set(entrando, { opacity: 1 }, meio - 0.034);
      tl.fromTo(entrando, { rotation: -o.graus / 2, scale: o.escala }, { rotation: 0, scale: 1, duration: o.dur / 2 + 0.25, ease: "acab-expo-saida", immediateRender: false }, meio - 0.034);
    }
    if (o.borrao) {
      var alvos = entrando ? [el(saindo), el(entrando)] : [el(saindo)];
      envelope(tl, borraoXY(alvos), t0, o.dur + 0.1, 14 * o.borrao, 14 * o.borrao, alvos);
    }
  };

  // ------------------------------------------------------------------ profundidade de campo
  // Câmera 3D com Depth of Field: cada camada tem uma distância (data-z, em px da câmera); o borrão é a abertura
  // vezes a distância ao foco. Foco que corre (rack focus): mude o foco no tempo. Abertura típica 0,02 a 0,06
  // px de borrão por px de distância; teto de 24 px.
  A.profundidade = function (tl, camadas, o) {
    o = Object.assign({ ini: 0, fim: 10, foco: 0, abertura: 0.03, teto: 24, focoEm: null }, o || {});
    var cs = els(camadas);
    relogio(tl, o.ini, o.fim, function (t) {
      var f = o.focoEm ? o.focoEm(t) : o.foco;
      cs.forEach(function (c) { var z = parseFloat(c.dataset.z || 0), b = Math.min(o.teto, Math.abs(z - f) * o.abertura); c.style.filter = b < 0.15 ? "none" : "blur(" + b.toFixed(2) + "px)"; });
    });
  };

  // ------------------------------------------------------------------ partículas
  // Poeira: 20 a 60 grãos, 1 a 4 px, opacidade 0,2 a 0,5, deriva lenta com ruído. Estouro: 60 a 200 em 0,1 s,
  // velocidade 300 a 900 px/s, arrasto e gravidade, vida 0,4 a 0,9 s. Sempre com semente.
  A.particulas = function (tl, pai, o) {
    o = Object.assign({ tipo: "poeira", n: 40, ini: 0, fim: 10, x: 540, y: 960, w: 1080, h: 1920, cor: "#FFF4E6", tam: [1.5, 4], opac: [0.2, 0.5], semente: 21, vel: [300, 900], vida: [0.45, 0.9], gravidade: 900, arrasto: 2.6 }, o || {});
    var r = A.semente(o.semente), caixa = el(pai), ps = [];
    for (var i = 0; i < o.n; i++) {
      var d = document.createElement("div"), tam = o.tam[0] + r() * (o.tam[1] - o.tam[0]);
      d.className = "acab-particula"; d.setAttribute("aria-hidden", "true");
      d.style.cssText = "position:absolute;left:0;top:0;width:" + tam + "px;height:" + tam + "px;border-radius:50%;background:" + o.cor + ";opacity:0;";
      caixa.appendChild(d);
      var a = r() * Math.PI * 2, v = o.vel[0] + r() * (o.vel[1] - o.vel[0]);
      ps.push({ el: d, x0: o.tipo === "poeira" ? o.x - o.w / 2 + r() * o.w : o.x, y0: o.tipo === "poeira" ? o.y - o.h / 2 + r() * o.h : o.y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v, op: o.opac[0] + r() * (o.opac[1] - o.opac[0]), vida: o.vida[0] + r() * (o.vida[1] - o.vida[0]), s: i, atraso: o.tipo === "poeira" ? 0 : r() * 0.08 });
    }
    relogio(tl, o.ini, o.fim, function (t) {
      var u = t - o.ini;
      ps.forEach(function (p) {
        if (o.tipo === "poeira") {
          var x = p.x0 + A.wiggle(u, 0.15, 60, 2, 0.5, p.s), y = p.y0 + A.wiggle(u, 0.15, 60, 2, 0.5, p.s + 500) - u * 12;
          var fade = Math.min(1, u / 0.6, (o.fim - t) / 0.6);
          gsap.set(p.el, { x: x, y: y, opacity: p.op * Math.max(0, fade) * (0.7 + 0.3 * A.ruido(u * 0.8, p.s)) });
        } else {
          var w = Math.max(0, u - p.atraso), k = o.arrasto, e = (1 - Math.exp(-k * w)) / k;
          var xx = p.x0 + p.vx * e, yy = p.y0 + p.vy * e + 0.5 * o.gravidade * w * w * 0.35;
          var vivo = w > 0 && w < p.vida ? 1 - w / p.vida : 0;
          gsap.set(p.el, { x: xx, y: yy, opacity: p.op * vivo * 2, scale: 0.6 + vivo * 0.6 });
        }
      });
    });
    return ps.map(function (p) { return p.el; });
  };

  // ------------------------------------------------------------------ Saber (traço de luz)
  // Núcleo claro fino e brilho colorido em camadas; desenha pelo traço (stroke-dashoffset) e cintila de leve.
  // No Saber: Core Size 10 a 30%, Glow Intensity 30 a 60%, Glow Spread 0,2 a 0,5 (valores de uso, sem fonte
  // oficial). Aqui: núcleo 3 a 5 px, brilho em 3 camadas de 8, 20 e 48 px.
  A.saber = function (tl, svg, d, t0, o) {
    o = Object.assign({ cor: "#7DB1FD", nucleo: 4, camadas: [8, 20, 48], dur: 0.6, curva: "acab-chegada-longa", cintila: 0.12, fim: null, semente: 13 }, o || {});
    var s = el(svg), grupo = svgEl("g", {}, s), caminhos = [];
    o.camadas.slice().reverse().forEach(function (w, i) {
      var id = novoId("sb"), f = svgEl("filter", { id: id, x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs());
      svgEl("feGaussianBlur", { stdDeviation: String(w / 2.5) }, f);
      var p = svgEl("path", { d: d, fill: "none", stroke: o.cor, "stroke-width": String(w * 0.6), "stroke-linecap": "round", filter: "url(#" + id + ")", opacity: String(0.55 - i * 0.1) }, grupo);
      caminhos.push(p);
    });
    caminhos.push(svgEl("path", { d: d, fill: "none", stroke: "#FFFFFF", "stroke-width": String(o.nucleo), "stroke-linecap": "round" }, grupo));
    var L = caminhos[0].getTotalLength();
    caminhos.forEach(function (p) { p.setAttribute("stroke-dasharray", L); p.setAttribute("stroke-dashoffset", L); });
    var q = { v: L };
    tl.to(q, { v: 0, duration: o.dur, ease: A.curva(o.curva), onUpdate: function () { caminhos.forEach(function (p) { p.setAttribute("stroke-dashoffset", q.v); }); } }, t0);
    if (o.cintila) relogio(tl, t0, o.fim || t0 + o.dur + 2, function (t) { grupo.setAttribute("opacity", (1 - o.cintila / 2 + o.cintila / 2 * A.ruido(t * 9, o.semente)).toFixed(3)); });
    return grupo;
  };

  // ------------------------------------------------------------------ colar num rastreio
  // O 3D Camera Tracker do AE cola texto na cena. Aqui o rastreio vem de fora (uma lista de posições por instante,
  // medida num vídeo) e cada quadro vira um set.
  // pontos: [[t, x, y, escala, giro], ...] em px da tela; o elemento é posto com o centro no ponto.
  A.colar = function (tl, alvo, pontos, o) {
    o = Object.assign({ dx: 0, dy: 0 }, o || {});
    var e = el(alvo), ini = pontos[0][0], fim = pontos[pontos.length - 1][0];
    function em(t) {
      var i = 0; while (i < pontos.length - 2 && pontos[i + 1][0] <= t) i++;
      var a = pontos[i], b = pontos[i + 1] || a, u = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 0;
      return a.map(function (v, k) { return v + ((b[k] == null ? v : b[k]) - v) * u; });
    }
    relogio(tl, ini, fim, function (t) {
      var p = em(t);
      gsap.set(e, { x: p[1] + o.dx, y: p[2] + o.dy, scale: p[3] == null ? 1 : p[3], rotation: p[4] || 0, xPercent: -50, yPercent: -50 });
    });
  };

  window.Acab = A;
})();
