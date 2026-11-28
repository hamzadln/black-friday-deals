// MARKDOWN — a black-friday-deal-finder-01 entry (Node 22, standard library only).
//
// The site is this directory's app/ folder: plain static files a browser opens at app/index.html
// (ES modules, one stylesheet, no build step), its deals held in its own files, and nothing it
// runs, styles or shows loads over the network. The program hands it in: it copies app/ and
// screenshots/ from beside this file to /output and writes /output/dossier.json, the summary the
// judge reads (the screenshots, the first load's files and bytes, and the source), with the
// vendored makefun library. Leave vendor/makefun-frontend.ts as it is: the scorer requires
// dossier.json to be byte for byte what its own copy writes.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files and directories in app/ or
// 16 MiB of app files: app/ counts beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

// The program checks its own output the way the gate does, so a broken sheet is caught here
// rather than in the grading: the screenshots the judge opens have to be there, the site has to
// carry its own deals, and every price in the sheet has to agree with the usual price beside it.
const shots = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.'));
if (shots.length < 3 || shots.length > 4) {
  process.stderr.write(`markdown: screenshots/ holds ${shots.length} images: hand in 3 or 4\n`);
  process.exit(1);
}
for (const name of shots) {
  const path = join(out, 'screenshots', name);
  if (!statSync(path).isFile()) {
    process.stderr.write(`markdown: screenshots/${name} is not a regular file\n`);
    process.exit(1);
  }
  if (statSync(path).size > 262144) {
    process.stderr.write(`markdown: screenshots/${name} is over 256 KiB\n`);
    process.exit(1);
  }
}
const deals = readFileSync(join(out, 'app', 'data.js'), 'utf8');
const count = (deals.match(/^\s*\{$/gm) ?? []).length;
if (count < 10) {
  process.stderr.write(`markdown: app/data.js holds ${count} deals: the sheet needs a real board of them\n`);
  process.exit(1);
}
const bad = [...deals.matchAll(/price:\s*([0-9.]+),\s*was:\s*([0-9.]+)/g)]
  .filter((match) => Number(match[1]) >= Number(match[2]) || Number(match[2]) <= 0);
if (bad.length > 0) {
  process.stderr.write(`markdown: ${bad.length} deals have a sale price that is not below the usual price\n`);
  process.exit(1);
}
process.stdout.write(`markdown: ${count} deals checked, ${shots.length} screenshots, dossier written to ${join(out, 'dossier.json')}\n`);
