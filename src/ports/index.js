/**
 * Port definitions. Import this once at app start to populate the registry.
 *
 * Everything marked `live` runs entirely on-device: the Web Share API, the
 * clipboard, a Blob download, or a string of HTML. No keys, no server, no
 * per-call cost — which is the constraint the whole integration layer is built
 * under, not an accident of it being early.
 */

import { register, CATEGORIES, CAPABILITIES } from './registry';
import { formatMoney, formatBp } from '@/lib/money';
import { splitFingerprint } from '@/lib/splits';

/* ── Payload builders ──────────────────────────────────────────────────── */

export function splitSheetText(pot) {
  const lines = pot.holders.map(
    (h) => `${h.name} — ${h.role} — ${formatBp(h.shareBp)} — ${formatMoney(Math.round((pot.potCents * h.shareBp) / 10000))}`,
  );
  return [
    pot.title,
    pot.subtitle,
    '',
    `Pot: ${formatMoney(pot.potCents)}`,
    '',
    ...lines,
    '',
    `Split ${splitFingerprint(pot.holders)} · via LokBeat`,
  ].filter(Boolean).join('\n');
}

export function splitSheetCsv(pot) {
  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const rows = [
    ['name', 'role', 'share_bp', 'share_pct', 'amount_cents', 'acceptance'],
    ...pot.holders.map((h) => [
      h.name, h.role, h.shareBp, (h.shareBp / 100).toFixed(2),
      Math.round((pot.potCents * h.shareBp) / 10000), h.acceptance,
    ]),
  ];
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}

/** The portable record. This is the shape other apps consume. */
export function splitManifest(pot) {
  return {
    format: 'lokbeat.split/1',
    id: pot.id,
    kind: pot.kind,
    title: pot.title,
    potCents: pot.potCents,
    fingerprint: splitFingerprint(pot.holders),
    exportedAt: new Date().toISOString(),
    holders: pot.holders.map((h) => ({
      name: h.name, role: h.role, shareBp: h.shareBp, acceptance: h.acceptance,
    })),
  };
}

/* ── Helpers ───────────────────────────────────────────────────────────── */

function download(filename, contents, type) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return { ok: true, message: `Saved ${filename}` };
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'split';

async function copy(text) {
  await navigator.clipboard.writeText(text);
  return { ok: true, message: 'Copied to clipboard' };
}

/* ── Live ports ────────────────────────────────────────────────────────── */

register({
  id: 'share-sheet',
  label: 'Instagram, TikTok, anywhere',
  category: CATEGORIES.social,
  status: 'live',
  capabilities: [CAPABILITIES.splitSheet, CAPABILITIES.track],
  blurb: 'Hands the split card to your phone’s share sheet — Stories, Reels, DMs, whatever you have installed.',
  available: () => typeof navigator !== 'undefined' && !!navigator.share,
  unavailableReason: 'Your browser has no share sheet. Use Copy instead.',
  async run(pot) {
    await navigator.share({ title: pot.title, text: splitSheetText(pot) });
    return { ok: true, message: 'Handed to the share sheet' };
  },
});

register({
  id: 'copy-text',
  label: 'Copy split sheet',
  category: CATEGORIES.file,
  status: 'live',
  capabilities: [CAPABILITIES.splitSheet],
  blurb: 'Plain text, ready to paste into a group chat or an email.',
  run: (pot) => copy(splitSheetText(pot)),
});

register({
  id: 'csv',
  label: 'Download CSV',
  category: CATEGORIES.file,
  status: 'live',
  capabilities: [CAPABILITIES.splitSheet, CAPABILITIES.payoutRecord],
  blurb: 'For your accountant, or for anyone who wants it in a spreadsheet.',
  run: (pot) => download(`${slug(pot.title)}-split.csv`, splitSheetCsv(pot), 'text/csv'),
});

register({
  id: 'manifest',
  label: 'Download .loksplit',
  category: CATEGORIES.file,
  status: 'live',
  capabilities: [CAPABILITIES.splitSheet],
  blurb: 'The open record of this deal — JSON, fingerprinted, readable by anything. Your data leaves whole.',
  run: (pot) =>
    download(`${slug(pot.title)}.loksplit.json`, JSON.stringify(splitManifest(pot), null, 2), 'application/json'),
});

register({
  id: 'embed',
  label: 'Website embed',
  category: CATEGORIES.web,
  status: 'live',
  capabilities: [CAPABILITIES.splitSheet, CAPABILITIES.release],
  blurb: 'An anchor + credits block you can paste into your own site. Static HTML, no script tag.',
  run(pot) {
    const rows = pot.holders
      .map((h) => `    <li><span>${h.name}</span> <em>${h.role}</em> <b>${formatBp(h.shareBp)}</b></li>`)
      .join('\n');
    const html = `<section id="${slug(pot.title)}" class="lokbeat-credits">
  <h3>${pot.title}</h3>
  <ul>
${rows}
  </ul>
  <p><small>Split ${splitFingerprint(pot.holders)} · verified on LokBeat</small></p>
</section>`;
    return copy(html);
  },
});

/* ── Planned ports ─────────────────────────────────────────────────────── */
/* Each one names the specific thing it's blocked on. "Coming soon" with no
   reason attached is how roadmaps rot. */

register({
  id: 'spotify',
  label: 'Spotify',
  category: CATEGORIES.dsp,
  status: 'planned',
  capabilities: [CAPABILITIES.release],
  blurb: 'Link a released track to its Spotify URI so the credits page resolves both ways.',
  blockedOn: 'Spotify Web API app registration + OAuth. Free, but needs a registered redirect URI.',
});

register({
  id: 'apple-music',
  label: 'Apple Music',
  category: CATEGORIES.dsp,
  status: 'planned',
  capabilities: [CAPABILITIES.release],
  blurb: 'Same link-back for Apple Music, plus a pre-add link for pre-releases.',
  blockedOn: 'Apple Developer membership ($99/yr) for a MusicKit token.',
});

register({
  id: 'distrokid',
  label: 'DistroKid',
  category: CATEGORIES.dsp,
  status: 'planned',
  capabilities: [CAPABILITIES.release],
  blurb: 'Push a cleared track straight to distribution with its splits already attached.',
  blockedOn: 'No public write API. Needs a partnership conversation, or a hand-off export they accept.',
});

register({
  id: 'stripe-connect',
  label: 'Stripe Connect payouts',
  category: CATEGORIES.dsp,
  status: 'planned',
  capabilities: [CAPABILITIES.payoutRecord],
  blurb: 'Actually move the money — each collaborator paid their percentage automatically at sale.',
  blockedOn: 'Connected-account onboarding + a server to hold the secret key. The payout engine is already written against it.',
});

register({
  id: 'lokbook',
  label: 'LokBook',
  category: CATEGORIES.app,
  status: 'planned',
  capabilities: [CAPABILITIES.track, CAPABILITIES.splitSheet],
  blurb: 'Attach a hand-drawn flip as the track’s visualizer, and carry one identity across both apps.',
  blockedOn: 'Deferred by choice. The bridge is a port like any other — flip MODULES.lokbook on when the design lands.',
});

export { listPorts, getPort, CATEGORIES, CAPABILITIES } from './registry';
