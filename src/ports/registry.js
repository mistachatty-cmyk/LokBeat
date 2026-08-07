/**
 * Ports — every way work leaves LokBeat.
 *
 * A port is a small declarative object. Nothing in the app imports a port
 * directly; features ask the registry for ports matching a capability, so a new
 * destination (LokBook, DistroKid, whatever ships next) is one file plus one
 * `register()` call, with no edits anywhere else.
 *
 * Honesty rule, enforced by the UI: `status` is either 'live' (works right now,
 * on this device, with no key and no bill) or 'planned' (needs an integration
 * we don't have). A planned port renders as a disabled row that says what it's
 * waiting on. Nothing is allowed to look shipped when it isn't.
 */

const ports = new Map();

export function register(port) {
  if (!port?.id) throw new Error('A port needs an id');
  if (!['live', 'planned'].includes(port.status)) {
    throw new Error(`Port ${port.id}: status must be 'live' or 'planned'`);
  }
  if (port.status === 'live' && typeof port.run !== 'function') {
    throw new Error(`Port ${port.id}: a live port must implement run()`);
  }
  ports.set(port.id, port);
  return port;
}

export const getPort = (id) => ports.get(id);

export function listPorts({ capability, category, status } = {}) {
  return [...ports.values()]
    .filter((p) => !capability || p.capabilities?.includes(capability))
    .filter((p) => !category || p.category === category)
    .filter((p) => !status || p.status === status)
    .sort((a, b) => (a.status === b.status ? a.label.localeCompare(b.label) : a.status === 'live' ? -1 : 1));
}

export const CATEGORIES = {
  social: 'Social',
  dsp: 'Streaming & distribution',
  web: 'Web & embeds',
  file: 'Files & records',
  app: 'Our apps',
};

/** Capabilities a port can declare it accepts. */
export const CAPABILITIES = {
  splitSheet: 'split-sheet',   // the pie + names + percentages
  payoutRecord: 'payout-record',
  track: 'track',
  release: 'release',
};
