// Funzione del server (Supabase Edge Function, Deno): prepara le notifiche programmate e manda quelle scadute.
// Chiamata ogni 15 minuti da pg_cron (vedi docs/messa-in-linea-push.md). Segreti: VAPID_PUBLIC, VAPID_PRIVATE, VAPID_SUBJECT.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'mailto:viaggio2027@example.invalid', Deno.env.get('VAPID_PUBLIC')!, Deno.env.get('VAPID_PRIVATE')!)

const oggiA = (fuso: string) => new Intl.DateTimeFormat('sv', { timeZone: fuso }).format(new Date())

Deno.serve(async (richiesta) => {
  if (richiesta.headers.get('Authorization') !== `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`) return new Response('no', { status: 401 })

  // Le notifiche programmate di oggi (idempotente: rilanciarla non crea doppioni), per data italiana e messicana.
  for (const d of new Set([oggiA('Europe/Rome'), oggiA('America/Cancun')])) await db.rpc('prepara_notifiche', { p_oggi: d })

  const { data: coda, error } = await db.rpc('da_inviare', { p_ora: new Date().toISOString() })
  if (error) return new Response(error.message, { status: 500 })
  if (!coda?.length) return Response.json({ inviate: 0 })

  const persone = [...new Set(coda.map((n: { partecipante: string }) => n.partecipante))]
  const { data: iscrizioni } = await db.from('push_subscriptions').select('endpoint, partecipante, p256dh, auth').in('partecipante', persone)
  // Una notifica si segna come inviata se almeno un telefono l'ha ricevuta, o se la persona non ha più telefoni iscritti.
  // Se tutti gli invii falliscono per un problema temporaneo, non si segna: da_inviare la ripropone dopo 10 minuti.
  const fatte: number[] = []
  for (const n of coda as { id: number; partecipante: string; tipo: string; titolo: string; testo: string; url: string }[]) {
    let riuscite = 0, temporanei = 0
    for (const s of (iscrizioni ?? []).filter((x) => x.partecipante === n.partecipante)) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ titolo: n.titolo, testo: n.testo, url: n.url, tag: n.tipo === 'gruppo' ? undefined : n.tipo }), { TTL: 6 * 3600 })
        riuscite++
      } catch (e) {
        const codice = (e as { statusCode?: number }).statusCode
        // Iscrizione scaduta o revocata: si toglie, niente tentativi infiniti.
        if (codice === 404 || codice === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint)
        else temporanei++
      }
    }
    if (riuscite > 0 || temporanei === 0) fatte.push(n.id)
  }
  await db.rpc('segna_inviate', { p_ids: fatte })
  return Response.json({ inviate: fatte.length })
})
