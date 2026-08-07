# LokBeat — Competitive Landscape & The Wider Wedge

Companion to `LOKBEAT_PLAN.md`. That doc scoped LokBeat against Baton alone.
This one widens the field to **BandLab** and **Bandcamp**, and re-argues what
LokBeat should actually be as a result.

Still planning only. Nothing here is built.

---

## Part 6 — The three incumbents, and the job each one owns

The important finding: these are not three competitors in one market. They are
three products that each own a **different segment of a single timeline**, and
none of them own the whole thing.

```
  idea ──── loop ──── demo ──── versions ──── cleared ──── released ──── sold
  └────────── BandLab ──────────┘
                    └──────── Baton ────────┘
                                              └────── Bandcamp ────────┘
                                    ▲                      ▲
                              hard cut here          hard cut here
```

### BandLab — owns *making it*
Free cloud DAW + social graph. ~$315M valuation, $65M raised, plus ReverbNation
and Cakewalk under the same roof.

| | |
|---|---|
| Creation | 16-track browser DAW, 330+ instruments, 180+ effects, unlimited projects, free cloud storage, grid beat maker, big loop/sample library |
| Desktop | Cakewalk (full pro DAW, Windows, VST) — free |
| AI | Free unlimited AI mastering, Voice Cleaner, Voice-to-MIDI, AutoMix, Sample Splitter (stem separation) |
| Social | Real-time collab, section comments, and **forking** — build on any public track with automatic attribution |
| Pre-release | Crowd Review (inherited from ReverbNation) — audience reaction before release |
| Promo | Promote Your Track — ad campaigns on Meta and music sites |
| Distribution | Membership-only: release to Spotify/Apple, keep 100% of royalties |
| Earnings | Monthly dashboard, ~3-month reporting lag |
| Education | BandLab for Education 2.0, a whole separate institutional wedge |
| Pricing | Free tier is enormous. Membership $14.95/mo or $99 first year → $149.50/yr renewal. 40% student discount |

**The trap in their model:** let your membership lapse and your already-distributed
tracks stay live — but BandLab starts taking **20% of future royalties**. That is a
retention hostage, and it is the single most attackable thing any of these three do.

**What they own that we can't cheaply beat:** the DAW itself, the sample library,
the fork graph's network effects, and free AI mastering as a loss leader.

### Bandcamp — owns *selling it*
Direct-to-fan storefront. Owned by Songtradr since 2022 (via Epic, briefly).

| | |
|---|---|
| Fees | 15% digital, 10% merch; artists net ~82% after payment processing. **0% on Bandcamp Fridays** |
| Payout | PayPal, 24–48 hours. Not a 3-month lag — this matters enormously |
| Formats | Digital, vinyl, CD, cassette, plus merch (shirts, posters, zines) |
| Pricing control | Artist sets price, name-your-price, pre-orders with instant-delivery tracks |
| Codes | Single-use redemption codes, discount codes with expiry |
| Pro | $10/mo — private streaming for press (unreleased, no passwords), custom domain |
| Fans | Fan accounts and collections, follower notifications, targeted messaging by location and support level |
| Analytics | Real-time sales, **buyer identity and contact**, referral sources, embed tracking |
| Charts | Submits to SoundScan, ARIA, Official Charts, NZ |
| Live | Livestreams and listening parties with in-event merch |
| Discovery | Bandcamp Daily editorial, genre browsing, SEO priority |
| Sync | Entire archive is a sync candidate through Songtradr's licensing network |

**What they own that we can't cheaply beat:** two decades of fan-side habit, a
buying audience that actually shows up, and Bandcamp Friday as a cultural event.

**Their weakness:** Bandcamp has **no idea what happened before release**. No
versions, no collaborators, no splits, no demo history. A release arrives as a
finished object with no memory. They are also under Songtradr ownership after a
layoff of roughly half of staff, and artist trust in their permanence is the
softest it has ever been.

### Baton — owns *the middle*
Covered in full in `LOKBEAT_PLAN.md`. Private vault, versions, spaces, splits,
marketplace, listener analytics. $4.2M raised. Smallest of the three, closest to
our core.

---

## Part 7 — The gaps, stated plainly

1. **Nobody carries the object across the seams.** A song is one thing from first
   loop to sold record. All three make you re-enter it, by hand, at every boundary.
   Bandcamp cannot see the demo. BandLab loses the thread at release. Baton stops at
   "cleared." **This is the wedge.**
2. **Nobody makes provenance sellable.** BandLab has forking with attribution but
   sells nothing off it. Bandcamp sells but knows no provenance. The demo history
   *is* product — fans pay for it — and no one has connected those two facts.
3. **Nobody pays out fast and by split.** Bandcamp pays in 48h but has no split
   table. BandLab has a 3-month lag. Baton has splits but no fan-facing storefront.
4. **Everyone holds your work hostage in some form.** BandLab's lapsed-membership
   20% royalty grab. Bandcamp's ownership uncertainty. Baton's export story is a
   support ticket. Nobody competes on *leaving well*.
5. **Fan-side data is stranded.** Bandcamp knows who bought. BandLab knows who
   listened. Neither knows who did both, and no artist owns the joined list.
6. **Physical is unlinked from digital identity.** Bandcamp sells vinyl as a SKU;
   the record itself is inert once pressed.
7. **AI is being used to generate, not to protect.** Every incumbent is racing to
   generate. Nobody is building the artist-side defensive layer.

---

## Part 8 — What separates us, and where we go further

Grouped by which incumbent it attacks. Tags: **[TODAY]** buildable on the Part 1
stack, **[NEAR]** needs one new subsystem, **[LATER]** needs research, cost, or
partnerships. Still noted-not-built — this is a menu, not a backlog.

### 8a. The core thesis — own the whole timeline (this is the product)

1. **[NEAR]** **One Object, End to End.** A track is a single continuous entity from
   first loop to sold record. Versions, collaborators, splits, comments, listener
   data, license terms, and sales all hang off *the same object*. No re-entry at any
   boundary. This is the thing none of the three can retrofit without rebuilding.
2. **[NEAR]** **Release is a state change, not a migration.** Flipping a track from
   private to released doesn't move it anywhere. Share links, analytics, and splits
   all survive the transition intact. Bandcamp's release is a birth; ours is a
   birthday.
3. **[TODAY]** **The Lineage is the Liner Notes.** Publish the version tree *as* the
   product page. Fans see the demo, the discarded bridge, the 4am voice memo, dated
   and in order. Bandcamp sells a finished object with no memory; we sell the memory
   as part of the object.

### 8b. Against Bandcamp — sell better, and sell what they can't

4. **[TODAY]** **Beat the 15%.** Undercut on digital and be loud about it. Their 15%
   is the number every indie artist knows by heart, which makes it the easiest number
   in the industry to campaign against.
5. **[TODAY]** **Split-native payouts.** Bandcamp pays the account holder; the band
   then Venmos each other and someone gets shorted. We pay every collaborator their
   percentage automatically at time of sale, from the Part 2 split table. Nobody
   in this space does this.
6. **[TODAY]** **Instant payout.** Match Bandcamp's 24–48h and beat BandLab's
   3-month lag outright. Payout speed is an underrated switching trigger.
7. **[TODAY]** **Demo Tier pricing.** One track, three price points: finished master,
   master + stems, master + full demo history. Bandcamp physically cannot offer the
   third.
8. **[NEAR]** **Beat Friday.** A recurring 0%-fee day, openly modeled on Bandcamp
   Friday. Copying a rival's best marketing idea is legitimate; theirs works because
   it's an *event*, and events are cheap to run.
9. **[NEAR]** **The Fan Passport.** The artist owns the joined list — who listened,
   who finished, who commented, who bought, who came back — exportable as a real
   CSV with emails. Bandcamp gives you buyers; BandLab gives you listeners; nobody
   gives you the join, and nobody lets you take it with you.
10. **[NEAR]** **Unreleased Subscription.** Fans pay monthly for the vault: works in
    progress, alternate takes, scraps. Patreon collapsed into the place the files
    already live. Bandcamp has no version concept, so they can't build this.
11. **[LATER]** **Physical that phones home.** A vinyl/cassette insert code that
    permanently binds the buyer to the digital object — future versions, stems, and
    the lineage page, forever. Makes a physical purchase a subscription to the song.
12. **[LATER]** **Sync Kit, self-serve.** Bandcamp's sync value flows through
    Songtradr's gatekeeping. Ours ships as a package the artist controls: instrumental,
    clean, stems, BPM/key sheet, one-page license, zipped, one click.

### 8c. Against BandLab — don't build a DAW, be the layer above every DAW

13. **[TODAY]** **DAW-agnostic, aggressively.** BandLab's gravity is that everything
    must happen inside BandLab. Our position is the inverse: bring bounces from
    Ableton, FL, Logic, Pro Tools, BandLab, a phone voice memo — LokBeat is the layer
    *above* your DAW, not a replacement for it. This is a much larger addressable
    market than "people willing to switch DAWs."
14. **[TODAY]** **Never hold work hostage.** Written into the terms: lapse your
    subscription and we take **0%** of anything, forever. Downgrade and your catalog
    stays whole and exportable. Then put BandLab's 20%-on-lapse clause on the pricing
    page beside ours. This is the sharpest competitive knife available in this market.
15. **[NEAR]** **Forking, but it pays.** BandLab's fork graph attributes but doesn't
    compensate. Ours writes the fork into the split table — remix a track, the parent
    is a named rights-holder, and revenue routes automatically. Attribution with
    money attached is a categorically different product.
16. **[NEAR]** **Crowd Review, honestly.** BandLab inherited Crowd Review from
    ReverbNation. Ours reports drop-off position, not a star rating — where they left,
    not how they scored you.
17. **[LATER]** **Import a BandLab/Cakewalk project.** Direct migration path. Build
    it the day BandLab's renewal price hike bites.

### 8d. Against Baton — the original five, sharpened
(Full detail in `LOKBEAT_PLAN.md` Part 2. Unchanged, still core.)

18. Vault Export + Beat Pass — real ownership, guest-first.
19. Version lineage as a tree, not a flat list.
20. Drop-off intelligence, not vanity plays.
21. Splits and clearance enforced by the system.
22. LokBook DNA — craft-first, no engagement casino.

### 8e. Going further — things none of the three do at all

23. **[NEAR]** **Provenance Ledger.** Every version hash-anchored at upload with a
    timestamp. Not a blockchain pitch — a plain, exportable, timestamped chain of
    custody. It answers "I wrote this first" and "this stem is mine," which is the
    fight independent artists actually lose, repeatedly.
24. **[NEAR]** **AI as defense, not generation.** While everyone races to generate,
    we ship the artist-side layer: fingerprint monitoring that tells you when your
    unreleased loop surfaces somewhere it shouldn't, per-recipient watermarking, and
    leak attribution. Reinforces the no-AI-generation charter instead of contradicting
    it — we are the ones who *protect* you from the machines.
25. **[NEAR]** **Catalog Health.** A dashboard over the dead hard drive: 340 files,
    12 near-finished, 6 with unresolved splits, 3 cleared and unlisted, 40 duplicates.
    Baton's own marketing admits the hard drive is the real problem; nobody has
    actually built the tool for it.
26. **[NEAR]** **The Handoff.** Send a track to a mix engineer, feature artist, or
    label with terms attached — what they may do, for how long, whether they may
    download, whether the split is pre-agreed. Acceptance is logged. Turns the
    industry's most common informal transaction into a recorded one.
27. **[LATER]** **Estate & Continuity.** Name who inherits your catalog. Grim, unsexy,
    and quietly one of the most trust-building features a vault product could ship —
    it says out loud that we expect to outlive the subscription.
28. **[LATER]** **Cross-app: LokBook flips as visualizers.** One identity across both
    apps; a hand-drawn flip becomes a track's cover animation, rendered together at
    export. Neither BandLab nor Bandcamp has a craft-side sibling product.

### Recommended opening move

If only four things get built beyond parity: **#14 (never hold work hostage),
#5 (split-native payouts), #3 (lineage as liner notes), #13 (DAW-agnostic).**

They are cheap, they are all **[TODAY]**, and each one attacks a different
incumbent at a point where that incumbent structurally cannot respond — BandLab
can't drop the lapse clause without hurting retention, Bandcamp can't add splits
without a collaborator model, and neither can show a demo history they never stored.

---

## Revised open questions

1. Do we position as **storage that sells** (Baton + Bandcamp) or **the layer above
   every DAW** (Baton + BandLab)? Recommendation: **storage that sells**, first.
   Selling has revenue on day one; creation tools are a years-long build against a
   free competitor backed by $65M.
2. Fan-side or artist-side first? Bandcamp's moat is *fans*, not artists. Winning
   artists is achievable; winning buyers is a decade. Recommendation: artist-side
   first, and treat every share link as the fan-side beachhead.
3. Does the no-AI-generation charter survive contact with BandLab's free unlimited
   AI mastering? Note the distinction that makes this coherent: **mastering is
   processing, not generation.** Recommendation: allow AI *processing* (mastering,
   stem separation, cleanup), forbid AI *composition*. Confirm.
4. Undercut Bandcamp's 15% at what number, and is it survivable after Stripe fees?
   Needs a real unit-economics pass before it goes on a pricing page.

## Sources
- BandLab: [creation features](https://www.bandlab.com/creation-features), [membership](https://blog.bandlab.com/bandlab-membership/), [distribution announcement](https://bandlabtechnologies.com/news/bandlab-empowers-creators-by-unlocking-digital-music-distribution-for-its-membership-subscribers/)
- Bandcamp: [artist features](https://bandcamp.com/artists)
- Baton: [baton.media](https://baton.media/), [TechCrunch funding coverage](https://techcrunch.com/2023/11/14/baton-a-music-collaboration-platform-for-unreleased-material-raises-4-million/)
