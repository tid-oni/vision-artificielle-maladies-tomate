// La normalisation : valeur ÷ 127,5 − 1. Trois grilles de nombres de 0 à 255 deviennent trois grilles de −1 à 1, exactement comme dans notre réseau.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, mele, lisse, fr, teinte, signee, chemin } from '../dessin.js';

const N = V.norme, X = N.rvb, [LI, CO] = N.origine, COTE = 224, n4 = [0, 1, 2, 3], neuf = (v) => v / 127.5 - 1;                    // calculé sur le nombre entier, puis arrondi une seule fois
const NOMS = ['Rouge', 'Vert', 'Bleu'], TONS = [['#5a170d', '#ec6a54'], ['#0c3a20', '#58b878'], ['#122c57', '#6398de']], ton = (v, k) => teinte(...TONS[k], (v - 78) / 68), vraie = (q) => `rgb(${q.join(',')})`;
const G3 = n4.slice(0, 3).map((k) => ({ x: 22 + 296 * k, y: 62, c: 66 })), GA = { x: 14, y: 130, c: 60 }, GB = { x: 646, y: 130, c: 60 }, MINI = { x: 382, y: 348, c: 34 }, SUITE = 1;                    // SUITE : la grille verte, celle que l'on suit
const PH = { x: 14, y: 40, l: 430 }, GROS = { x: 580, y: 62, c: 190 }, TROIS = n4.slice(0, 3).map((k) => ({ x: 508 + 112 * k, y: 312, c: 110 }));
const vers = (a, b, t) => ({ x: mele(a.x, b.x, t), y: mele(a.y, b.y, t), c: mele(a.c, b.c, t) });
const mot = (g, s, x, y, o = 1, a = 'gauche', c = C.sauge) => g.texte(s, x, y, { t: 25, gras: true, c, o, a });
const cadre = (g, x, y, l, o = 1) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= o; k.lineWidth = 3.5; k.strokeStyle = C.fleur; k.shadowColor = 'rgba(6,23,14,.55)'; k.shadowBlur = 7 * g.e; k.beginPath(); k.roundRect(x - 5, y - 5, l + 10, l + 10, 5); k.stroke(); k.restore(); };
const contour = (g, x, y, l, o) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= o; k.lineWidth = 4.5; k.strokeStyle = C.fleur; k.beginPath(); k.roundRect(x + 2, y + 2, l - 4, l - 4, 12); k.stroke(); k.restore(); };
/** Une des trois grilles. dit(v, i, j) : ce qui est écrit dans la case. */
const couche = (g, k, G, { o = 1, dit = (v) => fr(v), t = null, plat = null } = {}) => { if (o > .003) X.forEach((l, i) => l.forEach((q, j) => { const e = plat ? plat(i, j) : 1; g.c.save(); if (e < 1) { const cx = G.x + (j + .5) * G.c; g.c.translate(cx, 0); g.c.scale(Math.max(.02, e), 1); g.c.translate(-cx, 0); } g.pixel(G.x + j * G.c, G.y + i * G.c, G.c, { fond: ton(q[k], k), v: e < .75 ? null : dit(q[k], i, j), t, o }); g.c.restore(); })); };
const couleurs = (g, G, o = 1, sauf = false) => X.forEach((l, i) => l.forEach((q, j) => { if (!(sauf && !i && !j)) g.pixel(G.x + j * G.c, G.y + i * G.c, G.c, { fond: vraie(q), o }); }));
const plus = (g, o) => [303, 599].forEach((x) => g.texte('+', x, 206, { t: 34, gras: true, c: C.sauge, a: 'centre', o }));
const ensemble = (g, gauche, droite, o) => { mot(g, gauche, MINI.x - 20, 424, o, 'droite', C.encre); mot(g, droite, MINI.x + 156, 424, o, 'gauche', C.encre); };

// la longue règle
const x0 = 60, lx = 780, H1 = 150, H2 = 400, RB = 8.5, px = (v) => x0 + lx * v / 255;
const PERLES = X.flatMap((l, i) => l.map((q, j) => ({ v: q[SUITE], i, j }))).sort((a, b) => a.v - b.v); PERLES.forEach((b, r) => { b.r = r; b.e = 0; while (PERLES.slice(0, r).some((a) => a.e === b.e && px(b.v) - px(a.v) < 2 * RB - 1)) b.e++; });
const haut = (b, y) => y - RB - 1 - b.e * (2 * RB - 1), MIN = PERLES[0].v, MAX = PERLES[PERLES.length - 1].v;
function regle(g, y, couleur, reperes, o) {
  if (o <= .003) return; const k = g.c, d = k.createLinearGradient(x0, 0, x0 + lx, 0); for (let i = 0; i <= 8; i++) d.addColorStop(i / 8, couleur(i / 8)); k.save(); k.globalAlpha *= o; k.fillStyle = d; k.beginPath(); k.roundRect(x0 - 8, y, lx + 16, 18, 9); k.fill(); k.lineWidth = 1.5; k.strokeStyle = 'rgba(16,38,26,.28)'; k.stroke(); k.restore();
  reperes.forEach(([v, s, q]) => { g.trait(px(v), y + 20, px(v), y + 29, { c: C.encre, e: 3, o: o * q }); g.texte(s, px(v), y + 60, { t: 32, gras: true, a: 'centre', o: o * q }); });
}
const bornes = (g, y, a, b, o, c = C.encre) => { g.texte(a, px(MIN) - 20, y - 8, { t: 24, gras: true, a: 'droite', o, c }); g.texte(b, px(MAX) + 20, y - 8, { t: 24, gras: true, o, c }); };
function deuxRegles(g, p, o = 1, perles = true) {
  const a = lisse(.10, .22, p) * o, gris_ = (t) => { const v = Math.round(255 * t); return `rgb(${v},${v},${v})`; }, d = [0, .02, .04].map((r) => doux(entre(p, .24 + r, .40 + r)));
  mot(g, 'Avant : de 0 à 255', x0 + 26, 50, a); regle(g, H1, gris_, [[0, '0', 1], [127.5, '127,5', 1], [255, '255', 1]], a);
  [0, 127.5, 255].forEach((v, i) => g.fleche(px(v), H1 + 74, px(v), H2 - 14, { p: d[i], c: C.eau, e: 3.5, o: o * .55 }));
  const b = lisse(.22, .32, p) * o; mot(g, 'Après : de −1 à 1', x0 + 26, 300, b); regle(g, H2, (t) => signee(t * 2 - 1), [[0, '−1', lisse(.8, 1, d[0])], [127.5, '0', lisse(.8, 1, d[1])], [255, '1', lisse(.8, 1, d[2])]], b);
  bornes(g, H1, fr(MIN), fr(MAX), a * lisse(.2, .26, p)); bornes(g, H2, fr(neuf(MIN), 2), fr(neuf(MAX), 2), lisse(.80, .88, p) * o, C.limbe);
  PERLES.forEach((b) => { const q = doux(entre(p, .44 + b.r * .015, .60 + b.r * .015)); if (p < .22) return; g.perle(px(b.v), haut(b, H1), RB, { o: .28 * o }); if (perles) g.perle(px(b.v), mele(haut(b, H1), haut(b, H2), q), RB, { o }); });
}
/** Le calcul d'un nombre, en deux temps. t de 0 à 1. */
function calcul(g, v, t, o = 1) {
  const x = 274, l = 352, y = 58, m = x + l / 2, a = v / 127.5; g.carte(x, y, l, 384, { o: o * lisse(0, .1, t) }); const q = (i) => lisse(.08 + i, .20 + i, t) * o;
  g.texte('valeur ÷ 127,5 − 1', m, y + 58, { t: 29, gras: true, c: C.sauge, a: 'centre', o: q(0) }); g.trait(x + 28, y + 84, x + l - 28, y + 84, { o: q(0) });
  g.calcul([{ s: fr(v), gras: true, o: q(.16) }, { s: ' ÷ 127,5', o: q(.22) }, { s: '  ≈  ', o: q(.30) }, { s: fr(a, 2), gras: true, o: q(.30) }], m, y + 142, { t: 33 });
  g.calcul([{ s: fr(a, 2), gras: true, o: q(.46) }, { s: ' − 1', o: q(.52) }, { s: '  =  ', o: q(.60) }, { s: fr(neuf(v), 2), gras: true, c: C.limbe, o: q(.60) }], m, y + 198, { t: 33 });
  g.texte(`${fr(v)} devient ${fr(neuf(v), 2)}`, m, y + 272, { t: 36, gras: true, c: C.limbe, a: 'centre', o: q(.70) }); g.trait(x + 28, y + 308, x + l - 28, y + 308, { o: q(.78) }); g.calcul(['127,5  =  255 ÷ 2'], m, y + 350, { t: 27, c: C.sauge, o: q(.78) });
}
/** L'entrée du réseau : des lames d'eau debout, de plus en plus petites. */
function reseau(g, x, y, q) { [[276, 0], [214, 1], [156, 2], [104, 3]].forEach(([h, i]) => { const e = vif(entre(q, i * .14, i * .14 + .55)); if (e > .05) g.verre(x + i * 62, y - h / 2 * e, 50, h * e, 1, { o: Math.min(1, e * 1.3), r: 18, c: i % 2 ? '#3f9f66' : C.eau, onde: 0 }); }); }

export const normalisation = {
  titre: 'La normalisation, nombre par nombre', vivant: false,
  images: ['deg_reference'],
  etapes: [
    { t: 0, phrase: 'Regardons un seul pixel. Sa couleur est faite de trois nombres : rouge, vert et bleu.' },
    { t: 7, phrase: 'Une photo en couleurs, ce sont donc trois grilles de nombres, de 0 à 255.' },
    { t: 9, phrase: 'Normaliser, c’est ramener chaque nombre entre\u00a0−1\u00a0et\u00a01. 127,5 est la moitié de 255.' },
    { t: 10, phrase: '0 devient −1, 127,5 devient 0 et 255 devient 1. Chaque nombre garde sa place sur la règle.' },
    { t: 7, phrase: 'Même calcul pour les trois grilles. Pour l’œil, l’image ne change pas : seuls les nombres changent.' },
    { t: 7, phrase: 'Le réseau a appris avec des nombres entre\u00a0−1\u00a0et\u00a01. Nous lui parlons dans la même langue.' },
  ],
  dessiner(g, k, p) {
    if (k <= 1) {
      const u = PH.l / COTE, sx = PH.x + CO * u, sy = PH.y + LI * u, f = k ? 1 - lisse(.02, .16, p) : 1, e = k ? doux(entre(p, .02, .26)) : 0, P = { x: 306, y: 84, c: 72 }, d = k ? doux(entre(p, .34, .62)) : 0;
      if (f > 0) g.avec({ o: f, x: -50 * e }, () => { g.photo('deg_reference', PH.x, PH.y, PH.l, PH.l); cadre(g, sx, sy, 4 * u); for (const y of [0, 1]) g.trait(sx + 4 * u + 5, sy + y * 4 * u + (y ? 5 : -5), GROS.x + 6, GROS.y + (y ? GROS.c - 14 : 14), { c: C.fleur, e: 2.5, o: .8 * (1 - e) }); });
      if (f > 0) g.avec({ o: f }, () => { mot(g, 'Un pixel, agrandi', GROS.x + 95, 46, 1, 'centre'); TROIS.forEach((T, i) => { g.pixel(T.x, T.y, T.c, { fond: ton(X[0][0][i], i), v: fr(X[0][0][i]), t: 40 }); mot(g, NOMS[i], T.x + 55, T.y + 144, 1, 'centre'); g.fleche(GROS.x + 95 + (i - 1) * 50, 260, T.x + 55, 306, { e: 4, c: C.sauge }); }); });
      if (!k) { g.pixel(GROS.x, GROS.y, GROS.c, { fond: vraie(X[0][0]) }); return; }
      const M = vers(P, MINI, d); if (d > 0) [0, 2, 1].forEach((i) => { const G = vers(P, G3[i], d); couche(g, i, G, { o: lisse(0, .25, d), dit: (v) => (d > .8 ? fr(v) : null) }); mot(g, NOMS[i], G3[i].x + 132, 44, lisse(.60, .72, p), 'centre'); });
      X.forEach((l, i) => l.forEach((q, j) => { if (!i && !j) return; const z = doux(entre(p, .06 + (i + j) * .015, .24 + (i + j) * .015)); g.pixel(mele(sx + j * u, M.x + j * M.c, z), mele(sy + i * u, M.y + i * M.c, z), mele(u, M.c, z), { fond: vraie(q), o: lisse(0, .2, z) }); }));
      const Q = vers(GROS, M, e); g.pixel(Q.x, Q.y, Q.c, { fond: vraie(X[0][0]) }); plus(g, lisse(.62, .74, p)); ensemble(g, 'Les trois ensemble', 'la vraie couleur', lisse(.72, .84, p)); return;
    }
    if (k === 2) {
      const e = doux(entre(p, .02, .20)), f = 1 - lisse(0, .10, p), G = vers(G3[SUITE], GA, e), t = entre(p, .20, .84), v = X[0][0][SUITE], o = lisse(.14, .22, p);
      if (f > 0) { couche(g, 0, { ...G3[0], x: G3[0].x - 60 * e }, { o: f }); couche(g, 2, { ...G3[2], x: G3[2].x + 60 * e }, { o: f }); [0, 2].forEach((i) => mot(g, NOMS[i], G3[i].x + 132, 44, f, 'centre')); plus(g, f); couleurs(g, MINI, f); ensemble(g, 'Les trois ensemble', 'la vraie couleur', f); }
      couche(g, SUITE, G); mot(g, 'Vert', G.x + 2 * G.c, G.y - 18, 1, 'centre'); contour(g, G.x, G.y, G.c, lisse(.18, .26, p)); mot(g, 'Résultat', GB.x + 120, GB.y - 18, o, 'centre');
      const z = entre(p, .84, .93), fini = z >= .97; n4.forEach((i) => n4.forEach((j) => { if (!(fini && !i && !j)) g.pixel(GB.x + j * GB.c, GB.y + i * GB.c, GB.c, { fond: 'rgba(16,38,26,.07)', o }); })); calcul(g, v, t); if (fini) g.pixel(GB.x, GB.y, GB.c, { fond: ton(v, SUITE), v: fr(neuf(v), 2) });
      if (z > 0 && z < 1) { const q = doux(z); g.goutte(mele(560, GB.x + GB.c / 2, q), mele(318, GB.y + GB.c / 2, q) - Math.sin(q * Math.PI) * 24, 28, { v: fr(neuf(v), 2), t: 18, o: Math.min(1, z * 6) }); } return;
    }
    if (k === 3) {
      const f = 1 - lisse(0, .08, p), v = X[0][0][SUITE]; if (f > 0) g.avec({ o: f }, () => { mot(g, 'Vert', GA.x + 120, GA.y - 18, 1, 'centre'); mot(g, 'Résultat', GB.x + 120, GB.y - 18, 1, 'centre'); n4.forEach((i) => n4.forEach((j) => g.pixel(GB.x + j * GB.c, GB.y + i * GB.c, GB.c, i || j ? { fond: 'rgba(16,38,26,.07)' } : { fond: ton(v, SUITE), v: fr(neuf(v), 2) }))); contour(g, GA.x, GA.y, GA.c, 1); }); calcul(g, v, 1, f);
      deuxRegles(g, p); if (p < .22) PERLES.forEach((b) => { const q = doux(entre(p, .02 + b.r * .004, .16 + b.r * .004)), c = mele(GA.c, 2 * RB, q), X_ = mele(GA.x + (b.j + .5) * GA.c, px(b.v), q), Y_ = mele(GA.y + (b.i + .5) * GA.c, haut(b, H1), q); g.pixel(X_ - c / 2, Y_ - c / 2, c, { fond: ton(b.v, SUITE), v: q < .3 ? fr(b.v) : null, o: 1 - lisse(.75, .98, q) }); g.perle(X_, Y_, Math.min(c / 2, 14), { o: lisse(.6, .95, q) }); }); return;
    }
    if (k === 4) {
      const f = 1 - lisse(0, .12, p), arrive = doux(entre(p, .08, .28)), tour = (i, j, r) => entre(p, .34 + r * .06 + (i + j) * .035, .46 + r * .06 + (i + j) * .035); if (f > 0) deuxRegles(g, 1, f, false);
      if (p < .24) PERLES.forEach((b) => { const q = doux(entre(p, .02 + b.r * .003, .18 + b.r * .003)), G = G3[SUITE], c = mele(2 * RB, G.c, q), X_ = mele(px(b.v), G.x + (b.j + .5) * G.c, q), Y_ = mele(haut(b, H2), G.y + (b.i + .5) * G.c, q); g.perle(X_, Y_, Math.min(c / 2, 14), { o: 1 - lisse(.1, .5, q) }); g.pixel(X_ - c / 2, Y_ - c / 2, c, { fond: ton(b.v, SUITE), v: q > .7 ? fr(neuf(b.v), 2) : null, o: lisse(.1, .4, q) }); });
      else couche(g, SUITE, G3[SUITE], { dit: (v) => fr(neuf(v), 2) });
      [0, 2].forEach((r, m) => couche(g, r, { ...G3[r], x: G3[r].x + (m ? 1 : -1) * 60 * (1 - arrive) }, { o: Math.min(1, arrive * 1.3), dit: (v, i, j) => (tour(i, j, m) < .5 ? fr(v) : fr(neuf(v), 2)), plat: (i, j) => Math.abs(1 - 2 * lisse(0, 1, tour(i, j, m))) }));
      NOMS.forEach((s, i) => mot(g, s, G3[i].x + 132, 44, lisse(.18, .28, p), 'centre')); plus(g, lisse(.24, .34, p)); g.avec({ o: lisse(.66, .80, p), y: (1 - doux(entre(p, .66, .84))) * 20 }, () => { couleurs(g, MINI); ensemble(g, 'Pour l’œil', 'la même couleur', 1); }); return;
    }
    // la photo, ses trois grilles, puis le réseau
    const e = doux(entre(p, .02, .30)), f = 1 - lisse(0, .12, p), ph = doux(entre(p, .10, .32)), l = 276, FIN = [2, 1, 0].map((i) => ({ x: 326 + i * 36, y: 106 + (2 - i) * 36, c: 49 })), n = entre(p, .38, .70), A = lisse(.2, .4, p);
    if (f > 0) { NOMS.forEach((s, i) => mot(g, s, G3[i].x + 132, 44, f, 'centre')); plus(g, f); ensemble(g, 'Pour l’œil', 'la même couleur', f); }
    const F = { x: 10, y: 100 }, uf = l / COTE, M = vers(MINI, { x: F.x + CO * uf, y: F.y + LI * uf, c: uf }, e); g.photo('deg_reference', F.x, F.y, l, l, { o: ph }); if (e < .98) couleurs(g, M, 1 - lisse(.85, .98, e)); cadre(g, F.x + CO * uf, F.y + LI * uf, 4 * uf, lisse(.24, .34, p));
    [2, 1, 0].forEach((i) => { const G = vers(G3[i], FIN[2 - i], e); g.carte(G.x - 5, G.y - 5, G.c * 4 + 10, G.c * 4 + 10, { r: 15, o: lisse(.3, .9, e) }); couche(g, i, G, { dit: (v, a, b) => (e > .5 && i ? null : fr(neuf(v), 2)), t: mele(19.1, 15, e) }); });
    g.fleche(291, 238, 318, 238, { p: doux(entre(p, .30, .42)), e: 5 }); g.fleche(604, 238, 634, 238, { p: doux(entre(p, .38, .50)), e: 5 }); reseau(g, 646, 238, n);
    mot(g, 'La photo', F.x + l / 2, 424, A, 'centre', C.encre); mot(g, 'Trois grilles, de −1 à 1', 460, 424, A, 'centre', C.encre); mot(g, 'Le réseau', 764, 424, lisse(.44, .6, p), 'centre', C.encre);
  },
};
