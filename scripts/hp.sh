#!/usr/bin/env bash
# Sincronizza il progetto sul server HP Lab ed esegue lì un comando.
# Uso: bash scripts/hp.sh "npm install && npx vitest run"
# Il repository vero resta su questo PC: sull'HP c'è solo una copia di lavoro.
set -euo pipefail
HP="hplab@${HP_HOST:-192.168.1.182}"
SSH=(ssh -F none -i "$HOME/.ssh/hplab_ed25519" -o UserKnownHostsFile="$HOME/.ssh/hplab_known_hosts")
DEST="${HP_DEST:-progetti/viaggio-2027}"  # HP_DEST: cartella diversa per non disturbare un altro lavoro in corso
RADICE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

"${SSH[@]}" "$HP" "mkdir -p ~/$DEST && find ~/$DEST -mindepth 1 -maxdepth 1 ! -name node_modules -exec rm -rf {} +"
tar -C "$RADICE" --exclude=./node_modules --exclude=./dist --exclude=./.git --exclude='./.env*' --exclude=./.superpowers -czf - . \
  | "${SSH[@]}" "$HP" "tar -xzf - -C ~/$DEST"
"${SSH[@]}" "$HP" "cd ~/$DEST && $*"
