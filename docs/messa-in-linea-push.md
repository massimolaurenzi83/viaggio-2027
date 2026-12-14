# Notifiche push: cosa fare alla messa in linea (lo fa Ciccio)

Questi passaggi si fanno una volta sola, alla fine, insieme all'applicazione del file SQL delle migrazioni.

1. **Variabile pubblica su GitHub**: Settings → Secrets and variables → Actions → Variables → `VITE_VAPID_PUBLIC` = il valore che trovi in `.env.local` sul PC.
2. **Segreti su Supabase** (Project Settings → Edge Functions → Secrets):
   - `VAPID_PUBLIC` = lo stesso valore di `VITE_VAPID_PUBLIC`;
   - `VAPID_PRIVATE` = il valore di `VAPID_PRIVATE` in `.env.local` (non va mai su GitHub né in chat);
   - `VAPID_SUBJECT` = `mailto:` seguito da un tuo indirizzo email.
3. **Pubblicare la funzione** `invia-push` (cartella `supabase/functions/invia-push`): dal PC, con la Supabase CLI collegata al progetto, `supabase functions deploy invia-push --no-verify-jwt`. Claude ti guida passo passo quando arriviamo lì.
4. **Sveglia ogni 15 minuti** (SQL Editor di Supabase). Nella chiamata serve la chiave di servizio: si salva prima nel Vault, così non resta scritta nel testo del job.
   ```sql
   create extension if not exists pg_cron;
   create extension if not exists pg_net;
   select vault.create_secret('<SERVICE_ROLE_KEY>', 'service_role_key');
   select cron.schedule('invia-push', '*/15 * * * *', $$
     select net.http_post(
       url := 'https://<PROGETTO>.supabase.co/functions/v1/invia-push',
       headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'))
     )
   $$);
   ```
5. **Prova**: dal telefono installato apri "Chi sei", lascia accese le notifiche e premi Avanti; poi un altro timbra un luogo: deve arrivare la notifica.
