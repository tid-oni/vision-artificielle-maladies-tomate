// ReLU puis max pooling : les vrais nombres d'une carte de notre petit réseau, case par case ; puis la carte entière.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, lisse, parcours, mele, signee, fr } from '../dessin.js';

const R = V.relu, E = R.entree, A = R.relu, M = R.pool, COTE = 224, dit = (v) => (v === 0 ? '0' : fr(v, 1));
const coul = (v) => (v === 0 ? '#e0eae3' : signee(Math.sign(v) * (.16 + .84 * Math.abs(v))));
const G = { x: 14, y: 62, c: 68 }, P = { x: 446, y: 62, c: 68 }, Q = { x: 446, y: 62, l: 446, h: 408 };     // la grille, le résultat 3 × 3, la page de droite
const NEG = [3, 1], POS = [0, 3], pages = [10, 308, 606], T = 284, H0 = 68;                                   // les deux exemples de la règle ; les trois cartes de la fin
const mot = (g, s, x, y, o = 1) => g.texte(s, x, y, { t: 25, gras: true, c: C.sauge, o });
const cadre = (g, x, y, c, { o = 1, e = 4, n = C.fleur, m = 3 } = {}) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= Math.min(1, o); k.lineWidth = e; k.strokeStyle = n; k.beginPath(); k.roundRect(x + m, y + m, c - 2 * m, c - 2 * m, (c - 2 * m) * .2); k.stroke(); k.restore(); };
const legende = (g, x, y, o = 1) => { g.perle(x + 10, y - 8, 9, { o }); g.texte('vert : positif', x + 28, y, { t: 23, c: C.sauge, o }); g.perle(x + 206, y - 8, 9, { o, fond: C.tomate }); g.texte('rouge : négatif', x + 224, y, { t: 23, c: C.sauge, o }); };
/** Le cadre d'ambre autour du petit morceau de 6 × 6 cases, sur une carte de côté l. */
const repere = (g, x, y, l, o = 1) => { const f = l / COTE, k = g.c; k.save(); k.shadowColor = 'rgba(6,23,14,.5)'; k.shadowBlur = 6 * g.e; cadre(g, x + R.origine[1] * f - 5, y + R.origine[0] * f - 5, 6 * f + 10, { o, e: 3.5, m: 0 }); k.restore(); };

/** Une case qui se vide : l'eau rouge descend, il reste 0. q de 0 à 1. */
function vider(g, v, x, y, c, q) {
  if (v >= 0 || q <= 0) return g.pixel(x, y, c, { fond: coul(v), v: dit(v) }); g.pixel(x, y, c, { fond: coul(0) }); const k = g.c, n = mele(y, y + c, q);
  if (q < 1) { k.save(); k.beginPath(); k.moveTo(x, y + c); for (let i = 0; i <= 12; i++) k.lineTo(x + c * i / 12, n + Math.sin(i * .9 + q * 9) * 2.6 * Math.sin(q * Math.PI)); k.lineTo(x + c, y + c); k.closePath(); k.clip(); g.pixel(x, y, c, { fond: coul(v), v: dit(v) }); k.restore(); }
  g.texte('0', x + c / 2, y + c / 2 + 10, { t: 29.9, gras: true, a: 'centre', o: lisse(.62, 1, q) });
}
/** La règle dessinée : plat à gauche de 0, puis la pente. v : le nombre en cours. */
function pente(g, x, y, l, h, v, { o = 1, p = 1, b = 1 } = {}) {
  const X = (n) => x + l / 2 + n * l * .42, Y = (n) => y + h - 26 - n * (h - 44); g.avec({ o }, () => {
    g.trait(x, Y(0), x + l, Y(0)); g.trait(X(0), y + 4, X(0), Y(0) + 8); g.courbe([[X(-1), Y(0)], [X(0), Y(0)], [X(1), Y(1)]], { p, e: 5 });
    g.texte('négatif', X(-.62), Y(0) + 26, { t: 23, c: C.brique, a: 'centre', o: entre(p, .3, .6) }); g.texte('positif', X(.62), Y(0) + 26, { t: 23, c: C.limbe, a: 'centre', o: entre(p, .7, 1) }); g.texte('0', X(0), Y(0) + 27, { t: 23, c: C.sauge, a: 'centre' });
    const s = Math.max(0, v); g.trait(X(v), Y(0), X(v), Y(s), { c: C.fleur, e: 3, o: s > .03 ? b : 0 }); g.perle(X(v), Y(s), 11 * b, { fond: v < 0 ? C.tomate : C.eau }); });
}

function etapeRelu(g, p) {
  const e = doux(entre(p, 0, .14)), x = mele(470, G.x, e), y = mele(52, G.y, e), c = mele(66, G.c, e), neg = entre(p, .34, .42), s = entre(p, .52, .90), i = Math.min(36, s * 36), dedans = s > 0 && s < 1, en = dedans ? Math.floor(i) : -1;
  if (e < .98) { const o = 1 - lisse(0, .55, e); g.photo('maison_avant', mele(10, -60, e), 52, 400, 400, { o }); repere(g, mele(10, -60, e), 52, 400, o); legende(g, 14, 486, o); const f = 400 / COTE, w = 1 - lisse(0, .2, e), a = 10 + (R.origine[1] + 6) * f + 5, b = 52 + R.origine[0] * f; g.trait(a, b - 5, 470, 52, { c: C.fleur, e: 2.5, o: w * .8 }); g.trait(a, b + 6 * f + 5, 470, 448, { c: C.fleur, e: 2.5, o: w * .8 }); mot(g, 'La carte d’un filtre', 14, 34, w); mot(g, 'Un morceau de 6 × 6 cases', 474, 34, w); }
  E.forEach((l, a) => l.forEach((v, b) => { const n = a * 6 + b, q = a === NEG[0] && b === NEG[1] ? neg : entre(i, n, n + 2.4); vider(g, v, x + b * c, y + a * c, c, q >= 1 || s >= 1 ? 1 : q); }));
  const fin = lisse(.88, .94, p); mot(g, 'La carte, avant ReLU', G.x + 4, 44, lisse(.5, 1, e) * (1 - fin)); mot(g, 'La carte, après ReLU', G.x + 4, 44, fin);
  if (en >= 0) { const o = Math.min(1, entre(s, 0, .03), 1 - entre(s, .97, 1)); cadre(g, x + (en % 6) * c, y + Math.floor(en / 6) * c, c, { o }); }
  const o = lisse(.08, .17, p), n1 = Math.min(1, entre(p, .22, .26)), n2 = Math.min(1, entre(p, .42, .45)), quitte = 1 - entre(p, .50, .52); cadre(g, x + NEG[1] * c, y + NEG[0] * c, c, { o: Math.min(n1, 1 - entre(p, .43, .45)) }); cadre(g, x + POS[1] * c, y + POS[0] * c, c, { o: Math.min(n2, quitte) });
  g.avec({ o, x: (1 - lisse(.08, .17, p)) * 40 }, () => pageRelu(g, p, bille(p, i)));
}
/** Où est la bille sur la pente : elle glisse d'un nombre à l'autre, sans saut. */
function bille(p, i) {
  const n = E[NEG[0]][NEG[1]], b = E[POS[0]][POS[1]]; if (p <= .52) return mele(n, b, doux(entre(p, .42, .47))); const S = [b, ...E.flat(), b], k = Math.min(36, Math.floor(i)), q = i - k; if (p >= .90) return mele(S[36], b, doux(entre(p, .90, .95)));
  return mele(S[k], S[k + 1], lisse(0, .6, q));
}
function pageRelu(g, p, v) {
  const x = Q.x + 26, a = E[NEG[0]][NEG[1]], b = E[POS[0]][POS[1]]; g.carte(Q.x, Q.y, Q.l, Q.h); g.texte('ReLU', x, Q.y + 44, { t: 30, gras: true, c: C.limbe }); g.texte('Si le nombre est négatif, il devient 0.', x, Q.y + 82, { t: 23.5 });
  pente(g, x, Q.y + 100, Q.l - 52, 186, v, { p: doux(entre(p, .12, .26)), b: lisse(.20, .26, p) }); g.trait(x, Q.y + 302, Q.x + Q.l - 26, Q.y + 302, { o: lisse(.2, .26, p) });
  g.calcul([`max(0 ; ${dit(a)})`, { s: '  =  ', o: entre(p, .30, .34) }, { s: dit(Math.max(0, a)), gras: true, c: C.limbe, o: entre(p, .30, .34) }], x, Q.y + 342, { t: 27, a: 'gauche', o: entre(p, .22, .27) });
  g.calcul([`max(0 ; ${dit(b)})`, { s: '  =  ', o: entre(p, .47, .50) }, { s: dit(Math.max(0, b)), gras: true, c: C.limbe, o: entre(p, .47, .50) }], x, Q.y + 384, { t: 27, a: 'gauche', o: entre(p, .42, .46) });
  g.texte('devient 0', Q.x + Q.l - 26, Q.y + 342, { t: 23, c: C.sauge, a: 'droite', o: entre(p, .36, .42) }); g.texte('ne change pas', Q.x + Q.l - 26, Q.y + 384, { t: 23, c: C.sauge, a: 'droite', o: entre(p, .48, .52) });
}

/** Le max pooling. premier : la première fenêtre, lentement ; sinon les huit autres. */
function pooling(g, p, premier) {
  const s = premier ? null : parcours(entre(p, .03, .92), 8, .34), n = premier ? 0 : s.i + 1, gl = premier ? 1 : s.g, ou = (i) => [Math.floor(i / 3), i % 3], [a, b] = ou(n), [a0, b0] = ou(Math.max(0, n - 1)), wx = G.x + mele(b0, b, gl) * 2 * G.c, wy = G.y + mele(a0, a, gl) * 2 * G.c, reste = premier ? 0 : s.reste;
  const fenetre = [0, 1, 2, 3].map((i) => [a * 2 + (i >> 1), b * 2 + (i & 1)]), vals = fenetre.map(([i, j]) => A[i][j]), m = M[a][b], gagne = fenetre[vals.indexOf(m)], entree = premier ? lisse(.02, .12, p) : 1, W = 2 * G.c;
  if (premier && entree < 1) g.avec({ o: 1 - entree, x: entree * 40 }, () => pageRelu(g, 1, E[POS[0]][POS[1]])); mot(g, 'La carte, après ReLU', G.x + 4, 44);
  const grille = () => g.grille(A, G.x, G.y, G.c, { couleur: coul, texte: dit, t: 29.9 }); grille();
  g.avec({ o: entree }, () => { mot(g, 'Après max pooling', P.x + 4, 44); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.pixel(P.x + j * P.c, P.y + i * P.c, P.c, { fond: 'rgba(16,38,26,.07)' }); });
  const pose = premier ? doux(entre(p, .10, .24)) : 1; g.avec({ o: pose, y: (1 - pose) * -30 }, () => g.loupe(wx - 1, wy - 1, W + 2, W + 2, grille, { zoom: 1.02 }));
  // les cases remplies
  const pleins = premier ? (p > .84 ? 1 : 0) : n + (reste > .62 ? 1 : 0); for (let i = 0; i < pleins; i++) { const [c, d] = ou(i), q = i < n ? 1 : premier ? vif(entre(p, .84, .92)) : vif(entre(reste, .62, 1)); g.pixel(P.x + d * P.c, P.y + c * P.c, P.c, { fond: coul(M[c][d]), v: dit(M[c][d]), t: 29.9, e: .7 + .3 * q, o: Math.min(1, q * 1.6) }); }
  // le plus grand brille
  const brille = premier ? lisse(.56, .64, p) : lisse(0, .18, reste); if (brille > 0) { const k = g.c; k.save(); k.shadowColor = C.fleur; k.shadowBlur = 16 * g.e * brille; cadre(g, G.x + gagne[1] * G.c, G.y + gagne[0] * G.c, G.c, { o: brille, e: 5, m: 5 }); k.restore(); }
  // le calcul
  const ecrire = (w, t, brille, o, naissance) => { const k = w.indexOf(t), mots = [{ s: 'max(' }]; w.forEach((v, i) => mots.push({ s: dit(v), gras: brille > .5 && i === k, o: naissance ? naissance(i) : 1 }, { s: i < 3 ? ' ; ' : ')', o: naissance ? naissance(i) : 1 })); mots.push({ s: '  =  ', o: brille }, { s: dit(t), gras: true, c: C.limbe, o: brille }); g.calcul(mots, Q.x + 26, 412, { t: 31, a: 'gauche', o }); };
  const oc = premier ? lisse(.14, .24, p) : 1, cy = 296; g.carte(Q.x, cy, Q.l, 174, { o: oc }); g.texte('On garde le plus grand nombre.', Q.x + 26, cy + 48, { t: 24.5, o: oc });
  if (premier) ecrire(vals, m, brille, oc, (i) => lisse(.26 + i * .06, .31 + i * .06, p)); else { const parti = 1 - lisse(.02, .14, s.q); if (parti > 0) { const v = [0, 1, 2, 3].map((i) => A[a0 * 2 + (i >> 1)][b0 * 2 + (i & 1)]), k = v.indexOf(M[a0][b0]); ecrire(v, M[a0][b0], 1, parti); if (gl < .02) cadre(g, G.x + (b0 * 2 + (k & 1)) * G.c, G.y + (a0 * 2 + (k >> 1)) * G.c, G.c, { e: 5, m: 5, o: 1 - gl * 50 }); } ecrire(vals, m, brille, lisse(.16, .32, s.q)); }
  if (premier) fenetre.forEach(([i, j], r) => { const o = lisse(.26 + r * .06, .29 + r * .06, p) * (1 - lisse(.33 + r * .06, .37 + r * .06, p)); cadre(g, G.x + j * G.c, G.y + i * G.c, G.c, { o, m: 5 }); });
  // ce que cela change
  const bas = premier ? 0 : lisse(.92, .97, p), xt = 672, dire = (t, d, o) => { g.texte(t, xt, 116, { t: 30, gras: true, o }); g.texte('deviennent', xt, 156, { t: 24, c: C.sauge, o }); g.texte(d, xt, 204, { t: 36, gras: true, c: C.limbe, o }); }; if (bas < 1) dire('4 nombres', '1 nombre', (premier ? lisse(.60, .70, p) : 1) * (1 - lisse(0, .5, bas))); dire('36 nombres', '9 nombres', lisse(.5, 1, bas));
  // la goutte porte le plus grand jusqu'à sa case
  const vol = premier ? entre(p, .68, .86) : entre(reste, .14, .68); if (vol > 0 && vol < 1) { const q = doux(vol), x0 = G.x + (gagne[1] + .5) * G.c, y0 = G.y + (gagne[0] + .5) * G.c, x1 = P.x + (b + .5) * P.c, y1 = P.y + (a + .5) * P.c; g.goutte(mele(x0, x1, q), mele(y0, y1, q) - Math.sin(q * Math.PI) * 34, 25, { v: dit(m), t: 21, o: Math.min(1, vol * 7) }); }
}

function carteEntiere(g, p) {
  const f = T / COTE, e = doux(entre(p, .10, .50)), o = lisse(.25, .8, e), s = 1 - lisse(0, .10, p), noms = ['Avant', 'Après ReLU', 'Après max pooling'], quoi = ['rouge : négatif', 'sombre : 0', 'sombre : 0'], n = COTE * COTE;
  const l = mele(T * .8, T, e), dec = (T - l) / 2; ['avant', 'relu', 'pool'].forEach((c, i) => g.photo('maison_' + c, pages[i] + dec, H0 + dec, l, l, { o }));
  // les deux grilles rentrent à leur place dans la carte
  const fond = 1 - lisse(.82, 1, e), [r, k] = R.origine; if (fond > 0) { g.grille(A, mele(G.x, pages[1] + k * f, e), mele(G.y, H0 + r * f, e), mele(G.c, f, e), { couleur: coul, texte: e < .7 ? dit : null, o: fond }); g.grille(M, mele(P.x, pages[2] + k * f, e), mele(P.y, H0 + r * f, e), mele(P.c, 2 * f, e), { couleur: coul, texte: e < .7 ? dit : null, o: fond }); }
  if (s > 0) g.avec({ o: s }, () => pooling(g, 1, false));
  pages.forEach((x, i) => { const q = lisse(.44 + i * .05, .54 + i * .05, p); repere(g, x, H0, T, q); g.texte(noms[i], x + T / 2, 50, { t: 26, gras: true, a: 'centre', o: q }); g.texte(quoi[i], x + T / 2, H0 + T + 34, { t: 23, c: C.sauge, a: 'centre', o: q });
    const w = lisse(.58 + i * .05, .68 + i * .05, p); g.texte(i < 2 ? '224 × 224' : '112 × 112', x + T / 2, H0 + T + 78, { t: 32, gras: true, a: 'centre', o: w, c: i < 2 ? C.encre : C.limbe }); g.texte(`${fr(i < 2 ? n : n / 4)} nombres`, x + T / 2, H0 + T + 110, { t: 24, a: 'centre', o: w, c: i < 2 ? C.encre : C.limbe }); });
  g.fleche(pages[1] + T * .82, H0 + 351, pages[2] + T * .16, H0 + 351, { p: doux(entre(p, .74, .88)), e: 4 }); g.texte('÷ 4', (pages[1] + pages[2] + T) / 2, H0 + 338, { t: 25, gras: true, a: 'centre', c: C.limbe, o: lisse(.80, .88, p) });
}

export const relu = {
  titre: 'ReLU puis max pooling, case par case', vivant: false,
  images: ['deg_reference', 'maison_avant', 'maison_relu', 'maison_pool'],
  etapes: [
    { t: 0, phrase: 'Les résultats d’un filtre forment une carte : des nombres positifs et négatifs.' },
    { t: 5, phrase: 'De près, la carte est une grille de nombres. Voici 36 vrais nombres de notre petit réseau.' },
    { t: 11, phrase: 'ReLU est une règle simple : un nombre négatif devient 0, un nombre positif ne change pas.' },
    { t: 8, phrase: 'Max pooling : on regarde 4 nombres voisins et on garde seulement le plus grand.' },
    { t: 11, phrase: 'La fenêtre passe sur toute la grille. À la fin, il reste 9 nombres sur 36.' },
    { t: 7, phrase: 'Sur toute la carte : quatre fois moins de nombres, mais l’essentiel reste.' },
  ],
  dessiner(g, k, p) {
    if (k <= 1) {
      const e = k ? doux(entre(p, .02, .36)) : 0, q = k ? doux(entre(p, .38, .90)) : 0, x = mele(484, 10, e), y = mele(58, 52, e), l = 400, f = l / COTE, px = x + R.origine[1] * f, py = y + R.origine[0] * f, o = 1 - lisse(0, .5, e);
      g.photo('deg_reference', 16 - e * 60, 58, l, l, { o }); mot(g, 'Notre feuille', 20, 40, o); g.fleche(425, 258, 475, 258, { o, p: 1, e: 5 }); mot(g, 'La carte d’un filtre', x + 4, y - 18); g.photo('maison_avant', x, y, l, l); repere(g, x, y, l); legende(g, x + 4, 486);
      if (q > 0) { const c = mele(f, 66, q), X = mele(px, 470, q), Y = mele(py, 52, q); g.trait(px + 6 * f + 5, py - 5, X, Y, { c: C.fleur, e: 2.5, o: q * .8 }); g.trait(px + 6 * f + 5, py + 6 * f + 5, X, Y + 6 * c, { c: C.fleur, e: 2.5, o: q * .8 }); g.grille(E, X, Y, c, { couleur: coul, texte: q > .55 ? dit : null, t: c * .44 }); mot(g, 'Un morceau de 6 × 6 cases', 474, 34, lisse(.8, 1, q)); }
      return;
    }
    if (k === 2) return etapeRelu(g, p);
    if (k === 3) return pooling(g, p, true);
    if (k === 4) return pooling(g, p, false);
    carteEntiere(g, p);
  },
};
