#!/usr/bin/env node
// Os sons do MotionMaker: sintetizados aqui mesmo, por código. Sem banco de terceiros, sem licença a conferir,
// sem crédito. Cada som tem variações (a semente muda), para o mesmo sopro não se repetir em todo corte.
//
//   node sons.mjs lista                       os sons, para que servem e o volume de partida
//   node sons.mjs colocar <pasta do projeto>  lê a tabela SONS do index.html, gera os arquivos em assets/sons/
//                                             e escreve os <audio> entre <!-- sons:inicio --> e <!-- sons:fim -->,
//                                             com o pico de cada som caindo no instante pedido
//   node sons.mjs grade --bpm 112 --duracao 18  os instantes de cada batida, para pôr as trocas na grade
//   node sons.mjs trilha <saida.wav> [--bpm 112] [--clima pulso] [--duracao 15]   a trilha avulsa
//   node sons.mjs gerar <tipo> <saida.wav> [--variacao 2] [--dur 0.6]   um som avulso
//
// Na tabela SONS, cada item é { som, em, vol?, variacao? }. "em" é um número (segundos) ou um nome da tabela T,
// com ajuste opcional: "logo", "troca2 - 0.05". Música própria: { som: "musica", arquivo: "assets/musica.mp3", vol: 0.3 }.
import { writeFileSync, mkdirSync, existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve, basename } from "node:path";
import { lerProjeto, tempo, args, sair, ffprobe, rodar } from "./lib/comum.mjs";

const SR = 48000;

// ------------------------------------------------------------------ peças de síntese
function prng(s) { let a = (s >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const N = (s) => Math.max(1, Math.round(s * SR));
const db = (d) => Math.pow(10, d / 20);
const lerp = (a, b, u) => a + (b - a) * u;
const logLerp = (a, b, u) => a * Math.pow(b / a, u);

// Filtro biquad (receitas de Robert Bristow-Johnson), com frequência que pode variar por amostra.
function biquad(tipo) {
  let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, f0 = -1, q0 = -1;
  function coef(f, q) {
    if (f === f0 && q === q0) return; f0 = f; q0 = q;
    const w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
    let n0, n1, n2; const d0 = 1 + al, d1 = -2 * c, d2 = 1 - al;
    if (tipo === "lp") { n0 = (1 - c) / 2; n1 = 1 - c; n2 = (1 - c) / 2; }
    else if (tipo === "hp") { n0 = (1 + c) / 2; n1 = -(1 + c); n2 = (1 + c) / 2; }
    else { n0 = al; n1 = 0; n2 = -al; }                // passa-banda, ganho de pico 1
    b0 = n0 / d0; b1 = n1 / d0; b2 = n2 / d0; a1 = d1 / d0; a2 = d2 / d0;
  }
  return (x, f, q = 0.707) => { coef(f, q); const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}

// Reverberação curta (Schroeder: quatro pentes e dois passa-tudo), para dar ar aos sons de sino e de pancada.
function reverb(buf, mistura = 0.18, tamanho = 1) {
  const pentes = [1557, 1617, 1491, 1422].map((d) => ({ d: Math.round(d * tamanho), b: null, i: 0, g: 0.78 }));
  const passa = [225, 556].map((d) => ({ d, b: null, i: 0, g: 0.5 }));
  pentes.forEach((p) => (p.b = new Float32Array(p.d)));
  passa.forEach((p) => (p.b = new Float32Array(p.d)));
  const out = new Float32Array(buf.length);
  for (let n = 0; n < buf.length; n++) {
    const x = buf[n]; let s = 0;
    for (const p of pentes) { const y = p.b[p.i]; p.b[p.i] = x + y * p.g; p.i = (p.i + 1) % p.d; s += y; }
    s /= 4;
    for (const p of passa) { const y = p.b[p.i]; const v = -s * p.g + y; p.b[p.i] = s + y * p.g; p.i = (p.i + 1) % p.d; s = v; }
    out[n] = x * (1 - mistura) + s * mistura;
  }
  return out;
}

function estender(buf, seg) { const o = new Float32Array(buf.length + N(seg)); o.set(buf); return o; }

// ------------------------------------------------------------------ os sons
// Cada receita devolve { L, R } (Float32Array). v = variação (1, 2, 3...). dur opcional.
const RECEITAS = {
  sopro: {
    uso: "troca de cena, cartão que atravessa, câmera que corre", vol: 0.35,
    f(v, dur) {
      const r = prng(11 + v * 97), D = dur || lerp(0.55, 0.8, r()), n = N(D), L = new Float32Array(n), R = new Float32Array(n);
      const pico = lerp(0.5, 0.62, r()), fa = lerp(260, 380, r()), fb = lerp(1900, 3200, r()), fc = lerp(500, 800, r());
      const bpL = biquad("bp"), bpR = biquad("bp"), lp = biquad("lp"), dir = r() < 0.5 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const u = i / n, ruido = lp(r() * 2 - 1, 7000);
        const f = u < pico ? logLerp(fa, fb, Math.pow(u / pico, 1.6)) : logLerp(fb, fc, (u - pico) / (1 - pico));
        const env = u < pico ? Math.pow(u / pico, 2.2) : Math.pow(1 - (u - pico) / (1 - pico), 1.4);
        const pan = 0.5 + 0.45 * dir * (u * 2 - 1);
        const s = env * 2.2;
        L[i] = bpL(ruido, f, 1.1) * s * Math.cos(pan * Math.PI / 2) * 1.41;
        R[i] = bpR(ruido, f * 1.03, 1.1) * s * Math.sin(pan * Math.PI / 2) * 1.41;
      }
      return { L, R };
    }
  },
  "sopro-curto": {
    uso: "palavra ou cartão que entra rápido", vol: 0.3,
    f(v, dur) { return RECEITAS.sopro.f(v + 40, dur || 0.26 + 0.04 * (v % 3)); }
  },
  chicote: {
    uso: "chicote (whip) e câmera que corre para outro lugar", vol: 0.38,
    f(v, dur) {
      const r = prng(31 + v * 53), D = dur || 0.36, n = N(D), L = new Float32Array(n), R = new Float32Array(n);
      const bp = biquad("bp"), bp2 = biquad("bp"), pico = 0.42;
      for (let i = 0; i < n; i++) {
        const u = i / n, x = r() * 2 - 1;
        const f = u < pico ? logLerp(500, 5200, Math.pow(u / pico, 2.5)) : logLerp(5200, 1200, (u - pico) / (1 - pico));
        const env = u < pico ? Math.pow(u / pico, 3) : Math.exp(-(u - pico) * 9);
        const s = (bp(x, f, 0.9) + 0.4 * bp2(x, f * 0.5, 2)) * env * 2.4;
        L[i] = s * (1 - 0.3 * u); R[i] = s * (0.7 + 0.3 * u);
      }
      return { L, R };
    }
  },
  estalo: {
    uso: "item de lista, ícone, selo que aparece", vol: 0.4,
    f(v, dur) {
      const r = prng(5 + v * 71), D = dur || 0.16, n = N(D), L = new Float32Array(n);
      const fi = lerp(1000, 1500, r()), ff = lerp(220, 320, r()); let fase = 0;
      const hp = biquad("hp");
      for (let i = 0; i < n; i++) {
        const t = i / SR, f = ff + (fi - ff) * Math.exp(-t / 0.012);
        fase += 2 * Math.PI * f / SR;
        const corpo = Math.sin(fase) * Math.exp(-t / 0.035);
        const clique = hp(r() * 2 - 1, 2500) * Math.exp(-t / 0.0025);
        L[i] = (corpo * 0.9 + clique * 0.5);
      }
      return { L, R: L.slice() };
    }
  },
  toque: {
    uso: "cartão que pousa, painel que assenta (estalo grave)", vol: 0.45,
    f(v, dur) {
      const r = prng(17 + v * 29), D = dur || 0.3, n = N(D), L = new Float32Array(n);
      const lp = biquad("lp"), f = lerp(150, 200, r()); let fase = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR; fase += 2 * Math.PI * (f * (1 + 0.6 * Math.exp(-t / 0.01))) / SR;
        L[i] = Math.sin(fase) * Math.exp(-t / 0.06) * 0.9 + lp(r() * 2 - 1, 1400) * Math.exp(-t / 0.012) * 0.9;
      }
      return { L, R: L.slice() };
    }
  },
  clique: {
    uso: "cursor que clica, botão, interruptor", vol: 0.42,
    f(v, dur) {
      const r = prng(3 + v * 13), D = dur || 0.06, n = N(D), L = new Float32Array(n);
      const hp = biquad("hp"), bp = biquad("bp"), f = lerp(2200, 3100, r());
      for (let i = 0; i < n; i++) {
        const t = i / SR, x = r() * 2 - 1;
        L[i] = hp(x, 1800) * Math.exp(-t / 0.0015) * 0.8 + bp(x, f, 8) * Math.exp(-t / 0.012) * 3;
      }
      return { L, R: L.slice() };
    }
  },
  tique: {
    uso: "número que conta, relógio, digitação leve", vol: 0.28,
    f(v, dur) {
      const r = prng(41 + v * 7), D = dur || 0.035, n = N(D), L = new Float32Array(n), bp = biquad("bp"), f = lerp(3800, 5200, r());
      for (let i = 0; i < n; i++) { const t = i / SR; L[i] = bp(r() * 2 - 1, f, 6) * Math.exp(-t / 0.006) * 3; }
      return { L, R: L.slice() };
    }
  },
  batida: {
    uso: "palavra-chave que bate, número grande, logo", vol: 0.5,
    f(v, dur) {
      const r = prng(23 + v * 61), D = dur || 1.0, n = N(D), L = new Float32Array(n);
      const fi = lerp(120, 150, r()), ff = lerp(40, 48, r()); let fase = 0;
      const lp = biquad("lp"), lp2 = biquad("lp");
      for (let i = 0; i < n; i++) {
        const t = i / SR, f = ff + (fi - ff) * Math.exp(-t / 0.07);
        fase += 2 * Math.PI * f / SR;
        const sub = Math.sin(fase) * Math.exp(-t / 0.32);
        const golpe = lp(r() * 2 - 1, 1600) * Math.exp(-t / 0.03);
        const corpo = lp2(r() * 2 - 1, 380) * Math.exp(-t / 0.12);
        L[i] = Math.tanh((sub * 1.1 + golpe * 0.9 + corpo * 0.6) * 1.4);
      }
      const rv = reverb(L, 0.16, 1.1);
      return { L: rv, R: reverb(L, 0.16, 1.17) };
    }
  },
  grave: {
    uso: "revelação da logo, virada grande (pancada funda e longa)", vol: 0.55,
    f(v, dur) {
      const r = prng(59 + v * 19), D = dur || 1.6, n = N(D), L = new Float32Array(n);
      let fase = 0; const lp = biquad("lp");
      for (let i = 0; i < n; i++) {
        const t = i / SR, f = 34 + 70 * Math.exp(-t / 0.12);
        fase += 2 * Math.PI * f / SR;
        L[i] = Math.tanh((Math.sin(fase) * Math.exp(-t / 0.55) * 1.2 + lp(r() * 2 - 1, 900) * Math.exp(-t / 0.05) * 0.7) * 1.3);
      }
      return { L: reverb(L, 0.22, 1.3), R: reverb(L, 0.22, 1.37) };
    }
  },
  subida: {
    uso: "antes de uma revelação: sobe e acaba no instante pedido", vol: 0.32, alinha: "fim",
    f(v, dur) {
      const r = prng(67 + v * 11), D = dur || lerp(1.0, 1.4, r()), n = N(D), L = new Float32Array(n), R = new Float32Array(n);
      const bp = biquad("bp"), bp2 = biquad("bp"); let fase = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n, x = r() * 2 - 1, f = logLerp(220, 6500, Math.pow(u, 1.3));
        fase += 2 * Math.PI * logLerp(180, 1100, Math.pow(u, 1.5)) / SR;
        const env = Math.pow(u, 2.4) * (u > 0.985 ? (1 - u) / 0.015 : 1);
        L[i] = (bp(x, f, 1.4) * 1.8 + Math.sin(fase) * 0.18) * env;
        R[i] = (bp2(x, f * 1.04, 1.4) * 1.8 + Math.sin(fase * 1.003) * 0.18) * env;
      }
      return { L, R };
    }
  },
  brilho: {
    uso: "algo que acende, resultado bom, palavra com brilho (uma vez por vídeo)", vol: 0.26,
    f(v, dur) {
      const r = prng(83 + v * 37), D = dur || 1.1, n = N(D), L = new Float32Array(n), R = new Float32Array(n);
      const parciais = Array.from({ length: 14 }, () => ({ f: lerp(2400, 8800, r()), t0: Math.pow(r(), 1.8) * 0.32, d: lerp(0.12, 0.45, r()), p: r(), fase: r() * 6.28 }));
      for (let i = 0; i < n; i++) {
        const t = i / SR; let l = 0, rr = 0;
        for (const p of parciais) {
          if (t < p.t0) continue;
          const tt = t - p.t0, s = Math.sin(p.fase + 2 * Math.PI * p.f * tt) * Math.exp(-tt / p.d) * Math.min(1, tt / 0.004);
          l += s * (1 - p.p); rr += s * p.p;
        }
        L[i] = l * 0.22; R[i] = rr * 0.22;
      }
      return { L: reverb(L, 0.3, 0.9), R: reverb(R, 0.3, 0.95) };
    }
  },
  notificacao: {
    uso: "mensagem que chega, alerta, venda que entra", vol: 0.32,
    f(v, dur) {
      const r = prng(97 + v * 3), D = dur || 0.9, n = N(D), L = new Float32Array(n);
      const base = [1318.5, 1174.7, 1567.98][v % 3], notas = [{ f: base, t0: 0 }, { f: base * (r() < 0.5 ? 1.335 : 1.498), t0: 0.11 }];
      for (let i = 0; i < n; i++) {
        const t = i / SR; let s = 0;
        for (const nt of notas) { if (t < nt.t0) continue; const tt = t - nt.t0; s += (Math.sin(2 * Math.PI * nt.f * tt) + 0.3 * Math.sin(4 * Math.PI * nt.f * tt)) * Math.exp(-tt / 0.22) * Math.min(1, tt / 0.003); }
        L[i] = s * 0.45;
      }
      return { L: reverb(L, 0.2), R: reverb(L, 0.2, 1.06) };
    }
  },
  digitacao: {
    uso: "texto sendo digitado, busca, prompt: começa no instante pedido; passe dur com o tempo da digitação", vol: 0.38, alinha: "inicio",
    f(v, dur) {
      const r = prng(101 + v * 43), D = dur || 1.2, n = N(D), L = new Float32Array(n), R = new Float32Array(n);
      let t = 0.01;
      while (t < D - 0.06) {
        const c = RECEITAS.clique.f(Math.floor(r() * 1000), 0.05), i0 = N(t), g = lerp(0.5, 1, r()), p = r();
        for (let i = 0; i < c.L.length && i0 + i < n; i++) { L[i0 + i] += c.L[i] * g * (1 - p * 0.5); R[i0 + i] += c.L[i] * g * (0.5 + p * 0.5); }
        t += lerp(0.06, 0.13, r());
      }
      return { L, R };
    }
  },
  picote: {
    uso: "glitch, tela que falha, troca nervosa: começa no instante pedido", vol: 0.24, alinha: "inicio",
    f(v, dur) {
      const r = prng(109 + v * 5), D = dur || 0.6, n = N(D), L = new Float32Array(n), R = new Float32Array(n);
      const passo = Math.round(SR / 15);
      for (let i0 = 0; i0 < n; i0 += passo) {
        if (r() > 0.6) continue;
        const f = lerp(80, 2400, r()), bits = Math.floor(lerp(2, 6, r())), q = Math.pow(2, bits), g = lerp(0.3, 0.9, r());
        for (let i = i0; i < Math.min(n, i0 + passo); i++) {
          const x = Math.sign(Math.sin(2 * Math.PI * f * i / SR)) * 0.5 + (r() * 2 - 1) * 0.5;
          const s = Math.round(x * q) / q * g;
          L[i] = s; R[i] = s * (r() < 0.5 ? 1 : 0.6);
        }
      }
      return { L, R };
    }
  },
  // ---------------------------------------------------------------- 0.3.0: sons com nome do gesto
  "pasta-abre": {
    uso: "pasta, caixa ou tampa que abre (P.abre): estalo de papelão e o ar saindo", vol: 0.4,
    f(v, dur) {
      const r = prng(131 + v * 17), D = dur || 0.34, n = N(D), L = new Float32Array(n), R = new Float32Array(n);
      const bp = biquad("bp"), bp2 = biquad("bp"), lp = biquad("lp"), fb = lerp(520, 680, r()); let fase = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR, u = i / n, x = r() * 2 - 1, env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 1.5);
        fase += 2 * Math.PI * (fb * 0.32 * (1 + 0.5 * Math.exp(-t / 0.02))) / SR;
        const estalo = lp(x, 2600) * Math.exp(-t / 0.008) * 1.1 + Math.sin(fase) * Math.exp(-t / 0.05) * 0.7;
        L[i] = estalo + bp(x, logLerp(fb, fb * 2.6, Math.min(1, u * 1.6)), 1.3) * env * 1.45;
        R[i] = estalo + bp2(x, fb * 2.1, 1.3) * env * 1.4;
      }
      return { L, R };
    }
  },
  "pasta-fecha": {
    uso: "pasta ou caixa que fecha (P.fecha): tapa seco de papelão com o grave por baixo", vol: 0.45,
    f(v, dur) {
      const r = prng(137 + v * 23), D = dur || 0.28, n = N(D), L = new Float32Array(n);
      const lp = biquad("lp"), bp = biquad("bp"), f = lerp(95, 125, r()); let fase = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR, x = r() * 2 - 1; fase += 2 * Math.PI * f * (1 + 0.8 * Math.exp(-t / 0.012)) / SR;
        L[i] = Math.tanh((Math.sin(fase) * Math.exp(-t / 0.07) + lp(x, 2200) * Math.exp(-t / 0.014) * 1.2 + bp(x, 420, 2) * Math.exp(-t / 0.03) * 1.6) * 1.2);
      }
      return { L, R: L.slice() };
    }
  },
  papel: {
    uso: "folha ou cartão de papel que entra, desliza ou sai da pasta (o leque)", vol: 0.3,
    f(v, dur) {
      const r = prng(149 + v * 31), D = dur || lerp(0.22, 0.32, r()), n = N(D), L = new Float32Array(n), R = new Float32Array(n);
      const hp = biquad("hp"), bp = biquad("bp"), dir = r() < 0.5 ? 1 : -1; let am = 1;
      for (let i = 0; i < n; i++) {
        const u = i / n, x = r() * 2 - 1;
        if (i % 90 === 0) am = lerp(0.35, 1, r());          // a textura do papel: pequenos raspões
        const env = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 1.3);
        const s = (hp(x, 2600) * 0.8 + bp(x, logLerp(3200, 1700, u), 1.6) * 1.2) * env * am;
        const pan = 0.5 + 0.35 * dir * (u * 2 - 1);
        L[i] = s * Math.cos(pan * Math.PI / 2) * 1.41; R[i] = s * Math.sin(pan * Math.PI / 2) * 1.41;
      }
      return { L, R };
    }
  },
  pulo: {
    uso: "o objeto que pula quando algo cai dentro (P.pula, S.recolhe): boing curto e redondo", vol: 0.28,
    f(v, dur) {
      const r = prng(151 + v * 7), D = dur || 0.26, n = N(D), L = new Float32Array(n), f0 = lerp(170, 230, r()); let fase = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR, f = f0 * (1 + 1.1 * (1 - Math.exp(-t / 0.03)) * Math.exp(-t / 0.12)) * (1 + 0.04 * Math.sin(2 * Math.PI * 22 * t));
        fase += 2 * Math.PI * f / SR;
        L[i] = (Math.sin(fase) + 0.25 * Math.sin(2 * fase)) * Math.min(1, t / 0.004) * Math.exp(-t / 0.08);
      }
      return { L, R: L.slice() };
    }
  },
  conquista: {
    uso: "desbloqueio, meta batida, o selo que confirma: arpejo que sobe (uma vez por vídeo)", vol: 0.28,
    f(v, dur) {
      const r = prng(157 + v * 13), D = dur || 1.0, n = N(D), L = new Float32Array(n), R = new Float32Array(n);
      const raiz = [523.25, 587.33, 659.25][v % 3], notas = [1, 1.26, 1.498, 2].map((k, j) => ({ f: raiz * k, t0: j * lerp(0.06, 0.08, r()), p: 0.3 + 0.13 * j }));
      for (let i = 0; i < n; i++) {
        const t = i / SR; let l = 0, rr = 0;
        for (const nt of notas) { if (t < nt.t0) continue; const tt = t - nt.t0, s = (Math.sin(2 * Math.PI * nt.f * tt) + 0.35 * Math.sin(2 * Math.PI * nt.f * 2.01 * tt) * Math.exp(-tt / 0.08)) * Math.exp(-tt / 0.32) * Math.min(1, tt / 0.003); l += s * (1 - nt.p); rr += s * nt.p; }
        L[i] = l * 0.4; R[i] = rr * 0.4;
      }
      return { L: reverb(L, 0.24), R: reverb(R, 0.24, 1.05) };
    }
  },
  carimbo: {
    uso: "carimbo, selo que bate na folha: tranco seco de borracha (junto com S.impacto)", vol: 0.5,
    f(v, dur) {
      const r = prng(163 + v * 19), D = dur || 0.42, n = N(D), L = new Float32Array(n);
      const lp = biquad("lp"), bp = biquad("bp"), f = lerp(80, 96, r()), fm = lerp(380, 460, r()); let fase = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR, x = r() * 2 - 1; fase += 2 * Math.PI * f * (1 + 1.4 * Math.exp(-t / 0.01)) / SR;
        L[i] = Math.tanh((Math.sin(fase) * Math.exp(-t / 0.09) * 1.3 + lp(x, 3000) * Math.exp(-t / 0.006) * 1.3 + bp(x, fm, 3) * Math.exp(-t / 0.025) * 2.2) * 1.5);
      }
      return { L: reverb(L, 0.1, 0.7), R: reverb(L, 0.1, 0.74) };
    }
  },
  check: {
    uso: "item marcado como feito, visto da mensagem: dois toques agudos e curtos", vol: 0.3,
    f(v, dur) {
      const r = prng(167 + v * 41), D = dur || 0.32, n = N(D), L = new Float32Array(n), f1 = lerp(1650, 1900, r()), f2 = f1 * 1.335;
      for (let i = 0; i < n; i++) {
        const t = i / SR; let s = 0;
        for (const [f, t0] of [[f1, 0], [f2, 0.07]]) { if (t < t0) continue; const tt = t - t0; s += (Math.sin(2 * Math.PI * f * tt) + 0.4 * Math.sin(6 * Math.PI * f * tt) * Math.exp(-tt / 0.01)) * Math.exp(-tt / 0.06) * Math.min(1, tt / 0.002); }
        L[i] = s * 0.5;
      }
      return { L: reverb(L, 0.12), R: reverb(L, 0.12, 1.04) };
    }
  },
  mensagem: {
    uso: "balão que chega no chat ou no direct: o estouro de bolha (o sino de alerta é a notificacao)", vol: 0.34,
    f(v, dur) {
      const r = prng(173 + v * 11), D = dur || 0.18, n = N(D), L = new Float32Array(n), a = lerp(380, 460, r()), b = a * lerp(2.1, 2.5, r()); let fase = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR; fase += 2 * Math.PI * logLerp(a, b, Math.min(1, t / 0.035)) / SR;
        L[i] = Math.sin(fase) * Math.min(1, t / 0.002) * Math.exp(-t / 0.045);
      }
      return { L, R: L.slice() };
    }
  },
  tecla: {
    uso: "uma tecla só: letra grande que aparece, Enter, enviar (para a frase inteira, digitacao)", vol: 0.36,
    f(v, dur) {
      const r = prng(179 + v * 29), D = dur || 0.09, n = N(D), L = new Float32Array(n), hp = biquad("hp"), bp = biquad("bp"), lp = biquad("lp"), f = lerp(2000, 2900, r()), fc = lerp(260, 340, r());
      for (let i = 0; i < n; i++) {
        const t = i / SR - 0.004, x = r() * 2 - 1; if (t < 0) continue;          // 4 ms de folga: a borda do arquivo não come o ataque
        const volta = t > 0.035 ? Math.exp(-(t - 0.035) / 0.004) * 0.45 : 0;
        L[i] = hp(x, 2000) * (Math.exp(-t / 0.0015) + volta) * 0.8 + bp(x, f, 7) * Math.exp(-t / 0.01) * 2.4 + lp(x, fc) * Math.exp(-t / 0.02) * 1.6;
      }
      return { L, R: L.slice() };
    }
  },
  janela: {
    uso: "janela, tela ou telefone que atravessa o quadro: passagem com o tom que cai (Doppler)", vol: 0.34,
    f(v, dur) {
      const r = prng(181 + v * 37), D = dur || lerp(0.45, 0.6, r()), n = N(D), L = new Float32Array(n), R = new Float32Array(n);
      const bp = biquad("bp"), bp2 = biquad("bp"), dir = r() < 0.5 ? 1 : -1, f0 = lerp(620, 760, r()); let fase = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n, x = r() * 2 - 1, perto = Math.exp(-Math.pow((u - 0.5) / 0.2, 2));
        fase += 2 * Math.PI * f0 * (1.18 - 0.36 / (1 + Math.exp(-(u - 0.5) * 14))) / SR;
        const s = (bp(x, logLerp(900, 4200, perto), 1.2) * 1.8 + Math.sin(fase) * 0.22) * perto, corpo = bp2(x, 300, 0.8) * perto * 0.5;
        const pan = 0.5 + 0.48 * dir * Math.tanh((u - 0.5) * 5);
        L[i] = (s + corpo) * Math.cos(pan * Math.PI / 2) * 1.41; R[i] = (s + corpo) * Math.sin(pan * Math.PI / 2) * 1.41;
      }
      return { L, R };
    }
  },
  virada: {
    uso: "carta, placa ou cartão que vira (S.contagem com material carta): dois raspões rápidos", vol: 0.3,
    f(v, dur) {
      const r = prng(191 + v * 3), D = dur || 0.16, n = N(D), L = new Float32Array(n), hp = biquad("hp"), bp = biquad("bp"), d2 = lerp(0.04, 0.06, r());
      for (let i = 0; i < n; i++) {
        const t = i / SR, x = r() * 2 - 1, e = Math.exp(-t / 0.012) + (t > d2 ? Math.exp(-(t - d2) / 0.018) * 0.8 : 0);
        L[i] = (hp(x, 1800) * 0.9 + bp(x, 2600, 1.5) * 1.2) * e;
      }
      return { L, R: L.slice() };
    }
  },
  sino: {
    uso: "o fim da chamada, o presente que chegou: sino limpo e longo (uma vez por vídeo)", vol: 0.24,
    f(v, dur) {
      const r = prng(197 + v * 5), D = dur || 1.4, n = N(D), L = new Float32Array(n), f = [1046.5, 1174.66, 987.77][v % 3] * lerp(0.995, 1.005, r());
      const parc = [[1, 1, 0.9], [2.76, 0.45, 0.45], [5.4, 0.25, 0.2], [8.93, 0.12, 0.1]];
      for (let i = 0; i < n; i++) { const t = i / SR; let s = 0; for (const [k, a, d] of parc) s += Math.sin(2 * Math.PI * f * k * t) * a * Math.exp(-t / d); L[i] = s * Math.min(1, t / 0.002) * 0.4; }
      return { L: reverb(L, 0.25, 1.1), R: reverb(L, 0.25, 1.16) };
    }
  }
};

// Variação automática: do 2º uso em diante o mesmo som sai com tom e brilho um pouco diferentes (até uns 5% no tom,
// para cima ou para baixo conforme o uso), além da semente nova. Dois sons iguais seguidos nunca soam idênticos.
function variar({ L, R }, v) {
  if (v <= 1) return { L, R };
  const k = 1 + 0.05 * Math.sin(v * 2.399), b = 0.35 * Math.cos(v * 1.7);
  const n = Math.max(2, Math.floor(L.length / k)), oL = new Float32Array(n), oR = new Float32Array(n);
  let sL = 0, sR = 0; const a = 1 - Math.exp(-2 * Math.PI * 2500 / SR);
  for (let i = 0; i < n; i++) {
    const x = i * k, j = Math.min(L.length - 1, Math.floor(x)), fr = x - Math.floor(x), j2 = Math.min(L.length - 1, j + 1);
    const l = L[j] + (L[j2] - L[j]) * fr, rr = R[j] + (R[j2] - R[j]) * fr;
    sL += a * (l - sL); sR += a * (rr - sR);
    oL[i] = l + b * (l - sL); oR[i] = rr + b * (rr - sR);     // b > 0 mais brilho, b < 0 mais escuro
  }
  return { L: oL, R: oR };
}

// Com narração: efeito no meio de uma palavra briga com a voz. Devolve a palavra em que o instante cai (longe das
// bordas, 0,06 s), ou null.
function lerFala(pasta) {
  const arq = join(pasta, "assets", "fala.js");
  if (!existsSync(arq)) return null;
  try { const m = readFileSync(arq, "utf8").match(/window\.FALA\s*=\s*([\s\S]*?);\s*$/m); return m ? JSON.parse(m[1]).palavras || null : null; } catch { return null; }
}
function noMeioDaPalavra(palavras, t) {
  if (!palavras) return null;
  for (const [w, a, b] of palavras) if (t > a + 0.06 && t < b - 0.06) return w;
  return null;
}


// ------------------------------------------------------------------ trilha (a pulsação do vídeo)
// Bumbo, palma, chimbal, baixo e um acorde, num andamento e num clima, sintetizados aqui. A batida 1 cai no instante 0
// da trilha, então a grade de "sons.mjs grade" é a mesma do áudio. "quebras" são instantes (s, da trilha) em que a
// bateria e o baixo param por uma batida antes e voltam com um prato: o respiro antes da revelação.
const CLIMAS = {
  pulso: { acordes: [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]], raiz: [110, 87.31, 130.81, 98], bumbo: [0, 1, 2, 3], palma: [1, 3], chimbal: 2, baixo: "contratempo" },
  quente: { acordes: [[174.61, 220, 261.63], [261.63, 329.63, 392], [220, 261.63, 329.63], [196, 246.94, 293.66]], raiz: [87.31, 130.81, 110, 98], bumbo: [0, 2.5], palma: [1, 3], chimbal: 2, baixo: "longo" },
  tenso: { acordes: [[220, 261.63, 329.63], [220, 261.63, 329.63], [174.61, 220, 261.63], [164.81, 207.65, 246.94]], raiz: [110, 110, 87.31, 82.41], bumbo: [0, 1, 2, 3], palma: [1, 3], chimbal: 4, baixo: "galope" }
};
function sintetizarTrilha({ bpm = 112, clima = "pulso", dur = 15, quebras = [], semente = 7 }) {
  const C = CLIMAS[clima] || CLIMAS.pulso, B = 60 / bpm, n = N(dur), L = new Float32Array(n), R = new Float32Array(n);
  const r = prng(semente), mudo = (t) => quebras.some((q) => t >= q - B && t < q - 0.005);
  const soma = (buf, ini, amp, pan, f) => {           // escreve um evento (f(t) devolve a amostra) a partir de ini
    const i0 = Math.max(0, N(ini)); const gl = amp * Math.cos(pan * Math.PI / 2) * 1.41, gr = amp * Math.sin(pan * Math.PI / 2) * 1.41;
    for (let i = i0, k = 0; i < n; i++, k++) { const v = f(k / SR); if (v === null) break; L[i] += v * gl; R[i] += v * gr; }
  };
  const batidas = Math.ceil(dur / B) + 1, kicks = [];
  for (let b = 0; b < batidas; b++) {
    const t0 = b * B, compasso = Math.floor(b / 4), naBarra = b % 4;
    // bumbo
    for (const pos of C.bumbo) if (Math.floor(pos) === naBarra) {
      const t = t0 + (pos % 1) * B; if (t >= dur || mudo(t)) continue; kicks.push(t);
      let fase = 0; const hp = biquad("hp"), rr = prng(b * 7 + 1);
      soma(null, t, 0.95, 0.5, (x) => { if (x > 0.45) return null; fase += 2 * Math.PI * (48 + 120 * Math.exp(-x / 0.028)) / SR; return Math.sin(fase) * Math.exp(-x / 0.2) + hp(rr() * 2 - 1, 3000) * Math.exp(-x / 0.002) * 0.3; });
    }
    // palma
    if (C.palma.includes(naBarra) && !mudo(t0)) {
      const bp = biquad("bp"), rr = prng(b * 13 + 5); let fase = 0;
      soma(null, t0, 0.3, 0.55, (x) => { if (x > 0.22) return null; fase += 2 * Math.PI * 185 / SR; const env = Math.exp(-x / 0.055) * (x < 0.012 ? 0.6 + 0.4 * Math.sin(x * 800) : 1); return bp(rr() * 2 - 1, 1600, 0.9) * env * 2.2 + Math.sin(fase) * Math.exp(-x / 0.04) * 0.25; });
    }
    // chimbal
    for (let k = 0; k < C.chimbal; k++) {
      const t = t0 + k * B / C.chimbal; if (t >= dur || mudo(t)) continue;
      const aberto = naBarra === 3 && k === C.chimbal - 1, hp = biquad("hp"), rr = prng(b * 31 + k);
      const ac = k % 2 ? 1 : 0.6;
      soma(null, t, 0.16 * ac, 0.35 + 0.3 * r(), (x) => { if (x > (aberto ? 0.3 : 0.08)) return null; return hp(rr() * 2 - 1, 7500) * Math.exp(-x / (aberto ? 0.07 : 0.02)); });
    }
    // baixo
    const raiz = C.raiz[compasso % 4];
    const notas = C.baixo === "contratempo" ? [[0.5, 0.42]] : C.baixo === "galope" ? [[0, 0.22], [0.5, 0.22], [0.75, 0.2]] : naBarra % 2 === 0 ? [[0, 1.8]] : [];
    for (const [off, len] of notas) {
      const t = t0 + off * B; if (t >= dur || mudo(t)) continue;
      const lp = biquad("lp"), d = len * B; let fase = 0;
      soma(null, t, 0.42, 0.5, (x) => { if (x > d + 0.03) return null; fase += 2 * Math.PI * raiz / SR;
        const onda = Math.sin(fase) + 0.5 * Math.sin(2 * fase) + 0.28 * Math.sin(3 * fase) + 0.15 * Math.sin(4 * fase);
        const env = Math.min(1, x / 0.006) * (x < d ? 1 - 0.35 * (x / d) : Math.max(0, 1 - (x - d) / 0.03));
        return lp(onda, 900) * env * 0.6; });
    }
    // acorde (um por compasso)
    if (naBarra === 0) {
      const acorde = C.acordes[compasso % 4], d = 4 * B;
      acorde.forEach((f0, v) => [-1, 1].forEach((lado) => {
        const lp = biquad("lp"), f = f0 * (1 + lado * 0.003); let fase = r() * 6.28;
        soma(null, t0, 0.07, 0.5 + lado * 0.25, (x) => { if (x > d + 0.4) return null; fase += 2 * Math.PI * f / SR;
          let o = 0; for (let h = 1; h <= 7; h++) o += Math.sin(h * fase) / h;
          const env = Math.min(1, x / 0.25) * (x < d ? 1 : Math.max(0, 1 - (x - d) / 0.4));
          return lp(o, 1300 + 400 * Math.sin(x * 1.3 + v)) * env; });
      }));
    }
  }
  // prato na volta de cada quebra
  for (const q of quebras) if (q < dur) { const hp = biquad("hp"), rr = prng(Math.round(q * 100)); soma(null, q, 0.3, 0.5, (x) => (x > 1.4 ? null : hp(rr() * 2 - 1, 4500) * Math.exp(-x / 0.45))); }
  // o bumbo empurra o resto (sidechain) e a ponta some no fim
  const env = new Float32Array(n).fill(1);
  for (const k of kicks) for (let i = N(k), j = 0; i < n && j < N(0.3); i++, j++) env[i] = Math.min(env[i], 1 - 0.45 * Math.exp(-(j / SR) / 0.09));
  const fimFade = Math.min(1.2, dur / 4);
  for (let i = 0; i < n; i++) {
    const t = i / SR, g = (t > dur - fimFade ? Math.max(0, (dur - t) / fimFade) : 1) * Math.min(1, t / 0.02);
    L[i] = Math.tanh(L[i] * (0.7 + 0.3 * env[i]) * 1.3) * g; R[i] = Math.tanh(R[i] * (0.7 + 0.3 * env[i]) * 1.3) * g;
  }
  return { L, R };
}

// ------------------------------------------------------------------ arquivo
function normalizar({ L, R }, picoDb = -2) {
  let m = 0; for (let i = 0; i < L.length; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i]));
  const g = m > 0 ? db(picoDb) / m : 1;
  for (let i = 0; i < L.length; i++) { L[i] *= g; R[i] *= g; }
  // pequena rampa no começo e no fim, para não estalar
  const r = Math.min(N(0.003), L.length >> 2);
  for (let i = 0; i < r; i++) { const k = i / r; L[i] *= k; R[i] *= k; L[L.length - 1 - i] *= k; R[R.length - 1 - i] *= k; }
  return { L, R };
}
// O pico que o ouvido sente: a janela de 20 ms com mais energia.
function picoSentido({ L, R }) {
  const w = N(0.02); let melhor = 0, onde = 0, soma = 0;
  const e = new Float32Array(L.length); for (let i = 0; i < L.length; i++) e[i] = L[i] * L[i] + R[i] * R[i];
  for (let i = 0; i < L.length; i++) { soma += e[i]; if (i >= w) soma -= e[i - w]; if (soma > melhor) { melhor = soma; onde = i - (w >> 1); } }
  return Math.max(0, onde) / SR;
}
function wav({ L, R }) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 4, 4); b.write("WAVE", 8); b.write("fmt ", 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
    b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4);
  }
  return b;
}
export function gerar(tipo, v = 1, dur) {
  const rc = RECEITAS[tipo];
  if (!rc) throw new Error(`Som desconhecido: ${tipo}. Rode "node sons.mjs lista".`);
  const s = normalizar(variar(rc.f(v, dur), v), tipo === "picote" ? -5 : -2);
  const d = s.L.length / SR;
  const pico = rc.alinha === "inicio" ? 0 : rc.alinha === "fim" ? d - 0.02 : picoSentido(s);
  return { buf: wav(s), pico, dur: d };
}

function duracaoArquivo(arq) {
  const fp = ffprobe();
  if (!fp) return null;
  const r = rodar(fp, ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", arq]);
  const d = Number(r.saida.trim()); return Number.isFinite(d) ? d : null;
}

// ------------------------------------------------------------------ colocar no projeto
function colocar(pasta) {
  const p = lerProjeto(resolve(pasta));
  let lista;
  try { lista = (function () { const m = p.html.match(/(?:const|let|var)\s+SONS\s*=\s*(\[[\s\S]*?\])\s*;/); return m ? Function('"use strict"; return (' + m[1] + ");")() : null; })(); }
  catch (e) { sair("Não consegui ler a tabela SONS: " + e.message); }
  if (!lista) sair("O index.html não tem a tabela SONS (const SONS = [ ... ];). Veja referencias/montagem.md.");
  if (!p.duracao) sair("A composição precisa de data-duration na raiz.");
  if (!/<!-- sons:inicio -->[\s\S]*<!-- sons:fim -->/.test(p.html)) sair("Faltam as marcas <!-- sons:inicio --> e <!-- sons:fim --> dentro da raiz da composição.");

  const dirSons = join(p.pasta, "assets", "sons"); mkdirSync(dirSons, { recursive: true });
  const usados = {}, tags = [], relatorio = [], palavras = lerFala(p.pasta);
  lista.forEach((it, k) => {
    const id = "som-" + String(k + 1).padStart(2, "0");
    if (it.som === "musica") {
      const arq = join(p.pasta, it.arquivo || "");
      if (!it.arquivo || !existsSync(arq)) { relatorio.push(`${id}: música não encontrada (${it.arquivo}); ficou de fora`); return; }
      const ini = it.de != null ? tempo(p.T, it.de) : 0, fim = it.ate != null && it.ate !== "fim" ? tempo(p.T, it.ate) : p.duracao;
      const d = Math.max(0.1, fim - ini), vol = it.vol ?? 0.3, saida = Math.min(1.2, d / 4);
      const auto = JSON.stringify({ version: 1, lanes: [{ target: "volume", points: [{ t: 0, v: 0 }, { t: 0.4, v: vol }, { t: +(d - saida).toFixed(3), v: vol }, { t: +d.toFixed(3), v: 0 }] }] });
      tags.push(`<audio id="${id}" src="${it.arquivo}" data-start="${ini.toFixed(3)}" data-duration="${d.toFixed(3)}" data-track-index="${40 + k}" data-volume="1" data-automation='${auto}'></audio>`);
      relatorio.push(`${id}: música ${it.arquivo} de ${ini.toFixed(2)} a ${fim.toFixed(2)} s, volume ${vol}`);
      return;
    }
    if (it.som === "trilha") {
      const ini = it.de != null ? tempo(p.T, it.de) : 0, fim = it.ate != null && it.ate !== "fim" ? tempo(p.T, it.ate) : p.duracao;
      const d = Math.max(0.5, fim - ini), bpm = Number(it.bpm) || 112, clima = CLIMAS[it.clima] ? it.clima : "pulso";
      const quebras = (it.quebras || []).map((q) => tempo(p.T, q) - ini).filter((q) => q > 0 && q < d);
      const nome = `trilha-${bpm}-${clima}.wav`;
      writeFileSync(join(dirSons, nome), wav(normalizar(sintetizarTrilha({ bpm, clima, dur: d, quebras }), -2)));
      const vol = it.vol ?? 0.2;
      tags.push(`<audio id="${id}" src="assets/sons/${nome}" data-start="${ini.toFixed(3)}" data-duration="${d.toFixed(3)}" data-track-index="${40 + k}" data-volume="${vol}"></audio>`);
      relatorio.push(`${id}: trilha ${clima} a ${bpm} bpm de ${ini.toFixed(2)} a ${fim.toFixed(2)} s (batida de ${(60 / bpm).toFixed(3)} s${quebras.length ? `, quebras em ${quebras.map((q) => (q + ini).toFixed(2)).join(", ")} s` : ""}), volume ${vol}`);
      return;
    }
    if (!RECEITAS[it.som]) sair(`Item ${k + 1} da tabela SONS: som desconhecido "${it.som}". Rode "node sons.mjs lista".`);
    const t = tempo(p.T, it.em);
    usados[it.som] = (usados[it.som] || 0) + 1;
    const v = it.variacao || usados[it.som];
    const nome = `${it.som}-${v}${it.dur ? "-" + String(it.dur).replace(".", "_") : ""}.wav`, arq = join(dirSons, nome);
    const g = gerar(it.som, v, it.dur);
    writeFileSync(arq, g.buf);
    let ini = t - g.pico, corte = 0;
    if (ini < 0) { corte = -ini; ini = 0; }
    let dur = g.dur - corte;
    if (ini >= p.duracao) { relatorio.push(`${id}: ${it.som} em ${t.toFixed(2)} s passa do fim do vídeo; ficou de fora`); return; }
    if (ini + dur > p.duracao) dur = p.duracao - ini;
    let vol = it.vol ?? RECEITAS[it.som].vol;
    const w = noMeioDaPalavra(palavras, t);
    let aviso = "";
    if (w && it.vol == null && vol > 0.28) { vol = 0.28; aviso = ` (baixado para 0.28: cai no meio de "${w}"; leve para a borda da palavra ou deixe assim)`; }
    else if (w && vol > 0.3) aviso = ` (cai no meio de "${w}" com vol ${vol}: a voz perde; use 0.26 a 0.3 ou mude o instante)`;
    tags.push(`<audio id="${id}" src="assets/sons/${nome}" data-start="${ini.toFixed(3)}" data-duration="${dur.toFixed(3)}"${corte ? ` data-media-start="${corte.toFixed(3)}"` : ""} data-track-index="${40 + k}" data-volume="${vol}"></audio>`);
    relatorio.push(`${id}: ${it.som} (variação ${v}) com o pico em ${t.toFixed(2)} s, volume ${vol}${aviso}`);
  });
  const bloco = "<!-- sons:inicio -->\n  " + tags.join("\n  ") + "\n  <!-- sons:fim -->";
  const novo = p.html.replace(/<!-- sons:inicio -->[\s\S]*?<!-- sons:fim -->/, bloco);
  writeFileSync(p.arq, novo);
  console.log(relatorio.join("\n"));
  console.log(`\n${tags.length} sons no index.html.`);
}

const a = args();
const cmd = a._[0];
if (cmd === "lista") {
  for (const [k, r] of Object.entries(RECEITAS)) console.log(`${k.padEnd(12)} volume ${String(r.vol).padEnd(5)} ${r.uso}`);
  console.log(`${"trilha".padEnd(12)} volume 0.2   a pulsação do vídeo: { som: "trilha", bpm: 112, clima: "pulso" | "quente" | "tenso", quebras: ["revela"] }`);
  console.log(`${"musica".padEnd(12)} volume 0.3   arquivo da pessoa, com direito de uso: { som: "musica", arquivo: "assets/musica.mp3", vol: 0.3 }`);
} else if (cmd === "colocar") {
  if (!a._[1]) sair("Uso: node sons.mjs colocar <pasta do projeto>");
  colocar(a._[1]);
} else if (cmd === "grade") {
  const bpm = Number(a.bpm) || 112, dur = Number(a.duracao) || 15, de = Number(a.de) || 0, B = 60 / bpm;
  console.log(`Batida de ${B.toFixed(3)} s a ${bpm} bpm. Ponha as trocas e as batidas fortes nestes instantes (1ª batida de cada compasso é a mais forte):`);
  for (let c = 0; de + c * 4 * B < dur; c++) console.log(`compasso ${String(c + 1).padStart(2)}: ` + [0, 1, 2, 3].map((k) => de + (c * 4 + k) * B).filter((t) => t < dur).map((t) => t.toFixed(2)).join("  "));
} else if (cmd === "trilha") {
  if (!a._[1]) sair("Uso: node sons.mjs trilha <saida.wav> [--bpm 112] [--clima pulso] [--duracao 15]");
  writeFileSync(a._[1], wav(normalizar(sintetizarTrilha({ bpm: Number(a.bpm) || 112, clima: a.clima || "pulso", dur: Number(a.duracao) || 15, quebras: a.quebras ? String(a.quebras).split(",").map(Number) : [] }), -2)));
  console.log(a._[1]);
} else if (cmd === "gerar") {
  if (!a._[1] || !a._[2]) sair("Uso: node sons.mjs gerar <tipo> <saida.wav> [--variacao 2] [--dur 0.6]");
  const g = gerar(a._[1], Number(a.variacao) || 1, a.dur ? Number(a.dur) : undefined);
  writeFileSync(a._[2], g.buf);
  console.log(`${a._[2]}: ${g.dur.toFixed(3)} s, pico em ${g.pico.toFixed(3)} s`);
} else {
  sair("Uso: node sons.mjs lista | colocar <projeto> | grade --bpm 112 --duracao 18 | trilha <saida.wav> | gerar <tipo> <saida.wav>");
}
