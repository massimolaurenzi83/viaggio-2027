# Album: servizio degli originali sull'HP

Riceve dal telefono le foto in qualità originale e le salva in `~/album-viaggio/originali/`.
Lo installa Claude sull'HP alla messa in linea; a Ciccio resta solo attivare l'indirizzo pubblico.

- Installato il 15/12/2026: servizio di sistema `album-viaggio` (`/etc/systemd/system/album-viaggio.service`, utente hplab), codice in `~/album-viaggio/servizio/server.mjs`, variabili in `~/album-viaggio/servizio/ambiente` (SUPABASE_URL, SUPABASE_ANON_KEY pubblica, ORIGINI=https://massimolaurenzi83.github.io, PORTA=8787).
- Indirizzo pubblico: **Tailscale Funnel sulla porta 8443** (`sudo tailscale funnel --bg --yes --https=8443 http://127.0.0.1:8787`), gratuito e senza aprire porte del router.
  **Non usare la 443**: lì c'è il NAS di casa (radice) e `/libri`.
  L'indirizzo `https://hplab.taile5469d.ts.net:8443` va nella variabile GitHub `VITE_ALBUM_HP`.
- Per aggiornare il codice: ricopiare `server.mjs` dal PC e `sudo systemctl restart album-viaggio`.
- Senza `VITE_ALBUM_HP` l'album funziona lo stesso: gli originali semplicemente non vengono messi in coda.
- Sicurezza: accetta solo POST con un token di accesso valido del progetto Supabase, id UUID, massimo 60 MB, mai sovrascritture.
