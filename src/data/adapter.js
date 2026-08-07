/**
 * Persistence boundary.
 *
 * Everything above this file talks to `{ load, save }` and nothing else. The
 * local adapter is what ships today; a Supabase adapter implementing the same
 * two methods drops in without touching a component or a reducer. Keeping this
 * seam honest now is what makes the backend swap boring later.
 */

const KEY = 'lokbeat:splits:v1';

export const localAdapter = {
  name: 'local',
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null; // corrupt or unavailable storage falls through to the seed
    }
  },
  async save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Quota or private mode. Losing a draft split is bad but not fatal, and
      // it must never take the UI down mid-negotiation.
    }
  },
};

/**
 * Shape a Supabase adapter must implement. Left as a comment rather than a stub
 * so nobody mistakes an empty function for a working integration.
 *
 *   export const supabaseAdapter = (client, userId) => ({
 *     name: 'supabase',
 *     async load() { ... select pots + holders + payouts, RLS-scoped ... },
 *     async save(state) { ... upsert; batched; last-write-wins per pot ... },
 *   });
 */
