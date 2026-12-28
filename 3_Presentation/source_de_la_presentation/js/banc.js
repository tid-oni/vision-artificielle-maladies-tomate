// Banc d'essai : toutes les étapes d'une animation sur une seule planche, ou une étape en grand. Il signale les textes trop petits, coupés ou superposés.
import { __NOM__ as A } from './ateliers/__ATELIER__.js';
import { Dessin, L, H } from './dessin.js';
import { charger } from './images.js';

const q = new URLSearchParams(location.hash.slice(1)), ps = (q.get('p') || '.3,.65,1').split(',').map(Number), seule = q.get('etape'), avis = new Set();
/** Où tombe chaque texte, en unités de la toile. */
function surveiller(g, k, p) {
  const c = g.c, brut = c.fillText.bind(c), vus = []; c.fillText = (s, x, y) => {
    brut(s, x, y); const m = c.getTransform(), e = g.e, l = c.measureText(s).width, t = parseFloat(c.font.match(/([\d.]+)px/)[1]) * Math.hypot(m.a, m.b) / e, x0 = c.textAlign === 'center' ? x - l / 2 : c.textAlign === 'right' ? x - l : x;
    const X = (m.a * x0 + m.e) / e, Y = (m.d * y + m.f) / e, W = l * m.a / e; if (c.globalAlpha < .25 || !String(s).trim()) return; const ou = `étape ${k}, p=${p} : « ${s} »`;
    if (t < (/[a-zà-ÿ]{3}/i.test(s) ? 20.5 : 14.5)) avis.add(`TROP PETIT (${t.toFixed(1)}) ${ou}`); if (X < 1 || X + W > L - 1 || Y - t * .75 < 0 || Y + t * .2 > H) avis.add(`SORT DE LA TOILE ${ou} (x ${X.toFixed(0)} à ${(X + W).toFixed(0)}, y ${Y.toFixed(0)})`);
    for (const v of vus) if (v.s !== s && X < v.X + v.W - 2 && X + W > v.X + 2 && Y - t * .62 < v.Y - 1 && Y > v.Y - v.t * .62 + 1) avis.add(`SUPERPOSÉ ${ou} avec « ${v.s} »`); vus.push({ s, X, Y, W, t });
  };
}
(async () => {
  await document.fonts.ready; await Promise.all([document.fonts.load('400 24px "Instrument Sans"'), document.fonts.load('700 24px "Instrument Sans"')]); await charger(A.images || []); const B = document.getElementById('banc'); document.body.style.cssText = 'overflow:visible;background:#f0f5f1;font-size:15px'; document.documentElement.style.cssText = 'overflow:visible;height:auto;font-size:10px';
  A.etapes.forEach((e, i) => { if (e.phrase.length > 112) avis.add(`PHRASE LONGUE (${e.phrase.length}) étape ${i}`); });
  const vues = seule !== null ? ps.map((p) => [+seule, p]) : A.etapes.flatMap((_, k) => (k ? ps : [1]).map((p) => [k, p])), l = seule !== null ? 1260 : 560, col = seule !== null ? 1 : 3;
  const dessiner = () => { B.innerHTML = ''; B.style.cssText = `display:grid;grid-template-columns:repeat(${col},${l}px);gap:14px;padding:10px;width:${col * (l + 14) + 6}px`; let rang = -1; for (const [k, p] of vues) { const f = document.createElement('figure'), c = document.createElement('canvas'), t = document.createElement('figcaption'); if (k !== rang && col > 1) f.style.gridColumn = '1'; rang = k; c.width = l; c.height = Math.round(l * H / L); c.style.cssText = 'display:block;outline:1px solid #c9d6cd'; t.textContent = `${k} · p=${p} · ${A.etapes[k].phrase}`; t.style.cssText = 'font:13px/1.25 system-ui;color:#10261a;height:34px'; f.append(c, t); B.append(f); const g = new Dessin(c); g.ouvrir(2.4 + p); surveiller(g, k, p); try { A.dessiner(g, k, p, 2.4 + p); } catch (e) { avis.add(`ERREUR étape ${k}, p=${p} : ${e.stack || e}`); } } };
  dessiner(); await new Promise((r) => setTimeout(r, 700)); dessiner(); window.__avis = [...avis]; window.__pret = true;
})().catch((e) => { window.__avis = ['ERREUR ' + (e.stack || e)]; window.__pret = true; });
