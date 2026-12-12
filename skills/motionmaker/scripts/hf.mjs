#!/usr/bin/env node
// Roda um comando do motor de render na versão fixa do MotionMaker, com o ffmpeg certo e sem instalar nada a mais.
//   node hf.mjs <comando> [opções]     ex.: node hf.mjs check   |   node hf.mjs snapshot --at 1.2,3.4
// Rode de dentro da pasta do projeto (a que tem o index.html), ou passe a pasta como argumento quando o comando aceita.
import { motor } from "./lib/comum.mjs";

const r = motor(process.argv.slice(2), { cwd: process.cwd(), eco: true });
process.exit(r.codigo);
