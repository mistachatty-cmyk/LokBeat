# LokBeat

**Split it in front of everyone. Pay everyone at once.**

An audio platform for artists to store, version, share, and sell unreleased and
released music. This repo currently implements the first vertical slice: the
**split and payout system**, which is the piece none of Baton, BandLab, or
Bandcamp actually do.

```bash
npm install
npm run dev        # http://localhost:5173

npm test           # split math + payout waterfall — 30 unit tests
npm run smoke      # builds, then drives the real UI in Chromium — 17 checks
npm run verify     # both of the above

npm run smoke:dev  # same 17 checks against a running dev server
```

Run `smoke:dev` as well as `smoke` before shipping. The production build strips
React's development warnings and StrictMode's double-invoked effects, so a whole
class of bug (a missing `forwardRef`, an effect that isn't cleanup-safe) is only
visible in the dev pass. The smoke test treats any console error as a failure.

## What's built

**A split you negotiate in front of people, not in a DM.** Put the pot on the
table, attach every collaborator's name to a wedge, and drag the boundaries
until the deal looks right. Each name carries a live percentage *and* a live
dollar figure — "you're getting 17%, that's $425" — so nobody has to trust a
spreadsheet somebody else is holding.

**The table cannot break.** You drag the boundary *between two neighbors*, so
value only ever moves from one person to another. The split is mathematically
incapable of leaving 100%. Typed percentages rebalance the others
proportionally; locked shares never move at all.

**Clearance is a gate, not a warning.** A split is cleared only when it adds up
**and** every person has accepted their own number. Change someone's share after
they agreed and their acceptance is revoked — they agreed to 20%, not to 12%.

**Events are first-class.** A door split after a warehouse show is the same
object as a record's royalty split, with its own role vocabulary (promoter,
sound engineer, photographer) and no platform fee. Same engine, same payout
path.

**Every deduction is itemized.** Gross → card processing → platform fee →
what's left to split → per-person rows, with unpayable rows marked and the
reason printed. What the artist sees before pressing pay is what everyone gets.

**Money math that doesn't lose pennies.** Integer cents throughout, largest-
remainder allocation. Splitting $100 three ways assigns every cent
deterministically — the rows always sum to the pot exactly, on any input.

## Where the numbers live

Every commercial figure is in [`src/config/lokbeat.config.js`](src/config/lokbeat.config.js).
Nothing else in the codebase hardcodes a rate.

| | LokBeat | Them |
|---|---|---|
| Digital sale fee | **10%** | Bandcamp 15% |
| Merch fee | **7%** | Bandcamp 10% |
| Event/door pots | **0%** | n/a |
| Lapsed-membership royalty clause | **10%** | BandLab 20% |
| Settlement target | **24h** | Bandcamp 24–48h · BandLab ~3mo |

The payout sheet has a toggle that runs the same pot through all three fee
schedules side by side, so the pricing claim is demonstrated rather than
asserted.

## Architecture

| Concern | Lives in |
|---|---|
| Split domain logic (the rules) | `src/lib/splits.js` |
| Money math (cents, allocation, waterfall) | `src/lib/money.js` |
| Payout engine (pure, testable, no I/O) | `src/features/payouts/engine.js` |
| State + persistence seam | `src/features/splits/store.jsx`, `src/data/adapter.js` |
| The graph | `src/components/split/SplitPie.jsx` |
| Motion system (GSAP + Framer Motion) | `src/motion/LokMotion.jsx` |
| Export destinations | `src/ports/` |
| Rates, flags, AI posture | `src/config/lokbeat.config.js` |

### Modularity, deliberately

Three seams exist so later work is additive rather than surgical:

- **`data/adapter.js`** — everything above it talks to `{ load, save }`. A
  Supabase adapter drops in without touching a component or a reducer.
- **`ports/registry.js`** — a new destination is one file plus a `register()`
  call. Ports declare `status: 'live' | 'planned'`; planned ones render disabled
  with their specific blocker printed on the card, so the roadmap is visible in
  the product but never pretends to be shipped.
- **CSS custom properties** — every color resolves through tokens in
  `src/index.css`. A LokBook theme pack is a new `[data-theme]` block, not a
  component rewrite.

### AI posture

`AI.maxCostPerCallUsd` is a hard zero. Anything AI-shaped must run on-device
(Web Audio, WASM, heuristics) with no metered API behind it. Generation is off
by charter; processing (mastering, stem separation, analysis) is allowed.

## Ports

| Live today | Planned |
|---|---|
| Share sheet → Instagram, TikTok, DMs | Spotify (needs OAuth app) |
| Copy split sheet as text | Apple Music (needs $99/yr MusicKit) |
| Download CSV | DistroKid (no public write API) |
| Download `.loksplit` JSON manifest | Stripe Connect (needs a server) |
| Website embed / anchor HTML | LokBook bridge (deferred by choice) |

Live ports run entirely on-device — no keys, no server, no per-call cost.

## Not built yet

Uploads, playback, versions, the marketplace, and real money movement. The
payout engine is written against Stripe Connect's shape but does not call it;
`previewPayout()` returns exactly the rows a transfer batch would consume.

See [`docs/LOKBEAT_PLAN.md`](docs/LOKBEAT_PLAN.md) for the full product plan and
[`docs/COMPETITIVE_LANDSCAPE.md`](docs/COMPETITIVE_LANDSCAPE.md) for the
research this is built against.
