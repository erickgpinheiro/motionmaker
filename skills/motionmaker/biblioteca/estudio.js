/*
  Estúdio do MotionMaker: os gestos de um editor de motion em chamadas curtas, por cima do acabamento.js (window.Acab)
  e do efeitos.js (window.Efeitos). Guia completo: referencias/biblioteca.md.

  Tudo recebe tempos absolutos da linha do tempo (segundos) e é determinístico. Uso:

    var S = Estudio.iniciar({ fps: 30 });          // cria a linha do tempo pausada (S.tl) e registra as curvas
    S.cenas(["#c1", "#c2", "#c3"]);                 // só a primeira cena aparece no começo
    S.esconder(["#t1", "#t2"]);                     // o que entra depois começa escondido (uma vez, no começo)
    S.deriva("#c1-in", 0, 3.2);                     // câmera sempre andando dentro da cena
    S.entra("#t1", 0.3, "foco");                    // texto que entra
    S.troca("#c1", "#c2", 3.0, "zoom");             // troca de cena com borrão
    S.fim();                                        // registra a linha do tempo (sempre no fim)
*/
(function () {
  "use strict";
  var S = {}, A, E, tl;

  function el(x) { return typeof x === "string" ? document.querySelector(x) : x; }
  function cssVar(n, padrao) {
    var v = getComputedStyle(document.getElementById("root") || document.documentElement).getPropertyValue(n).trim();
    return v || padrao;
  }
  S.cor = function (nome) { return cssVar("--" + nome, "#888888"); };

  S.iniciar = function (o) {
    o = Object.assign({ fps: 30, id: null }, o || {});
    A = window.Acab.fps(o.fps).registrarCurvas();
    E = window.Efeitos ? window.Efeitos.fps(o.fps).registrarCurvas() : null;
    var R = document.getElementById("root");
    S.W = R.offsetWidth; S.H = R.offsetHeight; S.fps = o.fps;
    S.id = o.id || R.getAttribute("data-composition-id") || "main";
    S.k = Math.min(S.W, S.H) / 1080;                 // escala dos valores medidos em 1080
    S.A = A; S.E = E;
    S.tl = tl = gsap.timeline({ paused: true });
    return S;
  };

  // O que entra depois começa escondido. Chame uma vez, antes de montar a linha do tempo.
  S.esconder = function (sels) { gsap.set(sels, { opacity: 0 }); };
  S.mostrar = function (sel, t) { tl.set(sel, { opacity: 1 }, t); };

  // ------------------------------------------------------------------ câmera
  // Deriva lenta: a cena nunca fica parada. escala 1,03 a 1,07 por cena; x e y em px (pequenos).
  S.deriva = function (sel, ini, fim, o) {
    o = Object.assign({ de: 1, escala: 1.05, x: 0, y: -12, giro: 0, curva: "sine.inOut" }, o || {});
    tl.fromTo(sel, { scale: o.de, x: 0, y: 0, rotation: 0 }, { scale: o.escala, x: o.x * S.k, y: o.y * S.k, rotation: o.giro, duration: Math.max(0.1, fim - ini), ease: o.curva, immediateRender: ini <= 0 }, ini);
  };
  // Câmera na mão no invólucro #tremor. forca 0,4 (calmo) a 1 (energia).
  S.tremor = function (ini, fim, forca) {
    forca = forca == null ? 0.6 : forca;
    A.tremor(tl, "#tremor", { ini: ini, fim: fim, freq: 1.3, amp: 7 * forca * S.k, giro: 0.35 * forca, zoom: 0.004, escalaBase: 1.03, semente: 5 });
  };
  // Tranco curto (pancada, palavra que bate) no invólucro #camT.
  S.impacto = function (t, forca) {
    forca = forca == null ? 1 : forca;
    A.impacto(tl, "#camT", t, { amp: 22 * forca * S.k, freq: 18, decai: 8, dur: 0.5, giro: 1 * forca, zoom: 0.025 * forca });
  };
  // Empurrão curto no #cam (ênfase): no máximo um por frase.
  S.empurrao = function (t, o) {
    o = Object.assign({ escala: 1.08, dur: 0.45, volta: null, origem: "50% 45%" }, o || {});
    gsap.set("#cam", { transformOrigin: o.origem });
    tl.to("#cam", { scale: o.escala, duration: o.dur, ease: "acab-expo-saida" }, t);
    if (o.volta) tl.to("#cam", { scale: 1, duration: 0.5, ease: "acab-chegada-longa" }, o.volta);
  };

  // ------------------------------------------------------------------ texto
  // jeito: "foco" (letra a letra, do borrado ao nítido), "palavra" (palavra a palavra), "bate" (cai com peso e o
  // quadro dá um tranco), "sobe" (linha que se desenha e a frase sobe de trás dela), "maquina" (digitado).
  S.entra = function (sel, t, jeito, o) {
    jeito = jeito || "foco"; o = o || {};
    var e = el(sel);
    tl.set(e, { opacity: 1 }, t);
    if (jeito === "foco") return A.textoFoco(tl, e, t, Object.assign({ por: "letra", dur: 0.5, passo: 0.03, desfoque: 18 * S.k, escala: 1.14, y: 24 * S.k }, o));
    if (jeito === "palavra") return A.textoFoco(tl, e, t, Object.assign({ por: "palavra", dur: 0.45, passo: 0.09, desfoque: 14 * S.k, escala: 1.08, y: 20 * S.k }, o));
    if (jeito === "bate") {
      A.mover(tl, e, { y: (o.dy || -220) * S.k, scale: o.s || 1.3 }, { y: 0, scale: 1 }, t, o.dur || 0.3, { curva: "acab-desacelera", obturador: 180 });
      if (o.tranco !== false) S.impacto(t + (o.dur || 0.3) * 0.85, o.forca || 0.8);
      return;
    }
    if (jeito === "sobe") {
      if (!E) throw new Error("estudio.js: o jeito 'sobe' precisa do efeitos.js na página");
      return E.mascara(tl, e, t, Object.assign({ cor: S.cor("destaque"), espessura: Math.round(5 * S.k), atrasoTexto: 0.3 }, o));
    }
    if (jeito === "maquina") {
      var partes = A.dividir(e, "letra"), passo = o.passo || 0.045;
      gsap.set(partes, { opacity: 0 });
      partes.forEach(function (p, i) { tl.set(p, { opacity: 1 }, t + i * passo); });
      return partes;
    }
    throw new Error("estudio.js: jeito de entrada desconhecido: " + jeito);
  };
  // Palavra por palavra em tempos dados (lista de inícios, em segundos).
  S.palavras = function (sel, tempos, o) {
    tl.set(sel, { opacity: 1 }, tempos[0]);
    if (E) return E.splitText(tl, sel, tempos, o);
    var partes = A.dividir(sel, "palavra"); gsap.set(partes, { opacity: 0 });
    partes.forEach(function (p, i) { tl.fromTo(p, { opacity: 0, y: -30 * S.k }, { opacity: 1, y: 0, duration: 0.17, ease: "power3.out", immediateRender: false }, tempos[i] || tempos[tempos.length - 1]); });
  };
  // jeito: "acelera" (sobe, borra e some ganhando velocidade) ou "escada" (lista de elementos saindo para o lado).
  S.sai = function (sel, t, jeito, o) {
    jeito = jeito || "acelera"; o = o || {};
    if (jeito === "escada" && E) return E.escada(tl, sel, t, Object.assign({ modo: "sai", dist: 240 * S.k }, o));
    tl.to(sel, { opacity: 0, y: (o.y || -34) * S.k, filter: "blur(" + Math.round(14 * S.k) + "px)", duration: o.dur || 0.22, ease: "acab-acelera" }, t);
  };
  S.pulso = function (sel, t, o) { A.pulso(tl, sel, t, o); };
  S.brilho = function (sel, ini, o) {
    var b = A.brilho(sel, Object.assign({ raio: 16 * S.k, exposicao: 0.5, camadas: 4, queda: 0.55 }, o || {}));
    gsap.set(b.caixa || b, { opacity: 0 });
    tl.to(b.caixa || b, { opacity: 1, duration: 0.35, ease: "power2.out" }, ini);
    return b;
  };
  S.circular = function (sel, t, o) { if (E) return E.circular(tl, sel, t, Object.assign({ cor: S.cor("destaque") }, o || {})); };

  // ------------------------------------------------------------------ objetos
  // Cartão ou painel que sobe freando, com borrão pela velocidade.
  S.pousa = function (sel, t, o) {
    o = Object.assign({ y: 110, x: 0, escala: 0.94, giro: 0, dur: 0.55, curva: "acab-circ-chegada" }, o || {});
    tl.fromTo(sel, { opacity: 0 }, { opacity: 1, duration: o.dur * 0.35, ease: "power1.out", immediateRender: false }, t);
    A.mover(tl, sel, { y: o.y * S.k, x: o.x * S.k, scale: o.escala, rotation: o.giro }, { y: 0, x: 0, scale: 1, rotation: 0 }, t, o.dur, { curva: o.curva, obturador: 180, imediato: false });
  };
  // Vários elementos em cascata (lista, cartões, ícones). passo entre um e outro.
  S.cascata = function (sels, t, o) {
    o = Object.assign({ passo: 0.14 }, o || {});
    var lista = typeof sels === "string" ? Array.prototype.slice.call(document.querySelectorAll(sels)) : sels;
    lista.forEach(function (x, i) { S.pousa(x, t + i * o.passo, o); });
    return lista.map(function (_, i) { return +(t + i * o.passo).toFixed(3); });   // os instantes, para a tabela SONS
  };
  // Número que conta. formato pt-BR por padrão; prefixo ("R$ "), sufixo ("%"), casas decimais.
  S.conta = function (sel, t, o) {
    o = Object.assign({ de: 0, ate: 100, dur: 1.2, casas: 0, prefixo: "", sufixo: "", local: "pt-BR", curva: "acab-expo-saida" }, o || {});
    var e = el(sel), p = { v: o.de };
    function escreve() { e.textContent = o.prefixo + p.v.toLocaleString(o.local, { minimumFractionDigits: o.casas, maximumFractionDigits: o.casas }) + o.sufixo; }
    escreve();
    tl.set(e, { opacity: 1 }, t);
    tl.to(p, { v: o.ate, duration: o.dur, ease: o.curva, onUpdate: escreve, onComplete: escreve, onReverseComplete: escreve }, t);
  };
  // Traço de SVG que se desenha (ícone, sublinhado, seta). sel: path, line, polyline, circle ou um <svg> inteiro.
  S.desenha = function (sel, t, o) {
    o = Object.assign({ dur: 0.6, curva: "acab-chegada-longa", passo: 0.05 }, o || {});
    var raiz = el(sel), formas = raiz.matches && raiz.matches("path,line,polyline,polygon,circle,rect,ellipse") ? [raiz] : Array.prototype.slice.call(raiz.querySelectorAll("path,line,polyline,polygon,circle,rect,ellipse"));
    tl.set(raiz, { opacity: 1 }, t);
    formas.forEach(function (f, i) {
      var L = f.getTotalLength ? f.getTotalLength() : 1000;
      gsap.set(f, { strokeDasharray: L, strokeDashoffset: L });
      tl.to(f, { strokeDashoffset: 0, duration: o.dur, ease: o.curva }, t + i * o.passo);
    });
  };
  // Barra que cresce (gráfico). A barra precisa de display block e largura real.
  S.barra = function (sel, t, o) {
    o = Object.assign({ dur: 0.8, eixo: "x", curva: "acab-expo-saida" }, o || {});
    var prop = o.eixo === "x" ? "scaleX" : "scaleY", de = {}, para = {};
    de[prop] = 0; para[prop] = 1; para.duration = o.dur; para.ease = o.curva; para.immediateRender = false;
    gsap.set(sel, { transformOrigin: o.eixo === "x" ? "0% 50%" : "50% 100%" });
    gsap.set(sel, de);
    tl.set(sel, { opacity: 1 }, t);
    tl.fromTo(sel, de, para, t);
  };
  // Cursor que anda e clica. pontos: [[t, x, y, clica], ...] em px da cena. Devolve os instantes de clique.
  S.cursor = function (pai, pontos, o) {
    o = Object.assign({ cor: "#FFFFFF", borda: "#111111", tam: 54 }, o || {});
    var p = el(pai), c = document.createElement("div");
    c.className = "est-cursor"; c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:absolute;left:0;top:0;width:" + o.tam * S.k + "px;height:" + o.tam * S.k + "px;pointer-events:none;z-index:50;";
    c.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M4 2.5 L4 19 L8.6 14.8 L11.6 21.4 L14.4 20.2 L11.4 13.7 L17.6 13.4 Z" fill="' + o.cor + '" stroke="' + o.borda + '" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    var anel = document.createElement("div");
    anel.style.cssText = "position:absolute;left:" + (-o.tam * 0.55 * S.k) + "px;top:" + (-o.tam * 0.55 * S.k) + "px;width:" + o.tam * 1.1 * S.k + "px;height:" + o.tam * 1.1 * S.k + "px;border-radius:50%;border:" + 3 * S.k + "px solid " + S.cor("destaque") + ";opacity:0;";
    c.appendChild(anel); p.appendChild(c);
    gsap.set(c, { x: pontos[0][1], y: pontos[0][2], opacity: 0 });
    tl.to(c, { opacity: 1, duration: 0.15 }, pontos[0][0]);
    var cliques = [];
    for (var i = 1; i < pontos.length; i++) {
      var a = pontos[i - 1], b = pontos[i], d = Math.max(0.2, b[0] - a[0]);
      A.mover(tl, c, { x: a[1], y: a[2] }, { x: b[1], y: b[2] }, a[0], d * 0.85, { curva: "acab-circ-camera", obturador: 120, imediato: false });
      if (b[3]) {
        cliques.push(b[0]);
        tl.to(c, { scale: 0.86, duration: 0.06, ease: "power2.out" }, b[0]);
        tl.to(c, { scale: 1, duration: 0.18, ease: "power2.out" }, b[0] + 0.06);
        tl.fromTo(anel, { scale: 0.4, opacity: 0.9 }, { scale: 1.6, opacity: 0, duration: 0.45, ease: "power2.out", immediateRender: false }, b[0]);
      }
    }
    return cliques;
  };
  // Botão ou pílula que acende (borda e halo na cor de destaque).
  S.acende = function (sel, t, o) { if (E) return E.acende(tl, sel, t, Object.assign({ cor: S.cor("destaque") }, o || {})); };

  // ------------------------------------------------------------------ trocas de cena
  // As cenas são camadas de tela cheia (div.cena#c1, #c2...), uma em cima da outra. S.cenas esconde todas menos a
  // primeira; cada troca mostra a que entra e esconde a que sai. Cada cena tem dois invólucros: #cN (a troca mexe
  // nele) e #cN-in (a deriva mexe nele). Assim as duas animações nunca brigam pela mesma propriedade.
  S.cenas = function (lista) { gsap.set(lista.slice(1), { opacity: 0 }); gsap.set(lista[0], { opacity: 1 }); };
  // tipo: "zoom" (atravessa), "chicote" (whip), "giro", "empurra" (uma empurra a outra), "corte" (seco),
  // "glitch". Varie: a mesma troca três vezes seguidas tem cara de I.A. Devolve o instante do pico (para o som).
  S.troca = function (saindo, entrando, t, tipo, o) {
    tipo = tipo || "zoom"; o = o || {};
    var fim = t, pico = t;
    if (tipo === "zoom") { var dz = o.dur || 0.4; A.transicao.zoom(tl, saindo, entrando, t, Object.assign({ dur: dz }, o)); fim = t + dz; pico = t + dz / 2; }
    else if (tipo === "chicote") { var dc = o.dur || 0.34; tl.set(entrando, { opacity: 1 }, t); A.transicao.chicote(tl, saindo, entrando, t, Object.assign({ dur: dc, largura: S.W }, o)); fim = t + dc; pico = t + dc * 0.42; }
    else if (tipo === "giro") { var dg = o.dur || 0.38; A.transicao.giro(tl, saindo, entrando, t, Object.assign({ dur: dg, proporcao: Math.max(S.W, S.H) / Math.min(S.W, S.H) }, o)); fim = t + dg + 0.25; pico = t + dg / 2; }
    else if (tipo === "empurra") { var de = o.dur || 0.5; tl.set(entrando, { opacity: 1 }, t); if (E) E.wipe(tl, saindo, entrando, t, Object.assign({ modo: "empurra", distancia: S.W, largura: S.W, dur: de, linha: S.cor("destaque") }, o)); fim = t + de; pico = t + de / 2; }
    else if (tipo === "glitch") { tl.set(entrando, { opacity: 1 }, t); if (E) E.glitch(tl, saindo, t, Object.assign({ troca: { el: entrando, t: t + 0.5 }, cores: [S.cor("destaque"), S.cor("tinta")] }, o)); fim = t + (o.dur || 1.1); pico = t; }
    else if (tipo === "corte") { tl.set(entrando, { opacity: 1 }, t); }
    else throw new Error("estudio.js: troca desconhecida: " + tipo);
    tl.set(saindo, { opacity: 0 }, fim + 0.001);
    return pico;
  };
  // Tela de cor lisa entre ideias, com uma frase só. tela: elemento de tela cheia; palavra: o texto dentro dela.
  S.respiro = function (tela, t, o) {
    o = o || {};
    var d = S.cor("destaque"), ap = S.cor("apoio");
    if (!E) throw new Error("estudio.js: respiro precisa do efeitos.js");
    return E.respiro(tl, tela, t, Object.assign({ cor: d, varredura: [ap, d, ap], dur: 1.8 }, o));
  };

  // ------------------------------------------------------------------ luz e textura
  // Luz vazada nas cores da marca, bem baixa, com clarão nas viradas: var l = S.luz(0, 15); l.clarao(S.tl, 3.0).
  S.luz = function (ini, fim, o) {
    var d = S.cor("destaque"), ap = S.cor("apoio");
    function rgba(h, a) { var c = h.replace("#", ""); if (c.length === 3) c = c.split("").map(function (x) { return x + x; }).join(""); var n = parseInt(c.slice(0, 6), 16); return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; }
    return A.luz(tl, Object.assign({ ini: ini, fim: fim, base: 0.05, cores: [rgba(d, 0.9), rgba(ap, 0.6), rgba(d, 0.7)], pai: "#luzes" }, o || {}));
  };
  S.grao = function (ini, fim, opacidade) { return A.grao(tl, { ini: ini, fim: fim, opacidade: opacidade == null ? 0.07 : opacidade, pai: "#root" }); };
  S.textura = function (sel, o) {
    var claro = (function () { var c = getComputedStyle(el(sel)).backgroundColor.match(/\d+/g); return c && (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) > 150; })();
    return A.textura(sel, Object.assign({ opacidade: claro ? 0.1 : 0.12, modo: claro ? "multiply" : "overlay" }, o || {}));
  };

  // Registra a linha do tempo. Sempre a última chamada.
  S.fim = function () {
    window.__timelines[S.id] = tl;
    if (window.__hfForceTimelineRebind) window.__hfForceTimelineRebind();
    return tl;
  };

  window.Estudio = S;
})();
