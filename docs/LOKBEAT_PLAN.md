# LokBeat — Master Plan

**One line:** LokBeat is the audio engine and platform for artists to store, version,
share, edit, and sell unreleased and released music — with LokBook's craft-first
philosophy applied to sound instead of ink.

**Status:** planning only. Nothing in Part 3 has been built. Part 1 and Part 2 are
the build targets; Part 3 is a noted idea bank, explicitly *not* to be implemented
until pulled out of the bank deliberately.

---

## Part 0 — What we're cloning, honestly

Baton (baton.media, ~$4.2M raised, 2023) positions as "the home for unreleased music."
Its actual shipped surface, as of this writing:

| Area | What Baton does |
|---|---|
| Library | Upload on iOS/web, organize a personal catalog. Free tier caps at 10 tracks; Pro unlimited. |
| Versions | Multiple versions per track (demo → v2 → mix → master), Pro only. |
| Spaces | Private / invite-only / public collaborative spaces with conversation threads that update as the project evolves. |
| Collaborators | Tag collaborators to share instantly and manage credits/splits. |
| Studio | In-app audio editing: loop, repitch, reverse, plus EQ, gain, distortion, delay, reverb. |
| Sample discovery | AI-assisted matching of other creators' samples to your track. |
| Marketplace | Buy and sell tracks in-platform. Selling is Pro-gated. |
| Analytics | See who listened to or downloaded a track — including plays on links shared *off* platform. |
| Opportunities | Placement/sync opportunity feed across 120+ countries. |
| Share | Visualizer export sized for Instagram / TikTok. |
| Social proof | Columbia, Sony, Warner Bros., Def Jam, Taylor Gang logos. |
| Pricing | Starter free forever; Pro $7.99/mo or $63.92/yr; 14-day Pro trial. |

**Read of their moat:** it isn't the tech — upload, version, share, comment is a
weekend of work. The moat is (a) label/A&R distribution, and (b) being the default
place a hard drive of unfinished ideas goes to die less. We can't buy (a). We can
beat them on (b) by being better at the *artifact* — the track, its versions, its
lineage, and its portability.

---

## Part 1 — Parity build ("do what they do")

This is the baseline LokBeat. Ordered by build sequence, each phase independently
shippable.

### Phase 1 — Vault (the spine)
- Auth: email magic link, matching LokBook's pattern. Guest mode from day one.
- Upload: mp3/wav/m4a/flac, drag-drop web + iOS share-sheet target.
- Storage: Supabase Storage bucket, signed URLs only, no public object paths.
- Waveform peaks generated once at ingest, cached as a peaks blob (not re-decoded per play).
- Track model: title, artist credits, BPM, key, tags, notes, cover art, private/unlisted/public.
- Player: gapless-ish HTML5 audio + Web Audio graph, waveform scrub, loop region, A/B.

### Phase 2 — Versions & lineage
- A track is a *container*; versions are its children. Never overwrite.
- Version metadata: label (demo/rough/mix/master/instrumental/acapella), date, notes.
- Diff view: two versions on stacked waveforms, synced scrub, one-key A/B toggle.
- Lineage graph: which version came from which. This is where Baton is weakest.

### Phase 3 — Sharing & analytics
- Share link types: public, unlisted, invite-only, expiring, password, one-time.
- Per-link analytics: opens, unique listeners, listen-through %, drop-off point on the
  waveform, downloads. Drop-off heatmap overlaid on the waveform is the money view.
- Off-platform tracking: links resolve through our own player page, so a link pasted
  in a DM still reports.
- Watermarking: optional inaudible per-recipient tag on downloads (leak tracing).

### Phase 4 — Spaces & collaboration
- Space = a room around one or many tracks. Private / invite / public.
- Threaded comments, and **timestamped** comments anchored to a waveform position.
- Collaborator tagging, role labels (writer/producer/engineer/feature), split percentages
  that must sum to 100 before a track can be marked "cleared."
- Activity feed per space.

### Phase 5 — Studio (audio editing)
- Web Audio graph: gain → EQ (3-band + parametric) → distortion → delay → reverb (convolver) → limiter.
- Transport ops: trim, loop, reverse, repitch (playbackRate + optional formant-preserving
  phase vocoder later), time-stretch.
- Non-destructive: edits are a saved chain, rendered on export via OfflineAudioContext.
- Export: mp3 (lamejs) / wav, plus stems if source provided.

### Phase 6 — Marketplace & payments
- Stripe Connect. Artists onboard as connected accounts; we take a platform fee.
- Sell: exclusive lease, non-exclusive lease, full buyout, sample pack, stem pack.
- License PDF auto-generated and stamped with buyer, date, terms, track hash.
- Payout splits routed by the split table from Phase 4 (this is the good version of
  what Baton does manually).

### Phase 7 — Discovery & opportunities
- Feed of placement/sync briefs. Manual/curated at first — do not fake this with scraping.
- Submission flow: attach track, one-paragraph pitch, track the submission's status.
- Search: by BPM, key, tag, mood, vibe, availability status.

### Phase 8 — Share visualizers
- Reuse LokBook's platform-share preview work: render the waveform/art at exact
  Reel/Story/Short, Square, and native sizes before handing to the share sheet.

### Pricing (baseline, deliberately undercutting)
| | Free | Pro |
|---|---|---|
| Tracks | 25 (vs Baton's 10) | Unlimited |
| Versions | 3 per track | Unlimited |
| Share links | Unlimited, basic analytics | Full analytics + watermarking + expiring links |
| Studio | Full effects chain | + stems, time-stretch, batch render |
| Selling | — | Yes |
| Price | $0 | **$5.99/mo or $47.88/yr** |

---

## Part 2 — The five things that make us different

These are **in scope**. They are the reason to switch, and each one is a direct
answer to something Baton structurally can't or won't do.

### 1. The Vault is yours — real export, real ownership, guest-first
Baton is a place your music lives *inside*. LokBeat is a place your music passes
*through* and comes back out whole. One-tap **Vault Export**: a single archive with
every track, every version, all artwork, all notes, all comments, all split tables,
and a machine-readable manifest — no support ticket, no CSV of URLs. Plus a **Beat
Pass**: LokBook's Guest Pass ported to audio. Use the entire app with no account;
a recovery code (`hollow-well-4821` style, minted and verified server-side, no
expiration) hands your whole vault back from any device. Ownership as a *feature*,
not a fallback.

### 2. Version lineage as a first-class object
Baton has "multiple versions" — a flat list. LokBeat has a **version tree**: every
version knows its parent, branches are real branches, and the whole history is a
navigable graph with synced-scrub A/B between any two nodes. Rename the demo six
months later and the lineage still holds. For anyone who has ever had
`song_FINAL_v3_realfinal_USE_THIS.wav`, this is the entire pitch.

### 3. Listener intelligence, not vanity plays
Not "12 plays." **Where they stopped.** A drop-off heatmap painted directly onto the
waveform, per share link and per recipient, so you can see that three A&Rs all bailed
at 0:47 — before the hook lands. Per-recipient watermarked downloads for leak tracing.
Reply-in-place: a listener's comment lands on the exact timestamp they were at.

### 4. Splits and clearance enforced by the system, not by trust
A track cannot be listed, sold, or exported as "cleared" until its split table sums to
100% and every named collaborator has affirmatively accepted their share. Acceptances
are timestamped and hash-anchored to the audio file. Marketplace payouts then route
through Stripe Connect *automatically* by that table. This turns the single most
common cause of independent-music disputes into a piece of enforced state.

### 5. LokBook DNA — craft-first, no engagement casino
Inherited by charter, not by accident: riso-print visual language, bold ink borders,
hard drop shadows, one loud accent per theme, and LokBook's 26-theme system. No
infinite scroll. No public follower counts as a status ladder. **No AI-generated
music, ever** — LokBeat's ambient "residents" are procedural, the same stance
LokBook takes on generated art. The unit of the app is a finished track, not a
scroll session. Cross-app: a LokBook flip can be attached to a LokBeat track as its
visualizer, and one identity spans both.

---

## Part 3 — 25 concepts. NOTED, NOT BUILT.

Idea bank. Nothing here is authorized for implementation. Each is tagged
**[TODAY]** (buildable now on the Part 1 stack), **[NEAR]** (needs one new
subsystem), or **[LATER]** (needs real research, cost, or partnerships).

**Vault & lineage**
1. **[TODAY]** *Hard Drive Import* — point at a folder, we ingest, fingerprint, dedupe, and auto-group near-identical files into one track's version tree. The single biggest onboarding unlock for a 900-file drive.
2. **[TODAY]** *Dead Ideas Shelf* — a quarantine for loops and 40-second fragments, with a lower ceremony bar than a "track." Baton's own testimonial admits this is the real use case.
3. **[NEAR]** *Session Recall* — attach the DAW project file + plugin list to a version so you can reopen the session, not just hear the bounce.
4. **[NEAR]** *Fingerprint Dedupe* — chromaprint-style hashing so the same bounce uploaded twice never becomes two tracks.
5. **[LATER]** *Time Capsule* — lock a track until a date; it cannot be played, shared, or leaked before then, by anyone, including you.

**Listening & feedback**
6. **[TODAY]** *Reaction Track* — listeners drop emoji/marks on the timeline as it plays; aggregated, it's a heat curve of where the song actually lands.
7. **[TODAY]** *Blind Listen* — send a track with artist name and art stripped, so feedback isn't a favor to a friend.
8. **[NEAR]** *Panel* — recruit N listeners matched to a genre, get structured first-listen feedback with drop-off data attached.
9. **[NEAR]** *Car Test Mode* — a rendered preview through phone-speaker, laptop, earbud, and car-system EQ curves.
10. **[LATER]** *Voice Note Comments* — reply to a timestamp by humming the change you want.

**Collaboration**
11. **[TODAY]** *Stem Swap* — post a stem with an open call; others return their layer, and the versions land as branches on your tree.
12. **[TODAY]** *Credit Cards* — a shareable, verifiable credit page per contributor, exportable for their own EPK.
13. **[NEAR]** *Split Escrow* — marketplace revenue held until every split party accepts; auto-refund on timeout.
14. **[NEAR]** *Contract Templates* — plain-language producer agreements, work-for-hire, and feature deals, filled from the split table.
15. **[LATER]** *Live Room* — LokBook's Rooms, for audio: a shared session where two people arrange the same track in realtime.

**Distribution & money**
16. **[TODAY]** *Pay-to-Unlock Link* — a share link that plays 30 seconds free and unlocks in full on payment. Direct-to-fan for unreleased work.
17. **[TODAY]** *Sync Kit* — one-click package for a music supervisor: instrumental, clean, stems, BPM/key sheet, one-page license, all zipped.
18. **[NEAR]** *Subscription Vault* — fans pay monthly for access to your unreleased shelf. Patreon collapsed into the place the files already are.
19. **[NEAR]** *Leak Tracing Bounty* — a watermarked file that surfaces in the wild reports back which recipient's copy it was.
20. **[LATER]** *Pre-Release Waitlist* — fans reserve a release date; converts to a launch-day push across every link they ever opened.

**World, craft, and cross-app**
21. **[TODAY]** *Flip Visualizer* — attach a LokBook flip as a track's cover animation; the share-sheet export renders the two together. Real cross-app synergy, cheap.
22. **[TODAY]** *26 Themes, Ported* — LokBeat inherits LokBook's whole theme system on day one, including waveform accent colors.
23. **[NEAR]** *LilBeat* — the LilLok companion, fed by uploads and finished tracks instead of drawings.
24. **[NEAR]** *Procedural Residents* — ambient artist accounts that post algorithmically-composed loops so a new user's feed isn't empty — procedural, never model-generated, matching LokBook's stated charter.
25. **[LATER]** *The Well, for sound* — a shared ambient sample pool every user may draw one sound from per day and must eventually contribute back to.

### Suggested sequencing out of the bank
If any of these ever get pulled: **1, 2, 21, 22** first (cheap, high-signal,
reinforce Part 2's differentiators). Then **6, 7, 16, 17**. Everything **[LATER]**
should be re-argued from scratch before it's touched — several of them are
businesses, not features.

---

## Part 4 — The two versions

### 4a. Baseline LokBeat
Parts 1 + 2. Standalone product. Neutral-professional skin, works for a label A&R as
readily as a bedroom producer. Ships first. This is the thing that competes with
Baton head-on.

### 4b. LokBook-inspired LokBeat
Same engine, different soul: riso-print visual language, ink borders and hard shadows,
the full 26-theme system, in-world vocabulary (the Well, wards, residents), LilBeat,
procedural residents, and the flip-visualizer bridge. Craft-first, no engagement
mechanics, guest-first by charter.

**Decision to make:** are these one app with a theme switch, or two skins on one
engine, or two apps? Recommendation: **one engine, two presentation layers**, chosen
at onboarding and switchable later — the token system in LokBook's `src/theme/theme.js`
already proves this pattern works at this scale.

> Detailed spec for 4b is deferred: the fuller LokBook-inspired design notes live in
> another session and aren't in this repo yet. Bring them in and expand this section
> before building 4b.

---

## Part 5 — Architecture

**LokBeat is the engine.** It is designed from the start to be consumed by other
applications, not only by its own UI.

```
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│ LokBeat web  │   │  LokBeat iOS │   │ LokBook app  │
└──────┬───────┘   └──────┬───────┘   └──────┬───────┘
       └──────────────────┼──────────────────┘
                          │  LokBeat API
              ┌───────────┴────────────┐
              │  Supabase (Postgres,   │
              │  Auth, Storage, RLS,   │
              │  Edge Functions)       │
              └───────────┬────────────┘
                          │
        ┌─────────────────┼─────────────────┐
   mp3/wav CDN      Stripe Connect     Transcode/peaks
   (signed URLs)     (splits/payouts)   worker
```

- **Stack:** Vite + React (matching LokBook), Supabase for Postgres/Auth/Storage/RLS,
  Edge Functions for signed URLs, watermarking, and Stripe webhooks. Deploy on Vercel
  or Cloudflare — LokBook already carries a `wrangler.toml`.
- **Audio hosting:** mp3 is the delivery format; originals (wav/flac) retained
  separately and never served on a public path. Every listen goes through a
  short-lived signed URL minted per share link, which is what makes off-platform
  analytics and watermarking possible at all.
- **As a backend for other apps:** a documented REST + realtime surface — auth,
  upload, track/version CRUD, share-link minting, playback token exchange, analytics
  ingest, webhooks. LokBook's music player becomes the first external consumer, which
  is also the best possible dogfooding of the API.
- **Security posture, non-negotiable:** RLS on every table; no public storage bucket;
  playback tokens short-lived and single-purpose; downloads always watermarked when
  the link is invite-only. An unreleased-music product that leaks once is over.

---

## Open questions for the human

1. iOS native, or PWA first? Baton leads with iOS; LokBook's Tauri setup suggests we
   could go PWA-first and wrap later — cheaper, but loses the share-sheet ingest.
2. Marketplace at launch, or after the vault has content? Recommendation: after.
   An empty marketplace reads as a dead product; an empty vault reads as a new one.
3. How real is the opportunities/sync feed without label relationships? Recommendation:
   don't ship it as a feed. Ship Sync Kit (#17) instead — it's useful without a network.
4. Does LokBeat carry LokBook's "no AI generation" charter for *audio*, strictly? This
   plan assumes yes. It's a meaningful competitive stance and a meaningful constraint —
   Baton already ships AI sample matching. Confirm before Part 1 Phase 7.
