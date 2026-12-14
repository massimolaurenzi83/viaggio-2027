# Phase 7 – Games, word of the day, soundtrack, countdown, push notifications

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** keep all 5 involved before and during the trip:
- passport with stamps at check-in;
- quiz after the audioguide;
- photo challenge;
- travel bingo;
- word of the day (slang / Mexican Spanish / Yucatec Maya) with pronunciation;
- a single points leaderboard;
- soundtrack per day, with Ciccio's Spotify playlist;
- countdown and fact of the day on the home page;
- Web Push notifications (each type can be turned off per person).

**Architecture:**
- **Content (repo, JSON):**
  - `src/contenuti/giochi/<slug>.json` = `{ quiz: [{domanda, risposte[4], giusta, spiega}]×3, sfida: string, brani: [{titolo, artista, perche}] }`, written only for the itinerary places (spec §24.5); now only the pilot places;
  - `src/contenuti/parole.json` = `[{ id, lingua: 'en'|'es'|'yua', parola, pronuncia, significato, esempio, contesto: categoria|'*' }]`;
  - `src/contenuti/bingo.json` = list of 40 squares;
  - `src/contenuti/curiosita.json` = facts of the day `{testo, slug}`.
- **DB (migration `20261218000001_giochi.sql`):**
  - tables `checkins` (participant, slug, at, lat/lng?), `quiz_answers` (participant, slug, domanda, giusta), `challenge_entries` (participant, slug, photo_path, votes via `challenge_votes`), `word_uses` (participant, word_id, confirmed_by), `bingo_marks` (participant, square), `songs_proposed` (participant, giorno, titolo, artista, perche), `playlists` (paese, giorno, link), `push_subscriptions` (participant, endpoint, keys jsonb), `notification_prefs` in `participants.preferenze`;
  - view `punteggi`: check-in 10, correct quiz answer 5, challenge 15 + 2 per like, word used and confirmed 10, bingo row 50;
  - all writes go through `security definer` RPCs (same pattern as Phases 3–5), with activity in the log.
- **Push:**
  - service worker with `injectManifest` (or `importScripts` in generateSW) to handle `push` and `notificationclick`;
  - VAPID public key in `VITE_VAPID_PUBLIC`, private key **only** as a Supabase secret;
  - Edge Function `invia-push` (Deno, `npm:web-push`) called by `pg_cron` every 15 min. It reads a `push_queue` table (to, type, title, text, url, `quando` timestamptz), sends what is due and deletes expired subscriptions (404/410);
  - queue fillers in SQL:
    - itinerary changes;
    - booking reminder the evening before (20:00 local time);
    - time-zone change (from the itinerary);
    - surprise words 2–4/day between 9:00 and 21:00 local, never during an audioguide (the app marks "listening" via RPC: best effort);
    - others' check-ins;
    - voting reminder.
- **Deploy:** Edge Function and secrets need the Supabase CLI with Ciccio's access token: they go into the final checklist for Ciccio (like the migrations).

**Spec:** §13, §14, §17, §19, §24.4, §24.7.

## Global Constraints
- No song lyrics in the app; Spotify only via link (search or track).
- Surprise notifications never at night (21:00–9:00 local) and never during an audioguide; each type can be turned off per person.
- Pronunciation: English/Spanish with prepared audio (Piper `en_US-*`/`es_MX-*`); Maya = Spanish voice + pronunciation written "the Italian way".
- No secrets in the repo: the VAPID private key only in `.env.local` and in the Supabase secrets.

## Review Focus
1. Check-in twice for the same place: counts only once.
2. Someone confirming their own word use: refused.
3. Push subscription expired (410): removed, no infinite retries.
4. Notification time in the wrong time zone (e.g. reminder at 20:00 Rome time instead of Cancún time).
5. Bingo: a row counts only once even if you keep ticking squares.

### Task 1: Points rules + DB migration + DB tests (PGlite)
### Task 2: Passport (stamps, check-in with optional proximity, milestones) + leaderboard
### Task 3: Quiz after the audioguide + photo challenge (upload to the private `sfide` bucket, likes)
### Task 4: Word of the day (pronunciation, "Usata!" confirmed by another person) + bingo
### Task 5: Soundtrack per day (list, "Apri su Spotify", playlist link from Admin, song proposals)
### Task 6: Countdown + fact of the day on the home page
### Task 7: Push: subscription from "Chi sei", service worker, Edge Function, push_queue and fillers
### Task 8: Final review
