// Sort tous les textes de la présentation construite : diapositives, notes, réponses prêtes, phrases des animations,
// et chaque texte dessiné dans une animation, à plusieurs moments de chaque étape (avec sa place, pour reconstituer les calculs).
//   node extraire.mjs <fichier.html> <sortie.json> [moments par étape]
import { ouvrir } from './chrome.mjs';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [page, sortie, moments = '16'] = process.argv.slice(2), c = await ouvrir({ l: 1920, h: 1080 });
await c.aller(pathToFileURL(resolve(page)).href + '?vite'); await c.attendre('window.__pret === true', 20000);
await c.js(`(() => { const P = CanvasRenderingContext2D.prototype, f = P.fillText; window.__vus = null;
  P.fillText = function (s, x, y, ...r) { if (window.__vus && this.globalAlpha > .45) { const t = this.getTransform(), l = this.measureText(s).width * t.a, X = t.a * x + t.c * y + t.e, g = this.textAlign === 'center' ? X - l / 2 : this.textAlign === 'right' ? X - l : X; window.__vus.push([String(s), Math.round(g * 10) / 10, Math.round((t.b * x + t.d * y + t.f) * 10) / 10, Math.round(l * 10) / 10, Math.round((parseFloat(this.font.match(/([\\d.]+)px/)[1]) * t.a) * 10) / 10]); } return f.call(this, s, x, y, ...r); }; })()`);
const n = await c.js('window.__diapo.DIAPOS.length'), tout = [];
for (let i = 0; i < n; i++) {
  await c.js(`window.__diapo.montrer(${i})`); await c.dormir(60);
  tout.push(JSON.parse(await c.js(`(() => { const D = window.__diapo, i = ${i}, d = D.DIAPOS[i], net = (s) => String(s).replace(/\\s+/g, ' ').trim(), nu = (t) => { const e = document.createElement('div'); e.innerHTML = String(t); return net(e.textContent); };
    const s = document.querySelector('section[data-id="' + d.id + '"]'), a = D.lecteurs[i], p = document.querySelector('#toile > .page.la'); let dessins = [];
    if (a) a.def.etapes.forEach((_, k) => { for (let m = 1; m <= ${+moments}; m++) { window.__vus = []; a.montrer(k, m / ${+moments}); dessins.push([k + 1, m / ${+moments}, window.__vus]); window.__vus = null; } });
    return JSON.stringify({ no: i + 1, id: d.id, texte: [...s.querySelectorAll('h1,h2,h3,p,li,span,strong,figcaption,td,th,div')].filter((e) => ![...e.children].some((q) => /^(DIV|P|LI|H1|H2|H3|UL|OL|FIGURE|TABLE|SECTION|SPAN|STRONG)$/.test(q.tagName)) || /^(P|LI|H1|H2|H3)$/.test(e.tagName)).map((e) => net(e.textContent)).filter(Boolean).filter((t, j, l) => l.indexOf(t) === j), page: a || !p ? [] : net(p.innerText).split(/(?<=[.!?]) /), notes: d.notes.map(nu), si: (d.si || []).map((q) => q.map(nu)), phrases: a ? a.def.etapes.map((e) => e.phrase) : [], dessins }); })()`)));
}
writeFileSync(sortie, JSON.stringify(tout)); console.log(tout.length, 'diapositives,', tout.reduce((q, d) => q + d.phrases.length, 0), 'étapes,', tout.reduce((q, d) => q + d.dessins.reduce((r, e) => r + e[2].length, 0), 0), 'textes dessinés'); await c.fermer();
