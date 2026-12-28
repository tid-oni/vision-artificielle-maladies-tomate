// Photographie toutes les étapes des animations, dans la vraie présentation : node etapes.mjs <fichier.html> <dossier> --diapos 8,9 [--p .4,1]
import { ouvrir } from './chrome.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const [page, dossier] = process.argv.slice(2, 4), P = arg('--p', '.4,1').split(',').map(Number); mkdirSync(dossier, { recursive: true });
const c = await ouvrir({ l: 1920, h: 1080 }); await c.aller(pathToFileURL(resolve(page)).href); await c.attendre('window.__pret === true', 20000);
for (const i of arg('--diapos').split(',').map(Number)) {
  await c.js(`window.__diapo.montrer(${i - 1})`); await c.dormir(500); const n = await c.js(`window.__diapo.lecteurs[${i - 1}] ? window.__diapo.lecteurs[${i - 1}].dernier : -1`);
  for (let k = 0; k <= n; k++) for (const p of k ? P : [1]) { await c.js(`window.__diapo.lecteurs[${i - 1}].montrer(${k}, ${p}); new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`); writeFileSync(`${dossier}/d${String(i).padStart(2, '0')}_e${String(k).padStart(2, '0')}_p${String(Math.round(p * 100)).padStart(3, '0')}.jpg`, await c.photo({ x: 732, y: 41, width: 1188, height: 722 }, 84)); }
}
console.log('console :', JSON.stringify(c.journal).slice(0, 2500)); await c.fermer();
