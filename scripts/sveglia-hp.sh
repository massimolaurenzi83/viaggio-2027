#!/usr/bin/env bash
# Installa sul server HP una sveglia per Supabase ogni giorno alle 9:17, 15:17 e 21:17 (l'HP è spento di notte fino alle 8:30) (seconda linea oltre a GitHub Actions,
# che si disattiva dopo 60 giorni senza commit). Usa solo URL e chiave anon, che sono pubbliche.
# Uso dal PC: bash scripts/sveglia-hp.sh   (legge VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY da .env.local)
set -euo pipefail
RADICE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
set -a; . "$RADICE/.env.local"; set +a
: "${VITE_SUPABASE_URL:?manca in .env.local}" "${VITE_SUPABASE_ANON_KEY:?manca in .env.local}"
HP="hplab@${HP_HOST:-192.168.1.182}"
SSH=(ssh -F none -i "$HOME/.ssh/hplab_ed25519" -o UserKnownHostsFile="$HOME/.ssh/hplab_known_hosts")
RIGA="17 9,15,21 * * * curl -fsS -X POST '$VITE_SUPABASE_URL/rest/v1/rpc/ping' -H 'apikey: $VITE_SUPABASE_ANON_KEY' -H 'Authorization: Bearer $VITE_SUPABASE_ANON_KEY' -H 'Content-Type: application/json' -d '{}' >/dev/null 2>&1 # sveglia-viaggio-2027"
"${SSH[@]}" "$HP" "(crontab -l 2>/dev/null | grep -v 'sveglia-viaggio-2027'; echo \"$RIGA\") | crontab - && crontab -l | grep -c sveglia-viaggio-2027"
