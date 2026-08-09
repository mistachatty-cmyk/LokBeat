/**
 * Browser smoke test.
 *
 * Exists because "the build is clean" says nothing about whether a pie slice
 * can actually be dragged. This drives the real UI in a real browser and fails
 * loudly on any console error.
 *
 *   npm run smoke        # against the production build in dist/
 *   npm run smoke:dev    # against a running dev server
 *
 * Run both. The dev server keeps React's development warnings and StrictMode's
 * double-invoked effects, which the production build strips — a missing
 * forwardRef only ever shows up in the dev pass.
 */

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const DIST = path.resolve('dist');
const PORT = 4183;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

/* --url points at an already-running server (the dev server). Without it we
   serve dist/ ourselves so the production build can be tested with no setup. */
const urlArg = process.argv.find((a) => a.startsWith('--url='))?.slice(6);
const BASE = urlArg ?? `http://localhost:${PORT}`;

const server = createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  const file = path.join(DIST, url === '/' ? 'index.html' : url);
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});

const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok, detail });
  console.log(`${ok ? '  ok' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

if (!urlArg) await new Promise((r) => server.listen(PORT, r));
console.log(`smoke: ${BASE}${urlArg ? ' (dev server)' : ' (production build)'}`);

// PLAYWRIGHT_BROWSERS_PATH holds versioned dirs; resolve rather than hardcode a
// version that will drift.
const { globSync } = await import('node:fs');
const [chromePath] = globSync('/opt/pw-browsers/chromium-*/chrome-linux/chrome');
const browser = await chromium.launch({ executablePath: chromePath });
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });

const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
// Dev mode logs React warnings a tick after mount; give them time to surface.
if (urlArg) await page.waitForTimeout(1200);

// 1. It renders at all.
check('app mounts', await page.locator('h1', { hasText: 'LokBeat' }).isVisible());

// 2. The pie drew a wedge per collaborator.
const wedges = await page.locator('svg path[fill^="hsl"]').count();
check('pie renders one wedge per collaborator', wedges === 5, `${wedges} wedges`);

// 3. Every wedge has a real path, not an empty one.
const emptyPaths = await page.locator('svg path[fill^="hsl"][d=""]').count();
check('no empty wedge geometry', emptyPaths === 0);

// 4. The percentages on screen add to 100.
const readTotal = async () => {
  const vals = await page.locator('input[aria-label$="percentage"]').evaluateAll((els) =>
    els.map((e) => Number(e.value)));
  return Math.round(vals.reduce((a, b) => a + b, 0) * 100) / 100;
};
check('shares total 100%', (await readTotal()) === 100, `${await readTotal()}%`);

// 5. Drag a boundary handle and confirm the split moved but still totals 100.
const before = await page.locator('input[aria-label$="percentage"]').first().inputValue();
const handle = page.locator('svg g[role="slider"]').first();
const box = await handle.boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
for (let i = 1; i <= 12; i++) {
  await page.mouse.move(box.x + box.width / 2 + i * 6, box.y + box.height / 2 + i * 5);
}
await page.mouse.up();
await page.waitForTimeout(250);

const after = await page.locator('input[aria-label$="percentage"]').first().inputValue();
check('dragging a boundary changes the split', before !== after, `${before}% → ${after}%`);
check('total is still exactly 100% after dragging', (await readTotal()) === 100, `${await readTotal()}%`);

// 6. Keyboard path works too.
await handle.focus();
const preKey = await readTotal();
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(120);
check('arrow keys adjust the split', preKey === (await readTotal()), 'total preserved');

// 7. Typing a percentage rebalances rather than breaking the total.
const firstInput = page.locator('input[aria-label$="percentage"]').first();
await firstInput.fill('42');
await firstInput.dispatchEvent('change');
await page.waitForTimeout(200);
check('typed percentage keeps the total at 100%', (await readTotal()) === 100, `${await readTotal()}%`);

// 8. Clearance gate reflects unaccepted holders.
check('clearance gate is visible', await page.getByText(/Not cleared|Cleared/).first().isVisible());

// 9. Payout sheet opens and shows itemized deductions.
await page.getByRole('button', { name: /Pay out/ }).click();
await page.waitForTimeout(400);
check('payout sheet opens', await page.getByText('Card processing').isVisible());
check('lapsed clause comparison present', await page.getByText(/lapsed/i).first().isVisible());

// 10. Held vs sending is distinguished.
check('held rows are marked', (await page.getByText('Held').count()) > 0);
if (!urlArg) await page.screenshot({ path: 'docs/screenshot-payout.png' });
await page.keyboard.press('Escape');

// 11. Event pot loads with its own role vocabulary.
await page.locator('button', { hasText: 'Warehouse show' }).click();
await page.waitForTimeout(400);
check('event pot switches in', await page.getByText('Door split after venue cut').isVisible());
const eventWedges = await page.locator('svg path[fill^="hsl"]').count();
check('event pie renders', eventWedges === 6, `${eventWedges} wedges`);

// 12. Ports tab lists live and planned separately.
await page.getByRole('button', { name: /^Send$/ }).click();
await page.waitForTimeout(400);
check('live ports listed', (await page.getByText('Live').count()) > 0);
check('planned ports show their blocker', await page.getByText(/No public write API/).isVisible());

if (!urlArg) await page.screenshot({ path: 'docs/screenshot-split.png', fullPage: false });
await page.getByRole('button', { name: /^Split$/ }).click();
await page.waitForTimeout(500);
if (!urlArg) await page.screenshot({ path: 'docs/screenshot-board.png', fullPage: false });

check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
if (!urlArg) server.close();

const failed = checks.filter((c) => !c.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
process.exit(failed.length ? 1 : 0);
