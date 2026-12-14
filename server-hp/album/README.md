# Album: servizio degli originali sull'HP

Riceve dal telefono le foto in qualità originale e le salva in `~/album-viaggio/originali/`.
Lo installa Claude sull'HP alla messa in linea; a Ciccio resta solo attivare l'indirizzo pubblico.

- Avvio (servizio systemd utente `album-viaggio`):
  `SUPABASE_URL=… SUPABASE_ANON_KEY=… ORIGINI=https://<utente>.github.io PORTA=8787 node server.mjs`
- Indirizzo pubblico: **Tailscale Funnel** (`tailscale funnel 8787`), gratuito e senza aprire porte del router.
  L'indirizzo `https://<hp>.<tailnet>.ts.net` va nella variabile GitHub `VITE_ALBUM_HP`.
- Senza `VITE_ALBUM_HP` l'album funziona lo stesso: gli originali semplicemente non vengono messi in coda.
- Sicurezza: accetta solo POST con un token di accesso valido del progetto Supabase, id UUID, massimo 60 MB, mai sovrascritture.
