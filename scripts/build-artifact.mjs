/**
 * Bundle the built app into one self-contained HTML file.
 *
 * Artifact pages run under a strict CSP that blocks every external host, so the
 * JS and CSS have to be inlined rather than linked. Output is body-level
 * content only — no doctype/html/head/body — because the host wraps it.
 *
 *   npm run build && node scripts/build-artifact.mjs
 */

import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const DIST = path.resolve('dist');
const OUT = path.resolve('dist/lokbeat-artifact.html');

const assets = await readdir(path.join(DIST, 'assets'));
const jsFile = assets.find((f) => f.endsWith('.js'));
const cssFile = assets.find((f) => f.endsWith('.css'));
if (!jsFile || !cssFile) throw new Error('Run `npm run build` first — dist/assets is empty.');

const js = await readFile(path.join(DIST, 'assets', jsFile), 'utf8');
const css = await readFile(path.join(DIST, 'assets', cssFile), 'utf8');

/* An inline <script> ends at the first literal "</script" anywhere in its text,
   including inside a string literal. Escaping the slash keeps the JS identical
   while making that sequence impossible. */
const safeJs = js.replace(/<\/script/gi, '<\\/script');

const page = `<title>LokBeat — Splits &amp; Payouts</title>
<style>
${css}

/* The app commits to one dark riso palette rather than tracking the viewer's
   theme, so both the root and the body paint their own ground — otherwise the
   page composites onto whatever the host is using and the ink borders vanish. */
html { background: rgb(var(--lb-surface)); }
body { background: rgb(var(--lb-surface)); color: rgb(var(--lb-paper)); margin: 0; }
</style>

<div id="root"></div>

<script type="module">
${safeJs}
</script>
`;

await writeFile(OUT, page);
console.log(`${OUT}  ${(Buffer.byteLength(page) / 1024).toFixed(0)} KB`);
