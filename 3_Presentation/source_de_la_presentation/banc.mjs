// Photographie une animation : node banc.mjs flou [--nom flou] [--etape 3] [--p .2,.5,1] [--dans dossier]
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ouvrir } from './chrome.mjs';
const ICI = dirname(fileURLToPath(import.meta.url)), arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, nom = process.argv[2];
const D = resolve(arg('--dans') || join(process.env.TEMP || '.', 'va-bancs')); mkdirSync(D, { recursive: true }); const html = join(D, `banc_${nom}.html`);
const r = spawnSync(process.execPath, [join(ICI, 'construire.mjs'), '--banc', nom, '--sortie', html, ...(arg('--nom') ? ['--nom', arg('--nom')] : [])], { encoding: 'utf8' }); if (r.status) { console.error(r.stderr); process.exit(1); }
const n = await ouvrir({ l: 1760, h: 1000 }), e = arg('--etape'), p = arg('--p') || (e ? '.25,.5,.75,1' : '.3,.65,1');
try { await n.aller(pathToFileURL(html).href + `#p=${p}${e ? '&etape=' + e : ''}`); await n.attendre('window.__pret === true'); const b = await n.js('(() => { const r = document.getElementById("banc").getBoundingClientRect(); return { x: 0, y: 0, width: Math.ceil(r.right), height: Math.ceil(r.bottom) }; })()'); const f = join(D, `${nom}${e ? '_' + e : ''}.jpg`); writeFileSync(f, await n.photo(b, 86)); console.log('PHOTO', f, b.width + 'x' + b.height); const a = await n.js('window.__avis'); console.log(a.length ? a.join('\n') : 'aucun avis'); if (n.journal.length) console.log('JOURNAL\n' + n.journal.join('\n')); } finally { await n.fermer(); }
