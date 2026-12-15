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
    S.DUR = o.dur || parseFloat(R.getAttribute("data-duration")) || 15;
    S.ULT = (Math.ceil(S.DUR * S.fps - 1e-6) - 1) / S.fps;   // o instante do último quadro (depois dele vem o quadro 0)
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
  // Cursor que anda e clica. pontos: [[t, x, y, clica], ...] em px da cena. Devolve os instantes de clique; o
  // elemento do cursor vem em .el. o.sai: o instante em que ele some (sem isso, fica até a cena sair).
  S.cursor = function (pai, pontos, o) {
    o = Object.assign({ cor: "#FFFFFF", borda: "#111111", tam: 54, sai: null }, o || {});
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
    if (o.sai != null) tl.to(c, { opacity: 0, duration: 0.15 }, o.sai);
    cliques.el = c;
    return cliques;
  };
  // Botão ou pílula que acende (borda e halo na cor de destaque).
  S.acende = function (sel, t, o) { if (E) return E.acende(tl, sel, t, Object.assign({ cor: S.cor("destaque") }, o || {})); };

  // ------------------------------------------------------------------ trocas de cena
  // As cenas são camadas de tela cheia (div.cena#c1, #c2...), uma em cima da outra. S.cenas esconde todas menos a
  // primeira; cada troca mostra a que entra e esconde a que sai. Cada cena tem dois invólucros: #cN (a troca mexe
  // nele) e #cN-in (a deriva mexe nele). Assim as duas animações nunca brigam pela mesma propriedade.
  S.cenas = function (lista) { if (lista.length > 1) gsap.set(lista.slice(1), { opacity: 0 }); gsap.set(lista[0], { opacity: 1 }); };
  // tipo: "zoom" (atravessa), "chicote" (whip), "giro", "empurra" (uma empurra a outra), "corte" (seco),
  // "glitch". Varie: a mesma troca três vezes seguidas tem cara de I.A. Devolve o instante do pico (para o som).
  S.troca = function (saindo, entrando, t, tipo, o) {
    tipo = tipo || "zoom"; o = o || {};
    var fim = t, pico = t;
    // A cena que entra pode já ter saído antes (voltar à cena 1 é o laço): a troca de saída deixou nela x, escala ou
    // giro. Zera aqui, no instante da troca, nunca na montagem.
    tl.set(entrando, { x: 0, y: 0, rotation: 0, scale: 1 }, t);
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

  // ================================================================== 0.3.0: peso, laço e o gesto de guardar
  // Posição de repouso (sem transformações) do centro de um elemento, medida até o ancestral "ate" (padrão #root).
  function centro(x, ate) {
    var e = el(x), r = ate ? el(ate) : document.getElementById("root"), cx = e.offsetWidth / 2, cy = e.offsetHeight / 2, p = e;
    while (p && p !== r) { cx += p.offsetLeft; cy += p.offsetTop; p = p.offsetParent; }
    return [cx, cy];
  }
  S.centro = centro;
  function lista(sels) { return typeof sels === "string" ? Array.prototype.slice.call(document.querySelectorAll(sels)) : (Array.isArray(sels) ? sels.map(el) : [el(sels)]); }

  // ------------------------------------------------------------------ peso
  // Entrada com peso: arranca, passa um pouco do ponto e volta, com borrão no pico. É a entrada padrão de cartão,
  // selo, ícone e mensagem. de: de onde vem (y e escala; x para quem vem do lado).
  S.chega = function (sel, t, o) {
    o = Object.assign({ dur: 0.42, curva: "acab-passa", obturador: 200 }, o || {});
    var de = Object.assign({ y: 60, scale: 0.9 }, o.de || {}), para = {}, d = {};
    Object.keys(de).forEach(function (k) { d[k] = (k === "x" || k === "y") ? de[k] * S.k : de[k]; para[k] = k === "scale" ? 1 : 0; });
    Object.assign(para, o.para || {});
    gsap.set(sel, { opacity: 0 });
    tl.fromTo(sel, { opacity: 0 }, { opacity: 1, duration: Math.min(0.14, o.dur * 0.35), ease: "power1.out", immediateRender: false }, t);
    A.mover(tl, sel, d, para, t, o.dur, { curva: o.curva, obturador: o.obturador, imediato: false });
    return t + o.dur;
  };
  // O que já está na tela muda de lugar ou de tamanho com antecipação (recua um pouco antes de ir) e passa do ponto.
  S.salta = function (sel, t, para, o) {
    o = o || {};
    tl.to(sel, Object.assign({ duration: o.dur || 0.5, ease: o.curva || "acab-peso" }, para), t);
    return t + (o.dur || 0.5);
  };
  // Arco: x anda em linha suave; y sobe freando e cai acelerando; escala e giro assentam no fim. Para objeto que é
  // jogado de um lugar para outro (sai da pasta, volta para ela). de e para: { x, y, s, r } em px de transformação
  // (0 é o lugar de repouso do elemento). altura: quanto o alto do arco passa acima do ponto mais alto.
  S.arco = function (sel, t, dur, de, para, o) {
    o = Object.assign({ altura: 140 }, o || {});
    var topo = Math.min(de.y, para.y) - o.altura * S.k, cresce = (para.s || 1) > (de.s || 1);
    tl.fromTo(sel, { x: de.x }, { x: para.x, duration: dur, ease: "power1.inOut", immediateRender: false }, t);
    tl.fromTo(sel, { y: de.y }, { y: topo, duration: dur * 0.45, ease: "power2.out", immediateRender: false }, t);
    tl.to(sel, { y: para.y, duration: dur * 0.55, ease: "power2.in" }, t + dur * 0.45);
    tl.fromTo(sel, { scale: de.s == null ? 1 : de.s, rotation: de.r || 0 }, { scale: para.s == null ? 1 : para.s, rotation: para.r || 0, duration: dur, ease: cresce ? "back.out(1.4)" : "power2.in", immediateRender: false }, t);
    return t + dur;
  };
  // Nada fica parado: o grupo sobe e cresce devagar, em linha reta, enquanto está na tela.
  S.respira = function (sel, ini, fim, o) {
    o = Object.assign({ escala: 1.04, y: -14 }, o || {});
    tl.fromTo(sel, { scale: 1, y: 0 }, { scale: o.escala, y: o.y * S.k, duration: Math.max(0.1, fim - ini), ease: "none", immediateRender: false }, ini);
  };
  // Chicote entre itens da mesma cena (um exemplo dá lugar ao outro): 0,32 s, borrão horizontal forte. Devolve o pico.
  S.chicote = function (de, para, t, o) {
    o = o || {};
    tl.set(para, { opacity: 1 }, t);
    A.transicao.chicote(tl, de, para, t, Object.assign({ dur: 0.32, direcao: "esq", largura: S.W, curva: "acab-chicote" }, o));
    tl.set(de, { opacity: 0 }, t + (o.dur || 0.32) + 0.02);
    return t + (o.dur || 0.32) * 0.42;
  };
  // Título que se digita a ~48 letras por segundo, cada letra acendendo de 0,25 a 1. Linhas: filhos com a classe
  // "linha" (começam 0,1 s uma depois da outra); o.linhas = [t1, t2] faz uma linha esperar (o cartão de baixo sair).
  S.digita = function (sel, t, o) {
    o = Object.assign({ ritmo: 48, de: 0.25 }, o || {});
    var e = el(sel), linhas = Array.prototype.slice.call(e.querySelectorAll(".linha")), fim = t;
    if (!linhas.length) linhas = [e];
    tl.set(e, { opacity: 1 }, t);
    linhas.forEach(function (ln, li) {
      var partes = A.dividir(ln, "letra"), t0 = (o.linhas && o.linhas[li] != null) ? o.linhas[li] : t + 0.04 + li * 0.1;
      gsap.set(partes, { opacity: 0 });
      partes.forEach(function (p, i) {
        var ti = t0 + i / o.ritmo;
        tl.fromTo(p, { opacity: o.de }, { opacity: 1, duration: 0.16, ease: "power1.out", immediateRender: false }, ti);
        fim = Math.max(fim, ti + 0.16);
      });
    });
    return +fim.toFixed(3);
  };

  // ------------------------------------------------------------------ brilho para o olho
  // Anel que abre e some, com brilhinhos de quatro pontas em volta: marca a chegada de algo importante (um por gesto).
  // alvo: seletor (o anel nasce no centro dele, dentro do mesmo pai) ou [x, y] em px do o.pai (padrão #root).
  var nAnel = 0;
  S.anel = function (t, alvo, o) {
    o = Object.assign({ tam: 300, dur: 0.56, brilhos: 5, cor: S.cor("destaque"), dy: 0 }, o || {});
    var pai, xy;
    if (Array.isArray(alvo)) { pai = el(o.pai || "#root"); xy = alvo; }
    else { var a = el(alvo); pai = el(o.pai || a.offsetParent || "#root"); xy = centro(a, pai); }
    var x = xy[0], y = xy[1] + o.dy * S.k, T = o.tam * S.k;
    var r = document.createElement("div"); nAnel++;
    r.setAttribute("aria-hidden", "true"); r.className = "est-anel";
    r.style.cssText = "position:absolute;left:" + (x - T / 2) + "px;top:" + (y - T / 2) + "px;width:" + T + "px;height:" + T + "px;border-radius:50%;border:" + Math.max(2, 5 * S.k) + "px solid " + o.cor + ";pointer-events:none;opacity:0;";
    pai.appendChild(r);
    tl.fromTo(r, { scale: 0.15, opacity: 0.95 }, { scale: 1, duration: o.dur, ease: "power2.out", immediateRender: false }, t);
    tl.to(r, { opacity: 0, duration: o.dur * 0.55, ease: "power1.in" }, t + o.dur * 0.45);
    for (var i = 0; i < o.brilhos; i++) {
      var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), q = nAnel * 31 + i * 17, tb = (0.45 + (q % 10) / 18) * 44 * S.k;
      s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
      s.style.cssText = "position:absolute;left:" + (x - tb / 2) + "px;top:" + (y - tb / 2) + "px;width:" + tb + "px;height:" + tb + "px;pointer-events:none;opacity:0;overflow:visible;";
      s.innerHTML = '<path d="M12 1.5l2 8.5 8.5 2-8.5 2-2 8.5-2-8.5-8.5-2 8.5-2z" fill="' + (o.corBrilho || o.cor) + '"/>';
      pai.appendChild(s);
      var ang = (i / o.brilhos) * Math.PI * 2 + (nAnel % 7) * 0.37, r0 = T * 0.35, r1 = T * (0.55 + 0.12 * ((q * 7) % 10) / 10);
      tl.fromTo(s, { x: Math.cos(ang) * r0, y: Math.sin(ang) * r0, scale: 0.2, rotation: 0 }, { x: Math.cos(ang) * r1, y: Math.sin(ang) * r1, scale: 1, rotation: 45, duration: 0.6, ease: "power2.out", immediateRender: false }, t + 0.02);
      tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.08, immediateRender: false }, t + 0.02);
      tl.to(s, { opacity: 0, duration: 0.3, ease: "power1.in" }, t + 0.32);
    }
    return t;
  };
  // Um ponto de luz quente atrás do objeto da vez: anda com peso de um para o outro e pulsa em ciclos inteiros do
  // vídeo (no último quadro está como no primeiro). pontos: [[t, alvo], ...] ou [[t, x, y], ...] em px do pai.
  // pai: a camada atrás dos cartões (por exemplo "#c1-in", antes deles no HTML). Um ponto de luz por vídeo.
  S.foco = function (pai, pontos, o) {
    o = Object.assign({ tam: 760, cor: S.cor("destaque"), forca: 0.42, dur: 0.5 }, o || {});
    var p = el(pai), f = document.createElement("div"), T = o.tam * S.k;
    f.className = "est-foco"; f.setAttribute("aria-hidden", "true");
    f.style.cssText = "position:absolute;left:" + (-T / 2) + "px;top:" + (-T / 2) + "px;width:" + T + "px;height:" + T + "px;border-radius:50%;pointer-events:none;mix-blend-mode:screen;" +
      "background:radial-gradient(closest-side, color-mix(in srgb, " + o.cor + " " + Math.round(o.forca * 100) + "%, transparent) 0%, color-mix(in srgb, " + o.cor + " " + Math.round(o.forca * 40) + "%, transparent) 45%, transparent 100%);";
    p.insertBefore(f, p.firstChild);
    function xy(pt) { return pt.length >= 3 ? [pt[1], pt[2]] : centro(pt[1], p); }
    var a = xy(pontos[0]); gsap.set(f, { x: a[0], y: a[1] });
    pontos.slice(1).forEach(function (pt) { var b = xy(pt); tl.to(f, { x: b[0], y: b[1], duration: o.dur, ease: "acab-chegada-longa" }, pt[0]); });
    var cf = Math.max(1, Math.round(S.DUR / 3)), co = Math.max(1, Math.round(S.DUR / 4.8));
    A.relogio(tl, 0, S.DUR, function (t) { gsap.set(f, { scale: 1 + 0.06 * Math.sin(2 * Math.PI * cf * t / S.DUR), opacity: 0.85 + 0.15 * Math.cos(2 * Math.PI * co * t / S.DUR) }); });
    return f;
  };

  // ------------------------------------------------------------------ o laço (o último quadro é o primeiro)
  // Movimento contínuo num número inteiro de voltas do vídeo: no quadro seguinte ao último o valor é o do quadro 0.
  // Vai num invólucro só dele (o S.ciclo escreve scaleX, scaleY, y e rotation a cada quadro).
  // o: { periodo: 1.3 (s por volta, arredondado para caber inteiro), escala: 0.012 (achata e estica), y: 0, giro: 0 }.
  S.ciclo = function (sel, o) {
    o = Object.assign({ periodo: 1.3, escala: 0.012, y: 0, giro: 0, origem: "50% 100%" }, o || {});
    var n = Math.max(1, Math.round(S.DUR / o.periodo)), alvos = lista(sel);
    gsap.set(alvos, { transformOrigin: o.origem });
    A.relogio(tl, 0, S.DUR, function (t) {
      var s = Math.sin(2 * Math.PI * n * t / S.DUR), c = Math.cos(2 * Math.PI * n * t / S.DUR);
      gsap.set(alvos, { scaleX: 1 + o.escala * s, scaleY: 1 - o.escala * s, y: o.y * S.k * c - o.y * S.k, rotation: o.giro * s });
    });
    return n;
  };
  // Guarda o estado do quadro 0 (chame logo depois de montar o estado inicial, antes da linha do tempo).
  var guardados = [];
  S.guarda = function (sels, props) {
    props = props || ["x", "y", "scale", "rotation", "opacity"];
    lista(sels).forEach(function (e) { var v = {}; props.forEach(function (k) { v[k] = gsap.getProperty(e, k); }); guardados.push([e, v]); });
  };
  // Volta o que foi guardado ao estado do quadro 0, com movimento (o fim que emenda no começo).
  S.volta = function (t, o) {
    o = Object.assign({ dur: 0.5, curva: "acab-chegada-longa" }, o || {});
    guardados.forEach(function (g) { tl.to(g[0], Object.assign({ duration: o.dur, ease: o.curva }, g[1]), t); });
    return t + o.dur;
  };
  // Crava o estado do quadro 0 (rede de segurança do laço). Padrão: 0,1 s antes do último quadro.
  S.trava = function (t) {
    t = t == null ? Math.max(0, S.ULT - 0.1) : t;
    guardados.forEach(function (g) { tl.set(g[0], g[1], t); });
    return t;
  };

  // ------------------------------------------------------------------ o objeto que guarda (pasta, caixa, sacola)
  // Duas camadas do mesmo tamanho e no mesmo lugar: a de trás ANTES dos cartões no HTML, a da frente DEPOIS (o cartão
  // sai "de dentro"). Camadas vazias ganham o desenho da pasta da skill; com um desenho seu dentro (caixa, gaveta,
  // envelope), ele é usado. A tampa (camada da frente) gira no eixo x a partir da base.
  // var P = S.pasta("#pasta-tras", "#pasta-frente"); P.abre(t); P.fecha(t); P.pula(t); P.boca = [x, y] (px do pai).
  S.pasta = function (tras, frente, o) {
    o = Object.assign({ cor: S.cor("destaque"), abre: -42, respira: true, sombra: false }, o || {});
    var et = el(tras), ef = el(frente), escuro = "color-mix(in srgb, " + o.cor + " 62%, #000)";
    if (!et.children.length) et.innerHTML = '<svg class="est-pasta" viewBox="0 0 400 300" width="100%" height="100%" aria-hidden="true">' +
      '<path d="M24 44 Q24 24 44 24 H146 Q160 24 168 36 L180 54 H356 Q376 54 376 74 V272 Q376 292 356 292 H44 Q24 292 24 272 Z" fill="' + escuro + '"/>' +
      '<rect x="58" y="66" width="284" height="200" rx="10" fill="#FFFFFF" opacity="0.92"/>' +
      '<rect x="86" y="92" width="150" height="12" rx="6" fill="#000" opacity="0.12"/></svg>';
    if (!ef.children.length) ef.innerHTML = '<svg class="est-pasta" viewBox="0 0 400 300" width="100%" height="100%" aria-hidden="true">' +
      '<path d="M16 116 Q14 100 32 100 H368 Q386 100 384 116 L372 276 Q370 292 354 292 H46 Q30 292 28 276 Z" fill="' + o.cor + '"/>' +
      '<path d="M40 124 H360" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="5" stroke-linecap="round"/></svg>';
    gsap.set([et, ef], { transformOrigin: "50% 100%" }); gsap.set(ef, { transformPerspective: 900 });
    if (o.respira) S.ciclo([et.firstElementChild, ef.firstElementChild], { periodo: 1.3, escala: 0.012 });
    var ambos = [et, ef], pulos = [];
    // o.sombra: true (ou as opções do S.sombra) põe a sombra de contato no chão; ela encolhe a cada pulo
    var sb = o.sombra ? S.sombra(et, Object.assign({ largura: 0.9, base: 0.97 }, o.sombra === true ? {} : o.sombra)) : null;
    antesDoFim.push(function () {
      pulos.sort(function (a, b) { return a - b; }).forEach(function (t, i) {
        var g = i + 1 < pulos.length ? pulos[i + 1] - t : 9, sobe = Math.min(0.1, g * 0.25), desce = Math.min(0.34, g - sobe);
        if (sb) { sb.sobe(t, sobe, 0.28); sb.desce(t + sobe, desce * 0.6); }
        tl.fromTo(ambos, { y: 0 }, { y: -16 * S.k, duration: sobe, ease: "power2.out", immediateRender: false }, t);
        tl.to(ambos, { y: 0, duration: desce, ease: "bounce.out" }, t + sobe);
        tl.fromTo(ambos, { scaleY: 0.9, scaleX: 1.07 }, { scaleY: 1, scaleX: 1, duration: Math.min(0.45, g), ease: "elastic.out(1, 0.45)", immediateRender: false }, t);
      });
    });
    var b = centro(et, et.offsetParent);
    return {
      camadas: ambos, sombra: sb,
      boca: [b[0], b[1] - et.offsetHeight * 0.12],
      abre: function (t) { tl.to(ef, { rotationX: 6, duration: 0.07, ease: "power2.in" }, t - 0.07); tl.to(ef, { rotationX: o.abre, duration: 0.2, ease: "back.out(2)" }, t); return t; },
      fecha: function (t) { tl.to(ef, { rotationX: 0, duration: 0.22, ease: "back.out(3)" }, t); return t; },
      // Os pulos são montados no S.fim: cada um termina antes do seguinte começar (pulos em sequência não brigam).
      pula: function (t) { pulos.push(t); return t; }
    };
  };
  // Leque: os cartões saem da boca do objeto em arco, um a um, para o lugar de repouso de cada um (o lugar do HTML).
  // origem: [x, y] no mesmo pai dos cartões (P.boca quando a pasta e os cartões estão no mesmo pai). Devolve os inícios.
  S.leque = function (cartoes, origem, t, o) {
    o = Object.assign({ passo: 0.11, dur: 0.5, altura: 140, giro: 18, giros: [], de: 0.14 }, o || {});
    var cs = lista(cartoes), meio = (cs.length - 1) / 2;
    return cs.map(function (c, i) {
      var ct = centro(c, c.offsetParent), ti = t + i * o.passo;
      gsap.set(c, { opacity: 0 });
      tl.set(c, { opacity: 1 }, ti);
      S.arco(c, ti, o.dur, { x: origem[0] - ct[0], y: origem[1] - ct[1], s: o.de, r: (i - meio) * o.giro }, { x: 0, y: 0, s: 1, r: o.giros[i] || 0 }, { altura: o.altura });
      return +ti.toFixed(3);
    });
  };
  // Recolhe: os cartões voltam em arco para a boca e somem dentro. aoChegar(t, i) roda na chegada de cada um
  // (P.pula). ordem: "fora" (de fora para dentro, padrão), "igual" ou "inversa". Devolve as chegadas (para o som).
  // o.de: o estado de onde cada cartão parte ({ x, y, s, r }, como o S.desfile devolve em .pilha); sem ele, do repouso.
  S.recolhe = function (cartoes, origem, t, o) {
    o = Object.assign({ passo: 0.16, dur: 0.42, altura: 90, giro: -24, giros: [], ordem: "fora", aoChegar: null, de: null }, o || {});
    var cs = lista(cartoes), meio = (cs.length - 1) / 2, idx = cs.map(function (_, i) { return i; });
    if (o.ordem === "inversa") idx.reverse();
    if (o.ordem === "fora") idx.sort(function (a, b) { return Math.abs(b - meio) - Math.abs(a - meio) || a - b; });
    return idx.map(function (i, k) {
      var c = cs[i], ct = centro(c, c.offsetParent), ti = t + k * o.passo, chega = ti + o.dur;
      S.arco(c, ti, o.dur, (o.de && o.de[i]) || { x: 0, y: 0, s: 1, r: o.giros[i] || 0 }, { x: origem[0] - ct[0], y: origem[1] - ct[1] + 20 * S.k, s: 0.12, r: (i - meio) * o.giro }, { altura: o.altura });
      tl.to(c, { opacity: 0, duration: 0.06 }, chega - 0.02);
      if (o.aoChegar) o.aoChegar(chega, i);
      return +chega.toFixed(3);
    });
  };

  // Desfile: um cartão GRANDE por vez sai da boca do objeto para o meio da tela (o lugar do HTML: todos os cartões no
  // mesmo lugar, com a largura útil), fica o tempo da sua vez e, quando o próximo sai, encolhe para a pilha em leque
  // por cima do objeto (a pilha cresce: quem assiste vê quanto já recebeu). É o jeito de mostrar o que tem dentro sem
  // narração: cada vez é um acontecimento grande que o medidor de ritmo vê. altura 0: o cartão sobe freando direto para
  // o lugar (com arco ele passa por cima do título). tempos: o instante de cada cartão (passo de
  // 0,8 a 1 s; com narração, S.t da palavra que nomeia o item). o.ate: quando o último vai para a pilha. o.detalhe:
  // seletor, dentro do cartão, do que bate na metade da vez (a faixa com o detalhe do item); o.aoPousar(t, i): na
  // chegada à pilha (P.pula). Devolve { entradas, detalhes, pousos, pilha } (pilha: o estado de cada cartão, para o
  // S.recolhe({ de: D.pilha })).
  // O cartão pode ter qualquer conteúdo (desenho em SVG, tela em HTML, lista, foto): monte com S.cartao ou à mão.
  // o.naPilha, o que continua à vista na pilha: "desenho" (padrão) mantém o desenho do cartão (o filho com classe
  // est-vis ou vis, ou com data-pilha, ou um img, svg, canvas, video ou picture solto) e apaga o texto, inclusive a
  // letra dentro do desenho, e a pilha mostra a miniatura de cada cartão; cartão sem desenho apaga tudo, como antes. "nada": apaga tudo. "tudo": não
  // apaga nada (o antigo textoNaPilha: true). Ou um seletor seu do que fica.
  S.desfile = function (cartoes, origem, tempos, o) {
    o = Object.assign({ dur: 0.5, altura: 0, textoNaPilha: false, naPilha: "desenho", pilhaEscala: 0.34, abre: 120, sobe: 70, giro: 9, vai: 0.34, ate: null, detalhe: null, meio: 0.35, aoPousar: null }, o || {});
    var cs = lista(cartoes), meio = (cs.length - 1) / 2, D = { entradas: [], detalhes: [], pousos: [], pilha: [] };
    cs.forEach(function (c, i) {
      var ct = centro(c, c.offsetParent), ti = tempos[i], prox = i + 1 < cs.length ? tempos[i + 1] : (o.ate == null ? ti + 0.9 : o.ate);
      var pi = { x: origem[0] + (i - meio) * o.abre * S.k - ct[0], y: origem[1] - o.sobe * S.k - ct[1], s: o.pilhaEscala, r: (i - meio) * o.giro };
      gsap.set(c, { opacity: 0, zIndex: 1 });
      tl.set(c, { opacity: 1, zIndex: 3 }, ti);
      S.arco(c, ti, o.dur, { x: origem[0] - ct[0], y: origem[1] - ct[1], s: 0.14, r: (i - meio) * 14 }, { x: 0, y: 0, s: 1, r: 0 }, { altura: o.altura });
      if (o.detalhe) { var d = c.querySelector(o.detalhe); if (d) { var td = ti + Math.min(o.meio, (prox - ti) * 0.5); S.chega(d, td, { de: { x: -80, scale: 0.9 } }); D.detalhes.push(+td.toFixed(3)); } }
      tl.set(c, { zIndex: 1 }, prox);
      tl.to(c, { x: pi.x, y: pi.y, scale: pi.s, rotation: pi.r, duration: o.vai, ease: "acab-peso" }, prox);
      // na pilha o texto fica ilegível (34%) e cai abaixo da área segura: some, fica o desenho do cartão
      var modo = o.textoNaPilha ? "tudo" : o.naPilha;
      if (modo !== "tudo" && c.children.length) {
        var fica = modo === "nada" ? null : (modo === "desenho" ? DESENHO : modo);
        var some = [];
        // o desenho fica, mas a letra dentro dele (34%, ilegível e coberta pelo cartão de cima na pilha) some
        Array.prototype.forEach.call(c.children, function (f) { if (fica && f.matches(fica)) some.push.apply(some, letras(f)); else some.push(f); });
        if (some.length) tl.to(some, { opacity: 0, duration: o.vai * 0.6, ease: "power1.out" }, prox);
      }
      var pousa = prox + o.vai * 0.8; if (o.aoPousar) o.aoPousar(pousa, i);
      D.entradas.push(+ti.toFixed(3)); D.pousos.push(+pousa.toFixed(3)); D.pilha.push(pi);
    });
    return D;
  };

  // Cartão rico: enche um cartão VAZIO com o conteúdo de verdade em cima (desenho, tela, lista, foto do material) e o
  // número, o nome e a faixa do detalhe embaixo. O conteúdo vai numa caixa .est-vis, que o S.desfile mantém na pilha.
  // vis: SVG ou HTML em texto, caminho de imagem do projeto (assets/...jpg, png, webp, svg) ou um elemento.
  // S.cartao("#k0", { vis: '<svg viewBox="0 0 700 330">...</svg>', n: "01", nome: "O vaso certo", detalhe: "Furo e brita" })
  // Cartão que já tem filhos não é mexido (o seu desenho manda). Devolve a caixa .est-vis (para animar o que tem dentro).
  var DESENHO = ".est-vis, .vis, [data-pilha], img, svg, canvas, video, picture";
  // Os elementos com letra dentro de um desenho: o <text> do SVG e todo elemento HTML com texto próprio.
  function letras(raiz) {
    var r = [];
    [raiz].concat(Array.prototype.slice.call(raiz.querySelectorAll("*"))).forEach(function (n) {
      if (n.tagName.toLowerCase() === "text") { r.push(n); return; }
      if (n.closest && n.closest("text")) return;
      for (var k = n.firstChild; k; k = k.nextSibling) if (k.nodeType === 3 && k.nodeValue.trim()) { r.push(n); break; }
    });
    return r;
  }
  S.cartao = function (sel, o) {
    o = Object.assign({ vis: null, n: null, nome: "", detalhe: null, altura: 0.56, ajuste: "cover", fundo: "rgba(0,0,0,0.06)", raio: 24, tam: 72, tamDetalhe: 40 }, o || {});
    var c = el(sel);
    if (c.children.length) return c.querySelector(".est-vis, .vis");
    var k = S.k, v = document.createElement("div");
    c.style.display = "flex"; c.style.flexDirection = "column"; c.style.alignItems = "flex-start";
    v.className = "est-vis";
    v.style.cssText = "position:relative;width:100%;height:" + (o.altura * 100) + "%;flex:none;overflow:hidden;border-radius:" + o.raio * k + "px;background:" + o.fundo + ";";
    if (o.vis && o.vis.nodeType === 1) v.appendChild(o.vis);
    else if (typeof o.vis === "string" && /^[^<]+\.(jpe?g|png|webp|avif|gif|svg)(\?.*)?$/i.test(o.vis.trim())) v.innerHTML = '<img src="' + o.vis.trim() + '" alt="" style="width:100%;height:100%;object-fit:' + o.ajuste + ';display:block;">';
    else if (o.vis) v.innerHTML = o.vis;
    var s = v.querySelector(":scope > svg"); if (s) { s.setAttribute("width", "100%"); s.setAttribute("height", "100%"); s.style.display = "block"; }
    c.appendChild(v);
    var r = document.createElement("div");
    r.className = "est-rotulo";
    r.style.cssText = "display:flex;align-items:baseline;gap:" + 18 * k + "px;margin-top:" + 18 * k + "px;font-family:var(--fonte-titulo, inherit);font-size:" + o.tam * k + "px;line-height:0.98;white-space:nowrap;";
    r.innerHTML = (o.n != null ? '<span class="est-n" style="opacity:0.45">' + o.n + "</span>" : "") + '<span class="est-nome">' + o.nome + "</span>";
    c.appendChild(r);
    if (o.detalhe) {
      var d = document.createElement("span");
      d.className = "est-detalhe";
      d.style.cssText = "display:inline-block;margin-top:" + 14 * k + "px;padding:" + 10 * k + "px " + 24 * k + "px;border-radius:" + 18 * k + "px;font-weight:800;font-size:" + o.tamDetalhe * k + "px;line-height:1.1;white-space:nowrap;background:var(--fundo, #111);color:var(--tinta, #fff);";
      d.textContent = o.detalhe; c.appendChild(d);
    }
    return v;
  };
  // Carimbo: o selo cai grande (2,4) girando e bate com tranco. Devolve o instante da batida (para o som).
  // Selo de uma linha com line-height 1 corta o acento de maiúscula (GRÁTIS): dê uns 34 px de padding em cima.
  S.carimbo = function (sel, t, o) {
    o = Object.assign({ de: 2.4, giro: -16, para: -8, dur: 0.26, forca: 0.9 }, o || {});
    gsap.set(sel, { opacity: 0 });
    tl.fromTo(sel, { opacity: 0, scale: o.de, rotation: o.giro }, { opacity: 1, scale: 1, rotation: o.para, duration: o.dur, ease: "power3.in", immediateRender: false }, t);
    var bate = t + o.dur;
    if (o.forca) S.impacto(bate, o.forca);
    return +bate.toFixed(3);
  };

  // ------------------------------------------------------------------ profundidade do palco
  // Sombra de contato: mancha escura e borrada no chão, sob o objeto que pousa (pasta, caixa, produto, cartão em pé).
  // Nasce no mesmo pai, logo antes do objeto (fica por baixo); o objeto precisa estar posicionado dentro desse pai.
  // Quando o objeto sobe, ela encolhe e clareia: var sb = S.sombra("#vaso"); sb.sobe(t, dur); sb.desce(t, dur).
  // o.em: quando aparece (sem isso, já no quadro 0). A S.pasta faz isso sozinha com { sombra: true }.
  S.sombra = function (sel, o) {
    o = Object.assign({ largura: 0.86, altura: 0.11, forca: 0.45, borrao: 14, base: 0.96, em: null, cor: "0,0,0" }, o || {});
    var e = el(sel), s = document.createElement("div"), w = e.offsetWidth * o.largura, h = Math.max(8, e.offsetWidth * o.altura);
    s.className = "est-sombra"; s.setAttribute("aria-hidden", "true");
    s.style.cssText = "position:absolute;pointer-events:none;left:" + (e.offsetLeft + (e.offsetWidth - w) / 2) + "px;top:" + (e.offsetTop + e.offsetHeight * o.base - h / 2) + "px;width:" + w + "px;height:" + h + "px;border-radius:50%;background:radial-gradient(closest-side, rgba(" + o.cor + "," + o.forca + "), rgba(" + o.cor + ",0));filter:blur(" + o.borrao * S.k + "px);";
    e.parentNode.insertBefore(s, e);
    if (o.em != null) { gsap.set(s, { opacity: 0 }); tl.to(s, { opacity: 1, duration: 0.2 }, o.em); }
    return {
      el: s,
      sobe: function (t, dur, quanto) { quanto = quanto == null ? 0.35 : quanto; tl.to(s, { scaleX: 1 - quanto, scaleY: 1 - quanto * 0.6, opacity: Math.max(0.2, 1 - quanto * 1.4), duration: dur, ease: "power2.out" }, t); },
      desce: function (t, dur) { tl.to(s, { scaleX: 1, scaleY: 1, opacity: 1, duration: dur, ease: "power2.in" }, t); },
      some: function (t) { tl.to(s, { opacity: 0, duration: 0.15 }, t); }
    };
  };
  // Paralaxe leve: camadas da mesma cena andam em velocidades diferentes enquanto a câmera deriva, e o palco ganha
  // fundo. camadas: [[sel, prof], ...], prof de -1 (o fundo, anda ao contrário) a 1 (a frente, anda o máximo).
  // x, y: o quanto a frente anda na cena toda (px em 1080). Use em invólucros só dela (outro bloco que mexe no x ou y do
  // mesmo elemento briga) e dê sobra ao fundo (inset negativo de uns 40 px), para a borda não aparecer.
  // S.paralaxe([["#fundo", -0.5], ["#mesa", 0.4], ["#frente", 1]], 0, 7.2, { x: -30, y: -12 })
  S.paralaxe = function (camadas, ini, fim, o) {
    o = Object.assign({ x: -28, y: -12, escala: 0.02, curva: "sine.inOut" }, o || {});
    camadas.forEach(function (c) {
      var p = c[1];
      tl.fromTo(c[0], { x: 0, y: 0, scale: 1 }, { x: o.x * p * S.k, y: o.y * p * S.k, scale: 1 + o.escala * Math.abs(p), duration: Math.max(0.1, fim - ini), ease: o.curva, immediateRender: ini <= 0 }, ini);
    });
  };

  // ------------------------------------------------------------------ narração presa à palavra
  // window.FALA vem do assets/fala.js que o scripts/legenda.mjs escreve. S.fala() guarda; S.t("palavra") devolve o
  // instante em que ela começa (a 2ª vez que aparece: S.t("palavra", 2) ou S.t("palavra2")). Sem acento, minúscula;
  // número vira "n40", "R$ 300" vira "r300". Tudo na tela cai numa palavra, nenhum segundo escrito à mão.
  var fala = null;
  function chave(w) { return String(w).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, ""); }
  S.fala = function (f) { fala = f || window.FALA; if (!fala) console.error("[estudio] falta o assets/fala.js (rode scripts/legenda.mjs)"); return fala; };
  S.t = function (w, n) {
    if (!fala) S.fala();
    var k = chave(w); if (/^[0-9]/.test(k)) k = "n" + k;
    if (n > 1) k += n;
    var v = fala && fala.T[k];
    if (v == null) { console.error("[estudio] palavra fora da fala: " + w + (n ? " (" + n + "ª)" : "")); return 0; }
    return v;
  };
  // Legenda de 1 ou 2 palavras, troca seca, na costura do meio a meio (padrão y 1226 no vertical). Cada palavra com
  // classe ganha a cor: d = destaque, v = verde (ganho), a = alerta; a legenda "g" cresce. o: { y, tam, ate, dx(l) }.
  // o.ate: nenhuma legenda a partir daí (a chamada final escreve grande o que a voz diz).
  S.legenda = function (legs, o) {
    o = Object.assign({ y: 1226 * S.k, tam: 60 * S.k, grande: 120 * S.k, ate: Infinity, pai: "#root" }, o || {});
    legs = legs || (fala || S.fala() || {}).legendas || [];
    if (!document.getElementById("est-leg-css")) {
      var css = document.createElement("style"); css.id = "est-leg-css";
      css.textContent = ".est-leg{position:absolute;left:0;width:100%;text-align:center;z-index:60;white-space:pre;font-family:var(--fonte-texto,sans-serif);" +
        "font-weight:800;letter-spacing:-0.035em;line-height:1;color:var(--tinta,#fff);text-shadow:0 2px 3px rgba(0,0,0,.55),0 4px 18px rgba(0,0,0,.6);}" +
        ".est-leg .d{color:var(--destaque,#ffc24d)}.est-leg .v{color:var(--verde,#5fd38a)}.est-leg .a{color:var(--alerta,#ff6b5b)}";
      document.head.appendChild(css);
    }
    // tudo dentro de uma camada marcada como legenda: o check do motor não cobra delas o tempo de leitura (a voz lê)
    var pai = document.getElementById("est-legendas"), divs = [];
    if (!pai) { pai = document.createElement("div"); pai.id = "est-legendas"; pai.setAttribute("data-track-kind", "captions");
      pai.setAttribute("data-layout-allow-safe-zone", "");   // a legenda mora na costura (y 1226), dentro da margem do Reels com pessoa
      pai.style.cssText = "position:absolute;inset:0;z-index:60;pointer-events:none"; el(o.pai).appendChild(pai); }
    legs.filter(function (l) { return l.a < o.ate; }).forEach(function (l, i) {
      var d = document.createElement("div"); d.className = "est-leg" + (l.c ? " " + l.c : ""); d.id = "est-leg-" + i;
      d.style.top = (l.c === "g" ? o.y - (o.grande - o.tam) * 0.6 : o.y) + "px"; d.style.fontSize = (l.c === "g" ? o.grande : o.tam) + "px";
      l.ws.forEach(function (w, j) { var s = document.createElement("span"); s.textContent = (j ? " " : "") + w[0]; if (w[2]) s.className = w[2]; d.appendChild(s); });
      pai.appendChild(d); divs.push(d);
      gsap.set(d, { opacity: 0, x: o.dx ? o.dx(l) : (l.dx || 0) });
      tl.set(d, { opacity: 1 }, l.a);
      tl.set(d, { opacity: 0 }, Math.min(l.b, S.ULT));
    });
    return divs;
  };

  // ------------------------------------------------------------------ a pessoa recortada (gravação ou avatar com fundo transparente)
  // HTML: <div id="pessoa"><video id="pessoa-v" class="clip" src="assets/pessoa/pessoa.webm" muted playsinline
  // data-start="0" data-duration="..." data-track-index="2"></video></div>, do tamanho do quadro, acima do motion.
  // Dois enquadramentos, a câmera sempre andando nela:
  //   meio a meio: ela na metade de baixo, o motion na de cima (#topo) e a janela do estúdio (#janela) atrás dela;
  //   tela cheia: ela grande, rosto perto de 29% da altura, sobre o fundo de respiro (#cheio).
  // o.rosto = { topo, queixo } em px do vídeo dela (scripts/pessoa.mjs medir dá os dois). Com ele, os enquadramentos
  // saem sozinhos; o.meio e o.cheio = { y, scale } trocam a conta. P.faixa("meio"|"cheio") devolve onde o rosto fica
  // na tela: texto e cartão nunca entram nessa faixa. Seletores: o.sel (ela), o.topo e o.janela (meio a meio), o.fundo
  // (o fundo da tela cheia, #cheio). Cuidado: o.cheio é o enquadramento, não o seletor do fundo.
  S.pessoa = function (o) {
    o = Object.assign({ sel: "#pessoa", topo: "#topo", janela: "#janela", fundo: "#cheio", rosto: { topo: 710, queixo: 1060 } }, o || {});
    // a 0.3.0 de teste aceitava o.cheio como seletor do fundo e isso apagava o enquadramento: string vira o.fundo
    if (typeof o.cheio === "string") { o.fundo = o.cheio; delete o.cheio; }
    var r = o.rosto, alt = Math.max(1, r.queixo - r.topo), H = S.H;
    var sc = 0.29 * H / alt, sm = sc * 0.53;
    function enq(x, padrao) { return (x && isFinite(x.y) && isFinite(x.scale)) ? x : padrao; }
    var Q = {
      cheio: enq(o.cheio, { scale: +sc.toFixed(3), y: Math.round(0.2 * H - sc * r.topo * S.k) }),
      meio: enq(o.meio, { scale: +sm.toFixed(3), y: Math.round(0.7 * H - sm * r.topo * S.k) })
    };
    function existe(s) { return lista(s).filter(Boolean); }
    var pes = existe(o.sel), cima = existe([o.topo, o.janela].filter(Boolean).join(",")), fundo = existe(o.fundo);
    gsap.set(pes, Object.assign({ transformOrigin: "50% 0" }, Q.meio));
    function mostra(t, meio) {
      if (cima.length) tl.set(cima, { opacity: meio ? 1 : 0 }, t);
      if (fundo.length) tl.set(fundo, { opacity: meio ? 0 : 1 }, t);
    }
    // a câmera anda: no meio a meio ela sobe 14 px e cresce 2,5%, o topo sobe 22 e cresce 3,5%; na tela cheia ela sobe
    // 40 e cresce 3,5%. volta: anda até a metade e volta, para o último quadro ser o primeiro (laço).
    function anda(alvos, de, para, t, fim, volta, curva) {
      if (!alvos.length) return;
      if (!volta) { tl.fromTo(alvos, de, Object.assign({ duration: fim - t, ease: curva, immediateRender: false }, para), t); return; }
      var m = (t + fim) / 2;
      tl.fromTo(alvos, de, Object.assign({ duration: m - t, ease: "sine.inOut", immediateRender: false }, para), t);
      tl.to(alvos, Object.assign({ duration: fim - m, ease: "sine.inOut" }, de), m);
    }
    var P = {
      Q: Q,
      meio: function (t, fim, volta) {
        mostra(t, true);
        anda(pes, { y: Q.meio.y, scale: Q.meio.scale }, { y: Q.meio.y - 14 * S.k, scale: Q.meio.scale * 1.025 }, t, fim, volta, "none");
        if (o.topo) { var tp = existe(o.topo); if (tp.length) { gsap.set(tp, { transformOrigin: "50% 45%" }); anda(tp, { y: 0, scale: 1 }, { y: -22 * S.k, scale: 1.035 }, t, fim, volta, "sine.inOut"); } }
        return fim;
      },
      cheio: function (t, fim, volta) {
        mostra(t, false);
        anda(pes, { y: Q.cheio.y, scale: Q.cheio.scale }, { y: Q.cheio.y - 40 * S.k, scale: Q.cheio.scale * 1.035 }, t, fim, volta, "none");
        return fim;
      },
      // [["meio", 0, S.t("tela")], ["cheio", S.t("tela"), S.t("volta")], ...]; o.laco: o último trecho anda e volta.
      trechos: function (l, op) {
        l.forEach(function (x, i) { P[x[0]](x[1], x[2], !!(op && op.laco) && i === l.length - 1); });
      },
      // onde um ponto do vídeo dela (px do quadro dela) cai na tela num enquadramento (para o cartão nascer da mão)
      onde: function (enq, x, y) { var q = Q[enq]; return [Math.round(S.W / 2 + q.scale * (x * S.k - S.W / 2)), Math.round(q.y + q.scale * y * S.k)]; },
      faixa: function (enq) { var q = Q[enq]; return { topo: Math.round(q.y + q.scale * r.topo * S.k), queixo: Math.round(q.y + q.scale * r.queixo * S.k * 1.035) }; }
    };
    S.pessoaAtual = P;
    return P;
  };
  // Atalhos com os nomes da receita (usam a pessoa do último S.pessoa).
  S.meioAMeio = function (t, fim, volta) { return (S.pessoaAtual || S.pessoa()).meio(t, fim, volta); };
  S.telaCheia = function (t, fim, volta) { return (S.pessoaAtual || S.pessoa()).cheio(t, fim, volta); };

  // ================================================================== 0.3.0: contador, risco e os fechos
  function cria(tag, cls, css, pai) { var e = document.createElement(tag); if (cls) e.className = cls; if (css) e.style.cssText = css; if (pai) pai.appendChild(e); return e; }
  function px(v) { return Math.round(v * S.k * 10) / 10 + "px"; }

  // Contador preso aos itens: vira 1, 2, 3 no instante em que cada item aparece (os tempos que S.cascata, S.leque ou
  // S.t devolvem), com um pulo a cada troca. Nunca corre sozinho e nunca volta. o.barra: seletor que enche junto.
  S.contador = function (sel, tempos, o) {
    o = Object.assign({ digitos: 2, de: 0, total: null, barra: null, pulo: 1.25 }, o || {});
    var e = el(sel), ts = tempos.slice().sort(function (a, b) { return a - b; }), total = o.total || ts.length;
    function texto(n) { var s = String(n); while (s.length < o.digitos) s = "0" + s; return s; }
    e.textContent = texto(o.de);
    A.relogio(tl, 0, S.DUR, function (t) { var n = o.de; for (var i = 0; i < ts.length; i++) if (t >= ts[i]) n = o.de + i + 1; var x = texto(n); if (e.textContent !== x) e.textContent = x; });
    ts.forEach(function (ti) { tl.fromTo(e, { scale: o.pulo }, { scale: 1, duration: 0.32, ease: "back.out(2.4)", immediateRender: false }, ti); });
    if (o.barra) {
      gsap.set(o.barra, { transformOrigin: "0% 50%", scaleX: o.de / total });
      ts.forEach(function (ti, i) { tl.to(o.barra, { scaleX: (o.de + i + 1) / total, duration: 0.3, ease: "acab-peso" }, ti); });
    }
    return ts;
  };
  // Risco que cruza a pílula (o "isso não") no instante da palavra: cresce da esquerda e a pílula apaga um pouco.
  S.risca = function (sel, t, o) {
    o = Object.assign({ cor: S.cor("destaque"), grossura: 9, dur: 0.22, apaga: 0.55, giro: -4 }, o || {});
    var p = el(sel); if (getComputedStyle(p).position === "static") p.style.position = "relative";
    var r = cria("div", "est-risco", "position:absolute;left:-4%;right:-4%;top:50%;height:" + px(o.grossura) + ";margin-top:" + px(-o.grossura / 2) + ";border-radius:99px;background:" + o.cor + ";transform-origin:0% 50%;pointer-events:none;", p);
    r.setAttribute("aria-hidden", "true");
    gsap.set(r, { scaleX: 0, rotation: o.giro });
    tl.to(r, { scaleX: 1, duration: o.dur, ease: "power2.out" }, t);
    tl.to(p.children.length > 1 ? Array.prototype.filter.call(p.children, function (c) { return c !== r; }) : p, { opacity: o.apaga, duration: 0.2, ease: "power1.out" }, t + o.dur * 0.6);
    return +(t + o.dur).toFixed(3);
  };

  // Parede de exemplos: n telas em grade (maior que a tela, passa das bordas), entram do meio para fora com pancada,
  // as escolhidas acendem e o resto apaga; no fim a parede escurece com desfoque para o texto que vem por cima.
  // itens: URLs de imagem (.jpg, .png, .webp) ou HTML, repetidos até n; sem itens, telas de exemplo na cor da marca.
  // Vídeo dentro da parede: ponha o <video> você mesmo numa tela (a mídia é do motor). Devolve { telas, entradas, acende }.
  S.parede = function (pai, t, o) {
    o = Object.assign({ n: 24, colunas: 5, itens: [], acesas: [], razao: 9 / 16, largura: 1.18, vao: 22, passo: 0.03, acende: null, escurece: null, cor: S.cor("destaque") }, o || {});
    var p = el(pai), cols = o.colunas, lin = Math.ceil(o.n / cols), vao = o.vao * S.k;
    var w = (S.W * o.largura - vao * (cols - 1)) / cols, h = w / o.razao, GW = cols * w + (cols - 1) * vao, GH = lin * h + (lin - 1) * vao;
    var g = cria("div", "est-parede", "position:absolute;left:" + (S.W - GW) / 2 + "px;top:" + (S.H - GH) / 2 + "px;width:" + GW + "px;height:" + GH + "px;pointer-events:none;", p);
    g.setAttribute("aria-hidden", "true");
    p.insertBefore(g, p.firstChild);   // a parede fica atrás do que já está na cena (a frase que entra por cima dela)
    var telas = [], mc = (cols - 1) / 2, ml = (lin - 1) / 2;
    for (var i = 0; i < o.n; i++) {
      var c = i % cols, l = Math.floor(i / cols), it = o.itens.length ? o.itens[i % o.itens.length] : null;
      var d = cria("div", "est-tela", "position:absolute;left:" + c * (w + vao) + "px;top:" + l * (h + vao) + "px;width:" + w + "px;height:" + h + "px;border-radius:" + px(26) + ";overflow:hidden;opacity:0;", g);
      if (it && /\.(jpe?g|png|webp|avif|gif)(\?.*)?$/i.test(it)) d.innerHTML = '<img src="' + it + '" alt="" style="width:100%;height:100%;object-fit:cover;display:block">';
      else if (it) d.innerHTML = it;
      else {
        var luz = 18 + ((i * 37) % 5) * 9;
        d.style.background = "linear-gradient(160deg, color-mix(in srgb, " + o.cor + " " + (40 + luz) + "%, #fff), color-mix(in srgb, " + o.cor + " " + (70 - luz / 2) + "%, #000))";
        d.innerHTML = '<div style="position:absolute;left:12%;right:30%;bottom:16%;height:' + px(14) + ';border-radius:99px;background:#fff;opacity:.85"></div>' +
          '<div style="position:absolute;left:12%;right:48%;bottom:10%;height:' + px(10) + ';border-radius:99px;background:#fff;opacity:.5"></div>';
      }
      d._dist = Math.hypot(c - mc, (l - ml) * 1.2) + ((i * 7) % 3) * 0.05;
      telas.push(d);
    }
    var ordem = telas.slice().sort(function (a, b) { return a._dist - b._dist; }), entradas = [];
    ordem.forEach(function (d, k) {
      var ti = t + k * o.passo; entradas.push(+ti.toFixed(3));
      tl.fromTo(d, { opacity: 0 }, { opacity: 1, duration: 0.08, immediateRender: false }, ti);
      tl.fromTo(d, { scale: 0.55, y: 40 * S.k }, { scale: 1, y: 0, duration: 0.42, ease: "acab-pancada", immediateRender: false }, ti);
    });
    var tAc = o.acende != null ? o.acende : t + ordem.length * o.passo + 0.35;
    if (o.acesas.length) {
      var acesas = o.acesas.map(function (k) { return telas[k]; }).filter(Boolean), apagadas = telas.filter(function (d) { return acesas.indexOf(d) < 0; });
      gsap.set(acesas, { boxShadow: "0 0 0 0px " + o.cor });
      tl.to(apagadas, { opacity: 0.32, duration: 0.3, ease: "power1.out" }, tAc);
      acesas.forEach(function (d, k) {
        tl.to(d, { scale: 1.07, zIndex: 2, boxShadow: "0 0 0 " + px(6) + " " + o.cor, duration: 0.34, ease: "acab-peso" }, tAc + k * 0.06);
      });
    }
    if (o.escurece != null) tl.fromTo(g, { filter: "blur(0px) brightness(1)" }, { filter: "blur(" + px(10) + ") brightness(0.35)", duration: 0.5, ease: "power2.out", immediateRender: false }, o.escurece);
    return { telas: telas, grade: g, entradas: entradas, acende: +tAc.toFixed(3) };
  };

  // Contagem 3, 2, 1 que leva ao quadro 0: só quando o fim emenda no começo (o vídeo em laço). O último número se
  // desfaz no último quadro. material "holograma" (cópia na cor da marca, deslocada, piscando a cada troca) ou "carta"
  // (cartão que vira a cada número). Devolve os instantes de cada número (para o som: tique ou virada).
  S.contagem = function (pai, o) {
    o = Object.assign({ de: 3, passo: 0.5, fim: null, material: "holograma", tam: 440, cor: S.cor("destaque"), texto: "#FFFFFF", fundo: "#FFFFFF", tinta: "#111111", y: 0 }, o || {});
    var p = el(pai), fim = o.fim == null ? S.ULT : o.fim, ini = fim - o.de * o.passo, T = o.tam * S.k, instantes = [];
    var caixa = cria("div", "est-contagem", "position:absolute;left:0;top:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;pointer-events:none;", p);
    caixa.setAttribute("aria-hidden", "true"); caixa.setAttribute("data-layout-allow-overlap", "");
    for (var k = 0; k < o.de; k++) {
      var n = o.de - k, ti = ini + k * o.passo, ult = k === o.de - 1, num;
      instantes.push(+ti.toFixed(3));
      if (o.material === "carta") {
        // a carta tem matéria: papel com fibra e luz de cima, filete na cor da marca por dentro da borda, sombra de
        // contato e sombra longa, o número de canto como numa carta de baralho (nunca um retângulo branco liso)
        num = cria("div", "est-carta", "position:absolute;width:" + T * 0.72 + "px;height:" + T + "px;margin-top:" + o.y * S.k + "px;border-radius:" + px(36) + ";background:" +
          "radial-gradient(120% 80% at 30% 0%, rgba(255,255,255,.55), rgba(255,255,255,0) 60%), repeating-linear-gradient(102deg, rgba(0,0,0,.028) 0 2px, rgba(0,0,0,0) 2px 7px), linear-gradient(180deg, " + o.fundo + ", color-mix(in srgb, " + o.fundo + " 86%, #7a6a55)), " + o.fundo +
          ";color:" + o.tinta + ";display:flex;align-items:center;justify-content:center;font-weight:800;font-size:" + T * 0.7 + "px;line-height:1;font-variant-numeric:lining-nums;border:" + px(5) + " solid rgba(0,0,0,.10);box-shadow:inset 0 0 0 " + px(16) + " " + o.fundo + ", inset 0 0 0 " + px(24) + " " + o.cor + ", 0 " + px(4) + " " + px(6) + " rgba(0,0,0,.35), 0 " + px(34) + " " + px(70) + " rgba(0,0,0,.42);opacity:0;", caixa);
        num.innerHTML = '<span style="position:relative">' + n + '</span>' +
          '<span aria-hidden="true" data-layout-ignore style="position:absolute;left:' + px(40) + ';top:' + px(34) + ';font-size:' + T * 0.13 + 'px;color:' + o.tinta + '">' + n + '</span>' +
          '<span aria-hidden="true" data-layout-ignore style="position:absolute;right:' + px(40) + ';bottom:' + px(34) + ';font-size:' + T * 0.13 + 'px;color:' + o.tinta + ';transform:rotate(180deg)">' + n + '</span>';
        gsap.set(num, { transformPerspective: 1200 });
        tl.set(num, { opacity: 1 }, ti);
        tl.fromTo(num, { rotationY: -90, scale: 0.92 }, { rotationY: 0, scale: 1, duration: 0.16, ease: "back.out(2)", immediateRender: false }, ti);
        if (!ult) { tl.to(num, { rotationY: 90, duration: 0.1, ease: "power2.in" }, ti + o.passo - 0.1); tl.set(num, { opacity: 0 }, ti + o.passo); }
      } else {
        num = cria("div", "est-holo", "position:absolute;margin-top:" + o.y * S.k + "px;font-weight:800;font-size:" + T + "px;line-height:1;font-variant-numeric:lining-nums;color:" + o.texto + ";opacity:0;", caixa);
        num.innerHTML = '<span style="position:absolute;left:0;top:0;color:' + o.cor + ';opacity:.75;mix-blend-mode:screen" class="est-holo-copia" data-layout-ignore>' + n + '</span><span style="position:relative">' + n + "</span>";
        var copia = num.firstChild;
        tl.set(num, { opacity: 1 }, ti);
        tl.fromTo(num, { opacity: 0.25, skewX: -10, scale: 1.12 }, { opacity: 1, skewX: 0, scale: 1, duration: 0.12, ease: "power2.out", immediateRender: false }, ti);
        tl.fromTo(copia, { x: 26 * S.k, y: -8 * S.k }, { x: 8 * S.k, y: 0, duration: 0.18, ease: "power2.out", immediateRender: false }, ti);
        if (!ult) {
          tl.fromTo(num, { opacity: 1 }, { opacity: 0.35, duration: 1 / S.fps, immediateRender: false, yoyo: true, repeat: 1 }, ti + 0.2);
          tl.set(num, { opacity: 0 }, ti + o.passo);
        }
      }
      if (ult) {
        tl.to(num, { scale: 1.3, filter: "blur(" + px(26) + ")", duration: Math.max(0.1, fim - ti - 0.12), ease: "power2.in" }, ti + 0.12);
        tl.to(num, { opacity: 0, duration: Math.max(0.1, fim - ti - 0.2), ease: "power2.in" }, ti + 0.2);
      }
    }
    return instantes;
  };

  // CTA "comenta PALAVRA": a caixa de comentário chega com a foto dela, a palavra é digitada GRANDE, a caixa sobe e
  // some, e chega a mensagem no direct com o que a pessoa recebe. Devolve os instantes para a tabela SONS:
  // { entra, letras: [...], enviado, mensagem, visto }. O direct termina em `direita` (780: abaixo de y 840 a coluna de
  // botões do TikTok ocupa a direita).
  S.comenta = function (pai, t, o) {
    o = Object.assign({ palavra: "QUERO", recebe: "Te mandei aqui. É só abrir.", perfil: "", foto: null, inicial: "", tam: 180, minimo: 120, ritmo: 9, segura: 0.7, y: null, x: 130, largura: 800, direita: 780, cor: S.cor("destaque"), dica: "Comente aqui" }, o || {});
    var p = el(pai), W = o.largura * S.k, x0 = o.x * S.k, y0 = o.y == null ? S.H * 0.36 : o.y * S.k;
    // a letra do avatar escura ou clara conforme a cor da marca (contraste)
    var prova = cria("div", null, "color:" + o.cor, document.body), rgb = (getComputedStyle(prova).color.match(/\d+(\.\d+)?/g) || [0, 0, 0]).map(Number); prova.remove();
    var lum = function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }, claro = 0.2126 * lum(rgb[0]) + 0.7152 * lum(rgb[1]) + 0.0722 * lum(rgb[2]) > 0.32;
    var letraAv = claro ? "#111111" : "#FFFFFF";
    function avatar(tam) {
      return o.foto ? '<img src="' + o.foto + '" alt="" style="width:' + tam + 'px;height:' + tam + 'px;border-radius:50%;object-fit:cover;flex:none">'
        : '<div style="width:' + tam + 'px;height:' + tam + 'px;border-radius:50%;flex:none;background:' + o.cor + ';color:' + letraAv + ';display:flex;align-items:center;justify-content:center;font-weight:800;font-size:' + tam * 0.46 + 'px">' + (o.inicial || (o.perfil || "?").replace(/^@/, "").charAt(0).toUpperCase()) + "</div>";
    }
    var cx = cria("div", "est-comenta", "position:absolute;left:" + x0 + "px;top:" + y0 + "px;width:" + W + "px;background:#FFFFFF;border-radius:" + px(44) + ";padding:" + px(30) + " " + px(34) + ";box-shadow:0 " + px(30) + " " + px(80) + " rgba(0,0,0,.35);color:#111;opacity:0;", p);
    cx.innerHTML = '<div style="display:flex;align-items:center;gap:' + px(22) + '">' + avatar(96 * S.k) +
      '<div style="font-size:' + px(34) + ';color:#8a8a8a;font-weight:500">' + o.dica + "</div></div>" +
      '<div class="est-comenta-palavra" style="font-weight:800;font-size:' + px(o.tam) + ';line-height:1.05;letter-spacing:-0.02em;margin-top:' + px(16) + ';white-space:nowrap;color:#111">' + o.palavra + "</div>";
    var pal = cx.querySelector(".est-comenta-palavra"), livre = W - 68 * S.k, tam = o.tam * S.k;
    while (pal.scrollWidth > livre && tam > o.minimo * S.k) { tam -= 4 * S.k; pal.style.fontSize = tam + "px"; }   // a palavra cabe na caixa
    var letras = A.dividir(pal, "letra"), tl0 = t + 0.42, ts = [];
    gsap.set(letras, { opacity: 0 });
    S.chega(cx, t, { de: { y: 140, scale: 0.92 }, dur: 0.46 });
    letras.forEach(function (l, i) { var ti = tl0 + i / o.ritmo; ts.push(+ti.toFixed(3)); tl.fromTo(l, { opacity: 0, y: 18 * S.k }, { opacity: 1, y: 0, duration: 0.12, ease: "power2.out", immediateRender: false }, ti); });
    var enviado = tl0 + letras.length / o.ritmo + o.segura;
    tl.to(cx, { scale: 0.96, duration: 0.07, ease: "power2.in" }, enviado - 0.07);
    tl.to(cx, { y: -220 * S.k, scale: 0.8, opacity: 0, duration: 0.38, ease: "power2.in" }, enviado);
    var mt = enviado + 0.42, linhas = Array.isArray(o.recebe) ? o.recebe : [o.recebe];
    var dm = cria("div", "est-direct", "position:absolute;left:" + (x0 + 20 * S.k) + "px;top:" + (y0 + 40 * S.k) + "px;max-width:" + (o.direita - o.x - 20) * S.k + "px;display:flex;align-items:flex-end;gap:" + px(18) + ";opacity:0;", p);
    dm.innerHTML = avatar(84 * S.k) + '<div style="display:flex;flex-direction:column;gap:' + px(10) + '">' + (o.perfil ? '<div style="font-size:' + px(28) + ';color:#fff;opacity:.75;font-weight:600">' + o.perfil + "</div>" : "") +
      linhas.map(function (x) { return '<div class="est-direct-balao" style="background:#FFFFFF;color:#111;border-radius:' + px(36) + ";padding:" + px(24) + " " + px(32) + ";font-size:" + px(50) + ';line-height:1.25;font-weight:600">' + x + "</div>"; }).join("") +
      '<svg class="est-visto" viewBox="0 0 48 24" style="width:' + px(56) + ';height:' + px(28) + ';align-self:flex-end;overflow:visible" aria-hidden="true"><path d="M3 13l6 6L21 5M19 17l2 2L35 5" fill="none" stroke="' + o.cor + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
    var baloes = dm.querySelectorAll(".est-direct-balao");
    S.chega(dm, mt, { de: { x: -120, y: 30, scale: 0.9 }, dur: 0.46 });
    Array.prototype.forEach.call(baloes, function (b, i) { if (i) S.chega(b, mt + i * 0.32, { de: { y: 30, scale: 0.94 } }); });
    var visto = mt + 0.42 + (baloes.length - 1) * 0.32;
    gsap.set(dm.querySelector(".est-visto"), { opacity: 0 });
    tl.set(dm.querySelector(".est-visto"), { opacity: 1 }, visto);
    S.desenha(dm.querySelector(".est-visto"), visto, { dur: 0.24 });
    return { entra: +t.toFixed(3), letras: ts, enviado: +enviado.toFixed(3), mensagem: +mt.toFixed(3), visto: +visto.toFixed(3), caixa: cx, direct: dm };
  };

  // Registra a linha do tempo. Sempre a última chamada.
  var antesDoFim = [];
  S.fim = function () {
    antesDoFim.forEach(function (f) { f(); }); antesDoFim = [];
    window.__timelines[S.id] = tl;
    if (window.__hfForceTimelineRebind) window.__hfForceTimelineRebind();
    return tl;
  };

  window.Estudio = S;
})();
