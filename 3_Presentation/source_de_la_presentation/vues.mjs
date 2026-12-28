// Photographie des diapositives, pour les relire : node vues.mjs <fichier.html> <dossier> [--diapos 1,2,5] [--etape k] [--l 1920] [--h 1080] [--attente 900] [--params ?sans3d]
import { ouvrir } from './chrome.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const [page, dossier] = process.argv.slice(2, 4), l = +arg('--l', 1920), h = +arg('--h', 1080), attente = +arg('--attente', 900), etape = arg('--etape', null) === 'fin' ? '99' : arg('--etape', null), avance = +arg('--p', 1);
mkdirSync(dossier, { recursive: true });
const c = await ouvrir({ l, h }); await c.aller(pathToFileURL(resolve(page)).href + arg('--params', '')); await c.attendre('window.__pret === true', 20000).catch(() => console.log('PAS PRÊT'));
const n = await c.js('window.__diapo.N'), liste = arg('--diapos', null) ? arg('--diapos').split(',').map(Number) : Array.from({ length: n }, (_, i) => i + 1);
for (const i of liste) {
  await c.js(`window.__diapo.montrer(${i - 1}${etape === null ? '' : `, Math.min(${etape}, (window.__diapo.lecteurs[${i - 1}] || {dernier: ${etape}}).dernier), ${avance}`})`); await c.dormir(attente);
  if (etape === '99') await c.js(`(() => { const a = window.__diapo.lecteurs[${i - 1}]; if (a) a.montrer(a.dernier, 1); })()`), await c.dormir(150);
  writeFileSync(`${dossier}/d${String(i).padStart(2, '0')}${etape === null ? '' : `_${etape === '99' ? 'fin' : etape}`}.jpg`, await c.photo(null, 82));
}
// ce qui dépasse, dans chaque diapositive
const avis = await c.js(`(() => { const s = []; const P = document.getElementById('plateau').getBoundingClientRect(), B = document.getElementById('barre').getBoundingClientRect(); return JSON.stringify(s); })()`);
console.log('console :', JSON.stringify(c.journal).slice(0, 3000)); console.log('réseau :', JSON.stringify((c.requetes || []).filter((u) => !/^(data|file|blob):/.test(u.url || u))).slice(0, 600)); await c.fermer();
