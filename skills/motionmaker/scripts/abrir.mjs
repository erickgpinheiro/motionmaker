#!/usr/bin/env node
// Abre um arquivo (imagem, vídeo, página) no programa padrão do computador da pessoa.
//   node abrir.mjs <arquivo ou endereço>
// MOTIONMAKER_SEM_JANELA=1 só imprime o caminho (para testes sem tela).
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const alvo = process.argv[2];
if (!alvo) { console.error("Uso: node abrir.mjs <arquivo>"); process.exit(1); }
const ehEndereco = /^https?:\/\//.test(alvo);
const caminho = ehEndereco ? alvo : resolve(alvo);
if (!ehEndereco && !existsSync(caminho)) { console.error("Não achei: " + caminho); process.exit(1); }
console.log(caminho);
if (process.env.MOTIONMAKER_SEM_JANELA === "1") process.exit(0);

let cmd, a;
if (process.platform === "darwin") { cmd = "open"; a = [caminho]; }
else if (process.platform === "win32") { cmd = "cmd"; a = ["/c", "start", "", caminho]; }
else { cmd = "xdg-open"; a = [caminho]; }
const p = spawn(cmd, a, { detached: true, stdio: "ignore", windowsHide: true });
p.on("error", () => {});
p.unref();
