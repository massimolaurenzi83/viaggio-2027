# Phase 6 – Audioguides: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** each place in the itinerary has two audioguides:
- **Classic**, 3–5 min: history, curiosities, what to look at;
- **Express**, about 90 s: curious and funny anecdotes.

The voice must be natural, like a professional audioguide. Ciccio picks it after listening to samples. The player has:
- play/pause, a progress bar, speed and the transcript;
- a mini-player that stays at the bottom across pages;
- offline download before departure.

**Architecture:**
- **Scripts** in `src/contenuti/audioguide/<slug>.json`: `{ classica: { testo, durataStimata }, express: { testo } }`. Written by Claude only for places that make it into the itinerary (spec §24.5), after the vote. For now: the 3 pilot places plus the NY batch 1 places.
- **Audio** generated in advance on the HP with `scripts/audio/genera.mjs <slug>` using the TTS service chosen by Ciccio. Output is MP3 at 64 kbps mono in `public/audio/<slug>-classica.mp3` and `-express.mp3`. A `public/audio/indice.json` file stores duration and text hash, so only what changed gets regenerated.
- **Player**: React context `AudioContext` with a single `<audio>` element at the root, so playback continues between pages.
  - Media Session API for lock-screen controls, with the place's photo as artwork.
  - Speed 0.75 / 1 / 1.25 / 1.5; transcript with the current sentence highlighted (estimated by time proportional to characters).
- **Offline**: workbox CacheFirst `audio` cache. The "Scarica per l'offline" button in the profile page adds all MP3s of the itinerary to the cache, with progress shown.
- **Fallback**: if the MP3 is missing, Web Speech reads the text, with a note that on iPhone it stops when the screen turns off.

**Spec:** §12, §22, §24.5.

## Global Constraints
- A voice is chosen only after Ciccio's OK on 2–3 samples of the same text (Chichén Itzá Express). No robotic voices.
- Maximum spend: a few euros. Prefer local or free generation when the quality is the same.
- Audio files are served from GitHub Pages: total size kept under ~150 MB.

## Voice options for the samples [Claude's proposal]
1. **Piper** (open source, runs locally on the HP, voices `it_IT-paola` / `it_IT-riccardo`): free and with clear terms; the quality is good but a bit flat.
2. **Microsoft Azure Neural** (`it-IT-IsabellaNeural`, `it-IT-GiuseppeMultilingualNeural`): very natural. It needs an Azure account (free tier of 0.5 million characters per month, more than enough), which Ciccio creates.
3. **ElevenLabs** (Italian multilingual voices): the most "radio-like" and expressive. It needs an account; the free plan has about 10,000 characters per month, too few, so a paid month (~5 $) to generate everything.

Ciccio listens to the samples (Piper is ready right away; Azure and ElevenLabs only after he creates the account and puts the key in `.env.local` on the PC). The key stays on the PC: generation runs on the HP, which receives it as a temporary environment variable over SSH and never writes it to disk or into the repo.

## Review Focus
1. Two audioguides started one after the other: only one plays.
2. Leaving the page: the audio keeps playing and the mini-player stays visible.
3. MP3 missing or offline without a cache: clear fallback, no infinite spinner.
4. iPhone with the screen off: with MP3 + Media Session the audio continues; with Web Speech, the note is shown.
5. Wrong offline download percentage when some files are already in the cache.

### Task 1: Scripts and contents (3 pilot places + NY batch 1)
### Task 2: Player (context, mini-player, full screen, Media Session) and tests
### Task 3: Generation script + samples for Ciccio (`docs/campioni-voce/`)
### Task 4: Offline download and fallback
### Task 5: Final review
