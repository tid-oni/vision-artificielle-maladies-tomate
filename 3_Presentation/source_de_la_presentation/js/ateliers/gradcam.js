// Grad-CAM : où le réseau a-t-il regardé ? De vraies cartes 7 × 7, leurs vrais poids, la somme pour une case, puis la lumière sur la photo.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, mele, lisse, teinte, lueur, fr, pc } from '../dessin.js';

const G = V.gradcam, Q = G.cartes, [PI, PJ] = G.pic, FINI = G.alternariose.grille, SUR = V.degradations.reference;
const N = 960, COL = 60, RAN = 16, U = 14.6, X0 = 12, Y0 = 58, SOMBRES = ['#0e2c1c', '#143a26', '#1a4a30', '#225c3d'];
const deux = (v) => (Number.isInteger(v) ? fr(v) : fr(v, 2)), signe = (v) => (v > 0 ? '+' : '') + deux(v), rond = (v) => +v.toFixed(2), exact = (v) => Math.abs(v - rond(v)) < 1e-9;
const bord = (v) => (v > .7 ? { c: 'rgba(16,38,26,.20)', e: 1.5 } : null);
const PHOTO = { x: 12, y: 30, l: 440 }, eau = (v) => (v > 0 ? C.eau : C.tomate);

/** Une vraie carte 7 × 7, en tons d'eau : sombre = 0, clair = 1. */
function carte7(g, m, x, y, l, o = 1) { g.carte(x, y, l, l, { fond: '#081b11', r: l * .09, o }); g.avec({ o }, () => g.dans(x, y, l, l, l * .09, () => g.mosaique(m, x, y, l / 7, lueur))); }
/** Les 960 cartes de la dernière couche, un petit carreau par carte. nait : elles sortent de la photo ; tri : 486 vertes, puis 474 rouges. */
function champ(g, nait, tri, o = 1) {
  if (o <= .003 || nait <= 0) return; const k = g.c; k.save(); k.globalAlpha *= o;
  for (let i = 0; i < N; i++) {
    const c = i % COL, r = Math.floor(i / COL), a = c / COL * .45, q = doux(entre(nait, a, a + .55)); if (q <= 0) continue; const h = Math.abs(Math.sin(i * 12.9898 + r * 4.1)) * 4 | 0, t = lisse(c / COL * .7, c / COL * .7 + .3, tri), s = mele(6, U - 2, q) * (1 + .22 * Math.sin(t * Math.PI));
    const x = mele(PHOTO.x + (c + .5) / COL * PHOTO.l, X0 + (c + .5) * U, q), y = mele(PHOTO.y + (r + .5) / RAN * PHOTO.l, Y0 + (r + .5) * U, q); k.globalAlpha = o * Math.min(1, q * 2.5); k.fillStyle = t ? teinte(SOMBRES[h], c * RAN + r < G.positifs ? '#2f8f57' : '#d63a1e', t) : SOMBRES[h]; k.beginPath(); k.roundRect(x - s / 2, y - s / 2, s, s, 3); k.fill();
  } k.restore();
}
const cadre = (g, x, y, l, o = 1, e = 3.5) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= o; k.lineWidth = e; k.strokeStyle = C.fleur; k.beginPath(); k.roundRect(x, y, l, l, l * .16); k.stroke(); k.restore(); };
const repere = (g, i, o) => { if (o <= .003) return; const [x, y] = PLACES[0](i), k = g.c; k.save(); k.globalAlpha *= o; k.fillStyle = C.fleur; k.beginPath(); k.roundRect(x - 1, y - 1, U + 2, U + 2, 4); k.fill(); k.restore(); };
/** Les quatre produits se rejoignent, puis vont vers leur case. */
const accolade = (g, p, o = 1) => { const y = GR.y + (PI + .5) * GR.c, q = doux(entre(p, 0, .5)), t = { c: C.limbe, e: 5, o: o * Math.min(1, q * 3) }; g.trait(446, y - (y - 72) * q, 446, y + (364 - y) * q, t); g.trait(432, 72, 446, 72, { ...t, o: o * entre(q, .8, 1) }); g.trait(432, 364, 446, 364, { ...t, o: o * entre(q, .8, 1) }); g.fleche(446, y, 528, y, { p: doux(entre(p, .4, 1)), e: 5, o }); };
// la place des quatre cartes à chaque étape : [x, y, côté]
const PLACES = [(i) => [X0 + (Q[i].k % COL) * U, Y0 + Math.floor(Q[i].k / COL) * U, U], (i) => [12 + i * 231, 306, 182], (i) => [12 + i * 219, 340, 133], (i) => [12, 54 + i * 84, 77]];
const vers = (i, a, b, q) => { const A = PLACES[a](i), B = PLACES[b](i); return A.map((v, n) => mele(v, B[n], q)); };
const GR = { x: 540, y: 52, c: 48 }, GF = { x: 12, y: 66, c: 57 }, PH = { x: 489, y: 66, l: 399 };
const CINQ = V.classes.map((c, i) => ({ ...c, x: 12 + i * 177.5, l: 166 }));

export const gradcam = {
  titre: 'Grad-CAM : où le réseau a-t-il regardé ?', vivant: true,
  images: CINQ.map((c) => 'photo_' + c.cle),
  etapes: [
    { t: 0, phrase: 'Le modèle a répondu. Mais où a-t-il regardé ?' },
    { t: 7, phrase: 'À la fin, le réseau a 960 petites cartes. Case claire : un motif est trouvé ici. En voici quatre.' },
    { t: 7, phrase: `Chaque carte a un poids : si elle change, la réponse change-t-elle ? ${G.positifs} poussent pour, ${G.negatifs} contre.` },
    { t: 11, phrase: 'Pour une case : poids × valeur, puis on additionne. Le plus grand total est ramené à 1.' },
    { t: 10, phrase: 'On fait ce calcul pour les 49 cases. Un total négatif devient 0. Puis la carte devient lumière.' },
    { t: 8, phrase: 'Grad-CAM montre ce qui a compté. En laboratoire, c’est le plus souvent la feuille. Sur le web, moins.' },
  ],
  dessiner(g, k, p) {
    const s = (a, b) => doux(entre(p, a, b));
    if (k <= 1) {
      const d = k ? s(0, .12) : 0; const front = k ? entre(p, .04, .55) / .45 : 0; if (front < 1) { const c = g.c; c.save(); c.beginPath(); c.rect(front > 0 ? PHOTO.x + PHOTO.l * front : 0, 0, 900, 500); c.clip(); g.photo('photo_alternariose', PHOTO.x, PHOTO.y, PHOTO.l, PHOTO.l); c.restore(); }
      g.avec({ o: 1 - d }, () => {
        g.carte(488, 30, 400, 290); g.texte('Réponse du modèle', 516, 80, { t: 25, gras: true, c: C.sauge }); g.texte(SUR.classe, 516, 142, { t: 50, gras: true });
        g.jauge(516, 176, 344, 26, SUR.confiance); g.texte(pc(SUR.confiance, 1), 516, 282, { t: 62, gras: true, c: C.limbe }); g.carte(488, 344, 400, 126, { fond: C.fleur, ombre: false }); g.texte('Où a-t-il regardé ?', 688, 420, { t: 36, gras: true, a: 'centre' });
      }); if (!k) return;
      champ(g, entre(p, .04, .55), 0); g.texte('À la fin du réseau : 960 cartes de 7 × 7 cases', 12, 40, { t: 26, gras: true, c: C.sauge, o: entre(p, .3, .45) });
      Q.forEach((c, i) => { const a = .50 + i * .07, q = s(a, a + .24), [x, y, l] = vers(i, 0, 1, q); if (p > a) { repere(g, i, entre(p, a, a + .04)); g.avec({ o: entre(p, a, a + .04), y: -Math.sin(q * Math.PI) * 14 }, () => carte7(g, c.carte, x, y, l)); } }); return;
    }
    if (k === 2) {
      g.texte('À la fin du réseau : 960 cartes de 7 × 7 cases', 12, 40, { t: 26, gras: true, c: C.sauge, o: 1 - entre(p, 0, .1) }); champ(g, 1, entre(p, .10, .55));
      Q.forEach((c, i) => { repere(g, i, 1 - entre(p, .02, .12)); });
      g.texte(`${fr(G.positifs)} poussent pour`, 12, 40, { t: 28, gras: true, c: C.limbe, o: entre(p, .1, .2) }); g.texte(`${fr(G.negatifs)} poussent contre`, 888, 40, { t: 28, gras: true, c: C.brique, a: 'droite', o: entre(p, .1, .2) });
      Q.forEach((c, i) => { const q = s(.04 + i * .02, .30 + i * .02), [x, y, l] = vers(i, 1, 2, q), a = .48 + i * .09, d = vif(entre(p, a, a + .16)); carte7(g, c.carte, x, y, l); const X = 192 + i * 219; g.goutte(X, 400 - (1 - Math.min(1, d)) * 120, 33, { v: signe(c.poids), t: 21, o: entre(p, a, a + .06), fond: eau(c.poids) }); g.texte(c.poids > 0 ? 'pour' : 'contre', X, 468, { t: 24, gras: true, a: 'centre', c: c.poids > 0 ? C.limbe : C.brique, o: entre(p, a + .08, a + .16) }); }); return;
    }
    const somme = (o) => {                                                                      // les quatre lignes : carte, poids, valeur, produit
      ['Carte', 'Poids', 'Valeur', 'Produit'].forEach((m, i) => g.texte(m, [50.5, 150, 245, 352][i], 36, { t: 24, gras: true, c: C.sauge, a: 'centre', o: o * (k === 3 ? entre(p, .16, .24) : 1) }));
      Q.forEach((c, i) => {
        const v = c.carte[PI][PJ], z = c.poids * v, a = .20 + i * .10, y = 54 + i * 84, m = y + 38.5, e = k === 3 ? s(.02, .20) : 1, [x, Y, l] = vers(i, 2, 3, e), gx = mele(192 + i * 219, 150, e), gy = mele(400, m + 4, e), on = (d, f) => (k === 3 ? entre(p, a + d, a + f) : 1), vol = doux(on(0, .08)), u = l / 7;
        g.avec({ o }, () => {
          carte7(g, c.carte, x, Y, l); g.goutte(gx, gy, mele(33, 25, e), { v: signe(c.poids), t: mele(21, 17.5, e), fond: eau(c.poids) }); if (k === 3) g.texte(c.poids > 0 ? 'pour' : 'contre', gx, 468, { t: 24, gras: true, a: 'centre', c: c.poids > 0 ? C.limbe : C.brique, o: 1 - entre(p, 0, .05) });
          cadre(g, x + PJ * u - 1, Y + PI * u - 1, u + 2, k === 3 ? entre(p, .16, .2) : 1, 3); g.texte('×', 197, m + 10, { t: 28, a: 'centre', o: on(.02, .06) });
          const pc_ = mele(u, 58, vol); if (vol > 0) g.pixel(mele(x + PJ * u, 216, vol), mele(Y + PI * u, m - 29, vol), pc_, { fond: lueur(v), v: vol > .5 ? deux(v) : null, t: pc_ * .36, contour: { c: C.fleur, e: 3 } });
          g.calcul([{ s: exact(z) ? '=' : '≈', o: on(.07, .10) }, { s: '  ' + deux(rond(z)), gras: true, c: C.limbe, t: 30, o: on(.07, .10) }], 304, m + 10, { t: 28, a: 'gauche' });
        });
      });
    };
    if (k === 3) {
      champ(g, 1, 1, 1 - entre(p, 0, .12)); g.texte(`${G.positifs} poussent pour`, 12, 40, { t: 28, gras: true, c: C.limbe, o: 1 - entre(p, 0, .08) }); g.texte(`${G.negatifs} poussent contre`, 888, 40, { t: 28, gras: true, c: C.brique, a: 'droite', o: 1 - entre(p, 0, .08) });
      const og = entre(p, .14, .24); g.texte('Carte de la réponse', GR.x + 2, 36, { t: 24, gras: true, c: C.sauge, o: og }); g.avec({ o: og }, () => { for (let i = 0; i < 49; i++) g.pixel(GR.x + i % 7 * GR.c, GR.y + Math.floor(i / 7) * GR.c, GR.c, { fond: 'rgba(16,38,26,.07)' }); }); cadre(g, GR.x + PJ * GR.c + 2, GR.y + PI * GR.c + 2, GR.c - 4, og);
      somme(1); const o = entre(p, .60, .67); g.carte(12, 404, 876, 86, { o }); const pr = Q.map((c) => deux(rond(c.poids * c.carte[PI][PJ])));
      g.calcul([pr.join(' + '), { s: '  + …  les 956 autres cartes', c: C.sauge, o: entre(p, .67, .73) }], 36, 439, { t: 26, a: 'gauche', o }); g.calcul(['C’est le plus grand total des 49 cases : on le ramène à ', { s: '1', gras: true, c: C.limbe }, '.'], 36, 474, { t: 26, a: 'gauche', o: entre(p, .74, .80) });
      const X = GR.x + (PJ + .5) * GR.c, Y = GR.y + (PI + .5) * GR.c; accolade(g, entre(p, .56, .70)); const f = entre(p, .78, .90), e = doux(f); if (f > 0 && f < 1) g.goutte(mele(640, X, e), mele(450, Y, e) - Math.sin(e * Math.PI) * 30, 22, { v: '1', t: 24, o: Math.min(1, f * 6) }); if (f >= 1) g.pixel(X - GR.c / 2, Y - GR.c / 2, GR.c, { fond: lueur(1), v: '1', contour: { c: C.fleur, e: 3.5 } }); return;
    }
    if (k === 4) {
      const o = 1 - entre(p, 0, .10); if (o > 0) { somme(o); g.carte(12, 404, 876, 86, { o }); g.calcul([Q.map((c) => deux(rond(c.poids * c.carte[PI][PJ]))).join(' + '), { s: '  + …  les 956 autres cartes', c: C.sauge }], 36, 439, { t: 26, a: 'gauche', o }); g.calcul(['C’est le plus grand total des 49 cases : on le ramène à ', { s: '1', gras: true, c: C.limbe }, '.'], 36, 474, { t: 26, a: 'gauche', o }); accolade(g, 1, o); }
      const e = s(.05, .26), x = mele(GR.x, GF.x, e), y = mele(GR.y, GF.y, e), c = mele(GR.c, GF.c, e), ph = s(.12, .30); g.texte('Carte de la réponse', mele(GR.x + 2, GF.x + 4, e), mele(36, 46, e), { t: mele(24, 26, e), gras: true, c: C.sauge });
      const va = s(.54, .70), fond = entre(p, .70, .84); if (ph > 0) g.avec({ o: Math.min(1, ph * 1.5), y: (1 - ph) * 22 }, () => { g.lumiere('photo_alternariose', FINI, PH.x, PH.y, PH.l, PH.l, { voile: lisse(0, 1, entre(p, .68, .78)), niveau: 1, eclat: doux(entre(p, .74, .90)) }); g.texte('La carte, posée sur la photo', PH.x + 4, 46, { t: 26, gras: true, c: C.sauge }); });
      FINI.forEach((l, i) => l.forEach((v, j) => { const n = i * 7 + j, pic = i === PI && j === PJ, q = pic ? 1 : vif(entre(p, .20 + n * .0052, .20 + n * .0052 + .10)); g.pixel(x + j * c, y + i * c, c, { fond: 'rgba(16,38,26,.07)', o: 1 - Math.min(1, q) }); if (q > .1) g.pixel(x + j * c, y + i * c, c, { fond: lueur(v), v: deux(rond(v)), t: Math.min(1, q) * Math.min(c * .44, c * 1.4 / Math.max(2.6, deux(rond(v)).length)), e: Math.min(1.06, q), o: Math.min(1, q * 1.5), contour: pic ? { c: C.fleur, e: 3.5 } : bord(v) }); }));
      if (va > 0 && fond < 1) g.avec({ o: .9 * (1 - fond) * Math.min(1, va * 8), y: -Math.sin(va * Math.PI) * 16 }, () => g.dans(mele(GF.x, PH.x, va), PH.y, PH.l, PH.l, 24, () => g.mosaique(FINI, mele(GF.x, PH.x, va), PH.y, PH.l / 7, lueur))); g.fleche(418, 265.5, 480, 265.5, { p: s(.50, .62), e: 5 }); return;
    }
    const e = s(0, .20), o = 1 - entre(p, 0, .10); g.avec({ o }, () => { g.texte('Carte de la réponse', GF.x + 4, 46, { t: 26, gras: true, c: C.sauge }); g.texte('La carte, posée sur la photo', PH.x + 4, 46, { t: 26, gras: true, c: C.sauge }); g.grille(FINI, GF.x, GF.y, GF.c, { couleur: lueur, texte: (v) => deux(rond(v)), t: 19.5 }); FINI.forEach((l, i) => l.forEach((v, j) => { if (bord(v) || v === 1) g.pixel(GF.x + j * GF.c, GF.y + i * GF.c, GF.c, { fond: lueur(v), v: deux(rond(v)), t: 19.5, contour: v === 1 ? { c: C.fleur, e: 3.5 } : bord(v) }); })); g.fleche(418, 265.5, 480, 265.5, { e: 5 }); });
    CINQ.forEach((c, i) => { const a = .12 + i * .07, q = i ? s(a, a + .20) : e; if (i && q <= 0) return; const x = i ? c.x : mele(PH.x, c.x, q), y = i ? 54 : mele(PH.y, 54, q), l = i ? c.l : mele(PH.l, c.l, q); g.avec({ o: i ? Math.min(1, q * 1.5) : 1, y: i ? (1 - q) * 26 : 0 }, () => { g.lumiere('photo_' + c.cle, G[c.cle].grille, x, y, l, l, { voile: i ? lisse(0, 1, entre(p, a + .10, a + .20)) : 1, eclat: i ? doux(entre(p, a + .14, a + .30)) : 1, r: 20 }); g.texte(c.nom, c.x + c.l / 2, 38, { t: 24, gras: true, a: 'centre', o: i ? 1 : entre(p, .1, .2) }); }); });
    const b = s(.50, .64); g.avec({ o: Math.min(1, b * 1.4), y: (1 - b) * 24 }, () => { g.carte(12, 246, 876, 242); g.texte('Le point le plus fort est sur la feuille', 40, 294, { t: 27, gras: true });
      [['Photos de laboratoire', .92, null], ['Photos du web', .72, C.fleur]].forEach(([n, v, c], i) => { const y = 356 + i * 76, q = doux(entre(p, .60 + i * .08, .80 + i * .08)); g.texte(n, 40, y + 9, { t: 26 }); g.jauge(318, y - 16, 420, 32, v * q, { c }); g.texte(pc(v), 860, y + 14, { t: 42, gras: true, a: 'droite', c: c ? C.encre : C.limbe }); }); });
  },
};
