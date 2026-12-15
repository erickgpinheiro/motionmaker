#!/usr/bin/env node
// A pessoa recortada: tirar o fundo da gravação e medir onde o rosto fica, para o texto nunca cair nele.
//
//   node pessoa.mjs recortar <gravação.mp4> [--saida assets/pessoa/pessoa.webm]
//       tira o fundo no computador dela, com o modelo local do motor (sem chave, sem custo, sem internet depois do
//       primeiro uso, que baixa o modelo). Sai um .webm com transparência. Avatar que ela já tenha com fundo
//       transparente (webm ou mov) não precisa disso.
//   node pessoa.mjs medir <pessoa.webm|.mov> [--em 2]
//       lê o recorte num quadro e diz o alto da cabeça, o queixo e o meio do rosto, em px do quadro do vídeo.
//       Vai para S.pessoa({ rosto: { topo, queixo } }).
import { ffmpeg, ffprobe, motor, rodar, existsSync, mkdirSync, dirname, resolve, args, sair } from "./lib/comum.mjs";

const a = args();
const [acao, arq] = a._;
if (!acao || !arq) sair("Uso: node pessoa.mjs recortar <gravação.mp4> [--saida assets/pessoa/pessoa.webm] | medir <pessoa.webm> [--em 2]");
if (!existsSync(arq)) sair("Não achei " + arq);

if (acao === "recortar") {
  const saida = resolve(a.saida || "assets/pessoa/pessoa.webm");
  mkdirSync(dirname(saida), { recursive: true });
  const r = motor(["remove-background", resolve(arq), "-o", saida, "--quality", "best"], { eco: true });
  if (r.codigo !== 0) sair("O recorte falhou (detalhe acima). Gravação com fundo liso e a pessoa bem iluminada recorta melhor.", r.codigo);
  console.log("Recorte pronto: " + saida + "\nAgora: node pessoa.mjs medir " + saida);
} else if (acao === "medir") {
  const ff = ffmpeg(); if (!ff) sair("Sem ffmpeg: rode node motor.mjs instalar.");
  const em = String(Number(a.em || 2));
  const W = 270, H = 480;                     // mede em 1/4 (um quadro vertical 1080x1920); a conta volta para o tamanho real
  const dec = /\.webm$/i.test(arq) ? ["-c:v", "libvpx-vp9"] : [];   // o alfa do webm só vem com este decodificador
  const pr = rodar(ffprobe() || "ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", arq]);
  const [vw, vh] = (pr.saida || "1080,1920").trim().split(",").map(Number);
  const r = rodar(ff, ["-v", "error", "-ss", em, ...dec, "-i", arq, "-frames:v", "1", "-vf", `alphaextract,scale=${W}:${H}`, "-f", "rawvideo", "-pix_fmt", "gray", "-"], { binario: true });
  if (r.codigo !== 0 || r.bruto.length < W * H) sair("Não consegui ler o alfa desse vídeo. Ele tem fundo transparente? (" + r.erro.trim().split("\n").pop() + ")");
  const px = r.bruto, larg = [];
  for (let y = 0; y < H; y++) {
    let x0 = -1, x1 = -1;
    for (let x = 0; x < W; x++) if (px[y * W + x] > 128) { if (x0 < 0) x0 = x; x1 = x; }
    larg.push(x0 < 0 ? null : [x0, x1, x1 - x0]);
  }
  const topo = larg.findIndex((l) => l && l[2] > 4);
  if (topo < 0) sair("O quadro está todo transparente. Tente outro instante (--em).");
  if (topo === 0) console.warn("Aviso: a cabeça encosta no alto do quadro; a medida do topo não é confiável.");
  // cabeça: a linha mais larga logo abaixo do topo; queixo: a linha mais estreita (pescoço) antes dos ombros
  let maxL = 0, yMax = topo;
  for (let y = topo; y < Math.min(H, topo + H * 0.2); y++) if (larg[y] && larg[y][2] > maxL) { maxL = larg[y][2]; yMax = y; }
  let queixo = Math.min(H - 1, topo + Math.round(maxL * 1.3)), minL = Infinity, achou = false;
  for (let y = yMax; y < H; y++) {
    const l = larg[y]; if (!l) continue;
    if (l[2] > maxL * 1.3) break;            // chegou nos ombros
    if (l[2] < maxL * 0.8 && l[2] < minL) { minL = l[2]; queixo = y; achou = true; }
  }
  const k = vh / H, cx = Math.round(((larg[yMax][0] + larg[yMax][1]) / 2) * (vw / W));
  const rosto = { topo: Math.round(topo * k), queixo: Math.round(queixo * k), x: cx };
  console.log(JSON.stringify(rosto));
  console.log(achou ? `No S.pessoa: S.pessoa({ rosto: { topo: ${rosto.topo}, queixo: ${rosto.queixo} } })`
    : "Aviso: não achei o pescoço (ombros fora do quadro?); o queixo é uma estimativa. Confira num quadro.");
} else sair("Ação desconhecida: " + acao + " (recortar ou medir)");
