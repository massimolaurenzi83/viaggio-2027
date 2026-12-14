#!/usr/bin/env bash
# Scarica sull'HP le foto dei luoghi indicati e riporta sul PC foto, schede aggiornate e provino.
# Uso (dal PC): bash scripts/contenuti/foto-hp.sh chichen-itza empire-state-building ...
# Una foto da cambiare: bash scripts/contenuti/foto-hp.sh --file chichen-itza "File:A.jpg" "File:B.jpg"
set -euo pipefail
RADICE="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
HP="hplab@${HP_HOST:-192.168.1.182}"
SSH=(ssh -F none -i "$HOME/.ssh/hplab_ed25519" -o UserKnownHostsFile="$HOME/.ssh/hplab_known_hosts")
DEST="progetti/viaggio-2027"

if [ "${1:-}" = "--file" ]; then
  shift; SLUG="$1"; shift
  ARGOMENTI=$(printf " %q" "$@")
  bash "$RADICE/scripts/hp.sh" "node scripts/contenuti/foto.mjs $SLUG $ARGOMENTI && node scripts/contenuti/provino.mjs $SLUG"
  SLUGS=("$SLUG")
else
  SLUGS=("$@")
  # Un luogo senza foto non blocca gli altri: lo si segnala e si va avanti.
  bash "$RADICE/scripts/hp.sh" "for s in ${SLUGS[*]}; do node scripts/contenuti/foto.mjs \$s || echo \"!! \$s: da sistemare\"; done; node scripts/contenuti/provino.mjs ${SLUGS[*]}"
fi

PERCORSI=""
for s in "${SLUGS[@]}"; do PERCORSI+=" src/contenuti/luoghi/$s.json"; [ -n "$("${SSH[@]}" "$HP" "ls -d ~/$DEST/public/foto/$s 2>/dev/null")" ] && PERCORSI+=" public/foto/$s"; done
for s in "${SLUGS[@]}"; do rm -rf "$RADICE/public/foto/$s"; done
"${SSH[@]}" "$HP" "cd ~/$DEST && tar -czf - $PERCORSI" | tar -xzf - -C "$RADICE"
mkdir -p "$RADICE/.superpowers"
"${SSH[@]}" "$HP" "cat /tmp/provino.jpg" > "$RADICE/.superpowers/provino.jpg"
echo "Riportati sul PC: ${SLUGS[*]} (provino in .superpowers/provino.jpg)"
