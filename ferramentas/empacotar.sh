#!/bin/bash
# Monta as duas saídas do MotionMaker, a partir desta pasta:
#   _saida/motionmaker.zip   o arquivo que a pessoa baixa (pasta motionmaker/ com o COMECE-AQUI.md na raiz)
#   _saida/repo/         o repositório pronto para publicar (git local, um commit, sem remoto)
#
# Uso: bash ferramentas/empacotar.sh [versao]
set -euo pipefail
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
SAIDA="$RAIZ/_saida"
VERSAO="${1:-0.1.0}"
mkdir -p "$SAIDA"

# o que vai para a pessoa: tudo menos ferramentas de quem mantém
ZIPDIR="$SAIDA/zip/motionmaker"
rm -rf "$SAIDA/zip" && mkdir -p "$ZIPDIR"
rsync -a --exclude '_saida' --exclude '.git' --exclude 'ferramentas' --exclude '.DS_Store' --exclude 'node_modules' "$RAIZ/" "$ZIPDIR/"
( cd "$SAIDA/zip" && rm -f "$SAIDA/motionmaker.zip" && zip -qr -X "$SAIDA/motionmaker.zip" motionmaker )
echo "zip: $SAIDA/motionmaker.zip ($(du -h "$SAIDA/motionmaker.zip" | cut -f1))"

# o repositório público: tudo, com um commit inicial e sem remoto
REPO="$SAIDA/repo"
rm -rf "$REPO" && mkdir -p "$REPO"
rsync -a --exclude '_saida' --exclude '.git' --exclude '.DS_Store' --exclude 'node_modules' "$RAIZ/" "$REPO/"
(
  cd "$REPO"
  git init -q -b main
  git add -A
  git -c user.name="Erick Pinheiro" -c user.email="erickgpinheiro@users.noreply.github.com" commit -q -m "MotionMaker $VERSAO"
  git tag "v$VERSAO"
)
echo "repo: $REPO ($(cd "$REPO" && git log --oneline | head -1))"
echo "Para publicar (depois do login certo no gh): cd $REPO && gh repo create erickgpinheiro/motionmaker --public --source . --push && git push --tags"
