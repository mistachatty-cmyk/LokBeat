/**
 * Split state.
 *
 * Deliberately a reducer over plain objects with a pluggable persistence
 * adapter, not a library. Everything a "pot" needs — a recording's royalties or
 * a one-night event fee — is the same shape, so both surfaces share this store
 * and the payout engine only ever learns one data model.
 */

import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import {
  makeHolder, moveBoundary, setShareBalanced, splitEvenly, absorbRemainder,
  normalize, ACCEPTANCE,
} from '@/lib/splits';
import { localAdapter } from '@/data/adapter';

const SplitCtx = createContext(null);
export const useSplits = () => {
  const ctx = useContext(SplitCtx);
  if (!ctx) throw new Error('useSplits must be used inside <SplitProvider>');
  return ctx;
};

function reducer(state, action) {
  const pots = state.pots;
  const patch = (id, holders) => ({
    ...state,
    pots: pots.map((p) => (p.id === id ? { ...p, holders, updatedAt: Date.now() } : p)),
  });
  const pot = (id) => pots.find((p) => p.id === id);

  switch (action.type) {
    case 'hydrate':
      return { ...state, ...action.payload, hydrated: true };

    case 'selectPot':
      return { ...state, activePotId: action.id, selectedHolderId: null };

    case 'setPot': {
      const p = pot(action.id);
      if (!p) return state;
      return { ...state, pots: pots.map((x) => (x.id === action.id ? { ...x, ...action.patch } : x)) };
    }

    case 'addHolder': {
      const p = pot(action.id);
      if (!p) return state;
      // A new person starts at zero and takes their share from whoever has the
      // most — never silently unbalancing the table to make room.
      const holder = makeHolder(action.holder);
      const next = [...p.holders, holder];
      if (p.holders.length === 0) return patch(action.id, [{ ...holder, shareBp: 10000 }]);

      const fattestIndex = p.holders.reduce((best, h, i, arr) => (h.shareBp > arr[best].shareBp ? i : best), 0);
      const take = Math.min(p.holders[fattestIndex].shareBp, Math.round(10000 / next.length));
      return patch(action.id, next.map((h, i) => {
        if (i === fattestIndex) return { ...h, shareBp: h.shareBp - take, acceptance: revoke(h) };
        if (i === next.length - 1) return { ...h, shareBp: take };
        return h;
      }));
    }

    case 'removeHolder': {
      const p = pot(action.id);
      if (!p) return state;
      const remaining = p.holders.filter((h) => h.id !== action.holderId);
      // Their share doesn't evaporate — it gets redistributed proportionally.
      return patch(action.id, normalize(remaining));
    }

    case 'updateHolder': {
      const p = pot(action.id);
      if (!p) return state;
      return patch(action.id, p.holders.map((h) => (h.id === action.holderId ? { ...h, ...action.patch } : h)));
    }

    case 'moveBoundary': {
      const p = pot(action.id);
      return p ? patch(action.id, moveBoundary(p.holders, action.index, action.deltaBp)) : state;
    }

    case 'setShare': {
      const p = pot(action.id);
      return p ? patch(action.id, setShareBalanced(p.holders, action.holderId, action.shareBp)) : state;
    }

    case 'splitEvenly': {
      const p = pot(action.id);
      return p ? patch(action.id, splitEvenly(p.holders)) : state;
    }

    case 'absorbRemainder': {
      const p = pot(action.id);
      return p ? patch(action.id, absorbRemainder(p.holders, action.holderId)) : state;
    }

    case 'setAcceptance': {
      const p = pot(action.id);
      if (!p) return state;
      return patch(action.id, p.holders.map((h) =>
        h.id === action.holderId
          ? { ...h, acceptance: action.acceptance, acceptedAt: action.acceptance === ACCEPTANCE.accepted ? Date.now() : null }
          : h));
    }

    case 'selectHolder':
      return { ...state, selectedHolderId: action.holderId };

    case 'recordPayout':
      return { ...state, payouts: [action.payout, ...state.payouts] };

    default:
      return state;
  }
}

const revoke = (h) => (h.acceptance === ACCEPTANCE.accepted ? ACCEPTANCE.stale : h.acceptance);

export function SplitProvider({ children, adapter = localAdapter, seed }) {
  const [state, dispatch] = useReducer(reducer, {
    pots: seed?.pots ?? [],
    payouts: seed?.payouts ?? [],
    activePotId: seed?.pots?.[0]?.id ?? null,
    selectedHolderId: null,
    hydrated: false,
  });

  // Load once, then persist on every change. The adapter is the only thing that
  // has to be swapped when this moves off the device and onto Postgres.
  useEffect(() => {
    let live = true;
    adapter.load().then((saved) => {
      if (live && saved) dispatch({ type: 'hydrate', payload: saved });
      else if (live) dispatch({ type: 'hydrate', payload: {} });
    });
    return () => { live = false; };
  }, [adapter]);

  useEffect(() => {
    if (!state.hydrated) return;
    adapter.save({ pots: state.pots, payouts: state.payouts, activePotId: state.activePotId });
  }, [adapter, state.hydrated, state.pots, state.payouts, state.activePotId]);

  const value = useMemo(() => {
    const activePot = state.pots.find((p) => p.id === state.activePotId) ?? state.pots[0] ?? null;
    return { ...state, activePot, dispatch };
  }, [state]);

  return <SplitCtx.Provider value={value}>{children}</SplitCtx.Provider>;
}
