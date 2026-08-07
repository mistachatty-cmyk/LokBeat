import { makeHolder, ACCEPTANCE } from '@/lib/splits';

const accepted = (h) => ({ ...h, acceptance: ACCEPTANCE.accepted, acceptedAt: Date.now() - 864e5 });

/**
 * Two pots that show both halves of the product: a recording's royalty split,
 * and a one-night event fee. Same data shape, same engine, same payout path —
 * which is the argument for building events into the core rather than bolting
 * them on later.
 */
export const seed = {
  pots: [
    {
      id: 'pot_track_1',
      kind: 'track',
      title: 'Nightshift (unreleased)',
      subtitle: 'v4 · rough mix · 142 BPM · F min',
      potCents: 10000,
      potLabel: 'Sale price',
      holders: [
        accepted(makeHolder({ name: 'Mista Chatty', role: 'Artist', shareBp: 6000 })),
        accepted(makeHolder({ name: 'Rell', role: 'Producer', shareBp: 1700 })),
        makeHolder({ name: 'J. Vance', role: 'Writer', shareBp: 1000 }),
        makeHolder({ name: 'Ari Sound', role: 'Mix', shareBp: 1000 }),
        makeHolder({ name: 'Deja', role: 'Feature', shareBp: 300 }),
      ],
      createdAt: Date.now() - 6048e5,
      updatedAt: Date.now(),
    },
    {
      id: 'pot_event_1',
      kind: 'event',
      title: 'Warehouse show · Fri',
      subtitle: 'Door split after venue cut',
      potCents: 250000,
      potLabel: 'Guarantee + door',
      holders: [
        accepted(makeHolder({ name: 'Mista Chatty', role: 'Headliner', shareBp: 4000 })),
        makeHolder({ name: 'Nova', role: 'Support', shareBp: 1500 }),
        accepted(makeHolder({ name: 'DJ Pree', role: 'DJ', shareBp: 1000 })),
        makeHolder({ name: 'Kev', role: 'Sound Engineer', shareBp: 1200, locked: true }),
        makeHolder({ name: 'Loud House', role: 'Promoter', shareBp: 1500 }),
        makeHolder({ name: 'Tasha', role: 'Photographer', shareBp: 800 }),
      ],
      createdAt: Date.now() - 12096e5,
      updatedAt: Date.now(),
    },
  ],
  payouts: [],
};
