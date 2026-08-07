/**
 * Every commercial number in LokBeat lives here. One file, one place to argue.
 *
 * These are business decisions, not implementation details — nothing else in the
 * codebase should hardcode a rate. If a number appears in a component, it's a bug.
 */

export const RATES = {
  /**
   * Platform cut on a marketplace sale, in basis points.
   * Bandcamp: 1500bp digital / 1000bp merch. We undercut on both.
   */
  saleFeeBp: 1000, // 10%
  merchFeeBp: 700, // 7%

  /**
   * Cut taken on future royalties after a paid membership lapses.
   *
   * BandLab's equivalent clause is 2000bp (20%). We deliberately undercut at
   * half that rather than going to zero: the position is "we are cheaper than
   * the hostage", not "there is no hostage".
   *
   * Set to 0 to run the no-clause-at-all posture instead. Nothing else in the
   * codebase needs to change — the ledger, the pricing page, and the comparison
   * table all read this value.
   */
  lapsedRoyaltyBp: 1000, // 10% vs BandLab's 20%
  competitorLapsedRoyaltyBp: 2000, // for the side-by-side comparison UI

  /** Processor cost we model when previewing a payout. Stripe-shaped. */
  processorPctBp: 290,
  processorFixedCents: 30,
};

export const PAYOUT = {
  /** Bandcamp pays in 24-48h. BandLab lags ~3 months. We target same-day. */
  targetSettlementHours: 24,
  /** Below this, we hold and batch rather than burn a fixed fee per transfer. */
  minTransferCents: 100,
  /** Rounding remainders go to this strategy. See lib/money.js. */
  remainderStrategy: 'largest-remainder',
};

export const SPLITS = {
  /** A split table must sum to exactly this before a track can be cleared. */
  totalBp: 10000,
  /** Smallest slice anyone can hold. Guards against 0.001% dust rows. */
  minShareBp: 1,
  maxCollaborators: 32,
};

/**
 * AI posture, per the product charter.
 *
 * `allowGeneration: false` is the charter — LokBeat does not generate music.
 * `maxCostPerCallUsd: 0` is the harder constraint and the one that shapes the
 * code: every AI-ish feature must run on-device (Web Audio, WASM, heuristics)
 * with no metered API behind it. Anything that would bill per call must be
 * gated behind this flag and off by default.
 */
export const AI = {
  allowGeneration: false,
  allowProcessing: true, // mastering, stem cleanup, analysis
  maxCostPerCallUsd: 0, // hard zero — on-device only
  onDeviceOnly: true,
};

/** Feature flags. Modules register themselves; nothing here imports them. */
export const MODULES = {
  splits: true,
  payouts: true,
  events: true,
  ports: true,
  distribution: true,
  lokbook: false, // deferred — the bridge is stubbed and registers when true
  studio: false,
  marketplace: false,
};

export const TIERS = {
  free: { label: 'Starter', priceCents: 0, tracks: 25, versionsPerTrack: 3, canSell: false },
  pro: { label: 'Pro', priceCents: 599, tracks: Infinity, versionsPerTrack: Infinity, canSell: true },
};
