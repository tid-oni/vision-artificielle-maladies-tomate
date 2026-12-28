// Nos photos : cinq états, trois parts de laboratoire, une fuite corrigée, puis les photos du web gardées sous scellé.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, lisse, mele, teinte, fr, pc } from '../dessin.js';

const ORDRE = ['alternariose', 'cladosporiose', 'mildiou', 'septoriose', 'saine'], COL = ORDRE.map((c) => V.classes.findIndex((k) => k.cle === c)), NOMS = COL.map((i) => V.classes[i].nom);
const somme = (j) => ORDRE.reduce((t, c) => t + V.effectifs[c][j], 0), TOTAUX = ORDRE.map((c) => V.effectifs[c][3]), PARTS = [somme(0), somme(1), somme(2)], TOUT = somme(3), WEB = somme(4), LEAK = 144;
const DEVANT = [0, 0, 0, 1, 0], X = (i) => 92 + i * 179, vue = (c, l) => [(c + .012) / 5, (l + .012) / 4, .976 / 5, .976 / 4];
const vignette = (g, c, l, x, y, t, r = 18) => g.photo('vignettes', x, y, t, t, { vue: vue(c, l), r });
const JEUX = [['Entraînement', 'pour apprendre'], ['Validation', 'pour choisir'], ['Test interne', 'pour la note finale']], VX = [8, 325, 642], VL = 250, VY = 118, VH = 266, NIV = PARTS.map((n) => n / TOUT);
const centre = (i) => VX[i] + VL / 2, milieu = (g, s, x, y, o = {}) => g.texte(s, x, y, { t: 23, c: C.sauge, a: 'centre', ...o });

/** Un filet d'eau qui descend en courbe de (x1, y1) à (x2, y2) ; visible entre a et b, de 0 à 1. */
function filet(g, x1, y1, x2, y2, a, b, e) {
  if (b - a < .01) return; const k = g.c, B = (t) => { const u = 1 - t; return [u ** 3 * x1 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x2, u ** 3 * y1 + 3 * u * u * t * (y1 + 70) + 3 * u * t * t * (y1 - 4) + t ** 3 * y2]; };
  k.save(); for (const [l, c] of [[e, C.eau], [e * .3, 'rgba(226,255,214,.55)']]) { k.lineWidth = l; k.strokeStyle = c; k.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = B(mele(a, b, i / 40)); k[i ? 'lineTo' : 'moveTo'](x - (l === e ? 0 : e * .2), y); } k.stroke(); } k.restore();
}
/** Le bouquet : trois photos d'une même feuille, liées par une tige. q : l'ouverture de l'éventail. */
function bouquet(g, x, y, trace, q = 1, lien = 1) {
  const k = g.c, D = 122, T = 92; [-1, 1, 0].forEach((s) => { const a = s * 25 * q * Math.PI / 180; g.avec({ r: a, cx: x, cy: y }, () => { g.trait(x, y, x, y - D + T / 2, { c: C.brume, e: 9, o: lien }); g.trait(x, y, x, y - D + T / 2, { c: C.limbe, e: 4.5, o: lien }); trace(x - T / 2, y - D - T / 2, T, s); }); });
  if (lien > .01) g.avec({ e: vif(lien), cx: x, cy: y }, () => { k.save(); for (const [c, e] of [[C.brume, 9.5], [C.limbe, 5]]) for (const s of [-1, 1]) { k.strokeStyle = c; k.lineWidth = e; k.beginPath(); k.ellipse(x + s * 15, y + 1, 14, 7.5, s * .32, 0, 7); k.stroke(); k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + s * 5, y + 14, x + s * 13, y + 21); k.stroke(); } k.restore(); g.perle(x, y, 7.5); });
}
/** Trois vraies photos d'une même feuille (s = −1, 0 ou 1) ; n : quelle feuille. */
const feuille = (g, x, y, t, s, n = 'a') => g.photo('feuille_' + n + (s + 1), x, y, t, t, { r: 18 });
/** Le nom, le nombre et le rôle, sous un verre. */
function legende(g, i, { o = 1, n = 1, r = 1 } = {}) { milieu(g, JEUX[i][0], centre(i), 419, { t: 27, gras: true, c: C.encre, o }); milieu(g, fr(PARTS[i]) + ' photos', centre(i), 452, { t: 27, gras: true, c: C.limbe, o: o * n }); milieu(g, JEUX[i][1], centre(i), 484, { o: o * r }); }

const coche = (g, i, p) => g.signe(true, centre(i) + g.largeur(JEUX[i][0], 27, true) / 2 + 24, 411, 26, { p });

function etats(g, p, partir) {                          // p : les piles se resserrent ; partir : la même scène, à l'étape 1
  NOMS.forEach((nom, i) => {
    const e = partir ? doux(entre(p, .02 + i * .03, .32 + i * .03)) : 0, x = X(i), ordre = [0, 1, 2, 3].filter((l) => l !== DEVANT[i]).concat(DEVANT[i]);
    ordre.forEach((l, j) => { const t = mele(156, 62, e), y = mele(18 + j * 70, 398, e), r = [-3.5, 3, -2, 0][j] * (1 - e) * Math.PI / 180; g.avec({ r, cx: x, cy: y + t / 2, o: j < 3 ? 1 - lisse(.8, 1, e) : 1 }, () => vignette(g, COL[i], l, x - t / 2, y, t, mele(20, 14, e))); });
    milieu(g, nom, x, mele(424, 487, e), { t: 24, gras: true, c: C.encre });
  });
  const o = partir ? 1 - entre(p, 0, .05) : 1; g.trait(X(0) - 74, 443, X(3) + 74, 443, { c: C.fleur, e: 4, o }); g.trait(X(4) - 74, 443, X(4) + 74, 443, { c: C.eau, e: 4, o }); milieu(g, 'Quatre maladies', (X(0) + X(3)) / 2, 477, { t: 25, o }); milieu(g, 'Aucune maladie', X(4), 477, { t: 24, o });
}
function totaux(g, p) {
  etats(g, p, true); const n = NOMS.map((_, i) => doux(entre(p, .22 + i * .06, .60 + i * .06)));
  NOMS.forEach((_, i) => { const x = X(i), o = entre(p, .16 + i * .03, .28 + i * .03); g.verre(x - 62, 118, 124, 266, TOTAUX[i] / 2000 * n[i], { o }); milieu(g, fr(TOTAUX[i]), x, 106, { t: 31, gras: true, c: C.limbe, o }); });
  const o = entre(p, .22, .32); g.texte('PlantVillage, photos de laboratoire', 30, 50, { t: 27, gras: true, c: C.sauge, o }); g.texte(fr(TOUT) + ' photos', 870, 54, { t: 42, gras: true, a: 'droite', o });
}

function verres(g, niveaux, o = [1, 1, 1]) { niveaux.forEach((v, i) => g.verre(VX[i], VY, VL, VH, v, { o: o[i], r: 40 })); }
const BARRE = { x: 8, y: 12, l: 884, h: 52 };
function partage(g, p) {
  const s = 1 - entre(p, 0, .1); if (s > 0) { NOMS.forEach((nom, i) => { milieu(g, nom, X(i), 487, { t: 24, gras: true, c: C.encre, o: s }); g.avec({ o: s }, () => vignette(g, COL[i], DEVANT[i], X(i) - 31, 398, 62, 14)); milieu(g, fr(TOTAUX[i]), X(i), 106, { t: 31, gras: true, c: C.limbe, o: s }); }); g.texte('PlantVillage, photos de laboratoire', 30, 50, { t: 27, gras: true, c: C.sauge, o: s }); g.texte(fr(TOUT) + ' photos', 870, 54, { t: 42, gras: true, a: 'droite', o: s }); }
  const e = doux(entre(p, .06, .36)), fin = entre(p, .32, .37), d = NIV.map((_, i) => lisse(0, 1, entre(p, .42 + i * .04, .78 + i * .03)));
  const pousse = doux(entre(p, .12, .34)); if (pousse > 0) g.avec({ o: Math.min(1, pousse * 1.3), y: (1 - pousse) * 40 }, () => { [0, 1, 2].forEach((i) => { const a = .42 + i * .04, b = .78 + i * .03, y = VY + VH * (1 - NIV[i] * d[i]) + 3, xs = BARRE.x + BARRE.l * (NIV.slice(0, i).reduce((t, v) => t + v, 0) + NIV[i] / 2); filet(g, xs, BARRE.y + BARRE.h - 3, centre(i), y, entre(p, b - .04, b + .02), entre(p, a - .02, a + .05), i ? 9 : 17); }); verres(g, NIV.map((v, i) => v * d[i])); });
  let bx = BARRE.x; if (fin < 1) NOMS.forEach((_, i) => { const l = BARRE.l * TOTAUX[i] / TOUT, x = mele(X(i) - 62, bx, e), L = mele(124, l + (i < 4 ? 1 : 0), e); g.verre(x, mele(118, BARRE.y, e), L, mele(266, BARRE.h, e), mele(TOTAUX[i] / 2000, 1, e), { r: mele(30, 6, e), onde: 1 - e }); bx += l; });
  if (fin > 0) { let x = BARRE.x; NIV.forEach((v, i) => { const l = BARRE.l * v, m = i ? 4 * fin : 0; g.verre(x + m, BARRE.y, l - m, BARRE.h, 1 - d[i], { o: fin, r: 16, onde: .45 * lisse(0, .2, d[i]) }); milieu(g, i ? pc(v) : `${pc(v)} des ${fr(TOUT)} photos`, x + m + (l - m) / 2, BARRE.y + 35, { t: 27, gras: true, c: teinte('#ffffff', C.encre, lisse(.35, .6, d[i])), o: fin }); x += l; }); }
  [0, 1, 2].forEach((i) => legende(g, i, { o: entre(p, .24 + i * .03, .34 + i * .03), n: entre(p, .7 + i * .05, .78 + i * .05), r: entre(p, .74 + i * .05, .82 + i * .05) }));
}
function barreVide(g, o) { if (o <= 0) return; let x = BARRE.x; NIV.forEach((v, i) => { const l = BARRE.l * v, m = i ? 4 : 0; g.verre(x + m, BARRE.y, l - m, BARRE.h, 0, { o, r: 16 }); milieu(g, i ? pc(v) : `${pc(v)} des ${fr(TOUT)} photos`, x + m + (l - m) / 2, BARRE.y + 35, { t: 27, gras: true, c: C.encre, o }); x += l; }); }

const FA = [133, 252], FB = [767, 252], TF = 146;
/** Le lien ambre entre les deux photos. */
const lien = (g, p, o = 1) => { const pts = Array.from({ length: 41 }, (_, i) => { const t = i / 40, u = 1 - t; return [u * u * 133 + 2 * u * t * 450 + t * t * 767, u * u * 176 + 2 * u * t * -40 + t * t * 176]; }); g.courbe(pts, { p, c: C.fleur, e: 5, o }); };
function alerte(g, q, n = 1) {
  if (q <= 0) return; const e = vif(q); g.avec({ o: Math.min(1, q * 1.6), e: mele(.86, 1, e), cx: 450, cy: 260 }, () => {
    g.carte(318, 124, 264, 260, { r: 34 }); const k = g.c; k.save(); k.fillStyle = C.fleur; k.strokeStyle = C.fleur; k.lineWidth = 10; k.beginPath(); k.moveTo(450, 150); k.lineTo(476, 194); k.lineTo(424, 194); k.closePath(); k.fill(); k.stroke(); k.restore(); milieu(g, '!', 450, 193, { t: 36, gras: true, c: C.encre });
    milieu(g, fr(LEAK), 450, 282, { t: 78, gras: true, c: C.encre }); milieu(g, 'feuilles dans plusieurs', 450, 322, { t: 24 }); milieu(g, 'jeux à la fois', 450, 354, { t: 24 });
  });
}
function fuite(g, p) {
  const s = 1 - entre(p, 0, .1), v2 = 1 - entre(p, .1, .24); barreVide(g, s); verres(g, NIV, [1, v2, 1]); [0, 1, 2].forEach((i) => legende(g, i, { o: i === 1 ? v2 : 1, n: s, r: s }));
  lien(g, doux(entre(p, .44, .64)));
  const nait = vif(entre(p, .08, .22)), e = doux(entre(p, .27, .5)), pose = ([x, y], s2) => g.avec({ x: mele(450, x, e), y: mele(98, y, e) - Math.sin(e * Math.PI) * 40, e: nait, r: s2 * 6 * e * Math.PI / 180, o: Math.min(1, entre(p, .08, .14)) }, () => feuille(g, -TF / 2, -TF / 2, TF, s2 > 0 ? 0 : -1)); if (nait > 0) { pose(FB, 1); pose(FA, -1); }
  milieu(g, 'Exemple : la même feuille, deux photos', 450, 46, { t: 29, gras: true, c: C.encre, o: entre(p, .52, .62) }); alerte(g, entre(p, .58, .74), lisse(.6, .8, p));
  const o = entre(p, .74, .84); milieu(g, 'une photo de la feuille', centre(0), 454, { o }); milieu(g, 'une autre photo', centre(2), 454, { o }); milieu(g, 'déjà vue !', centre(2), 484, { t: 24, gras: true, c: C.brique, o }); g.signe(false, centre(2) - 74, 476, 24, { p: entre(p, .78, .88) }); milieu(g, 'notre premier découpage', 450, 419, { o });
}
function parFeuille(g, p) {
  const s = 1 - entre(p, 0, .1), v2 = entre(p, .08, .2); verres(g, NIV, [1, v2, 1]); lien(g, 1, s); milieu(g, 'Exemple : la même feuille, deux photos', 450, 46, { t: 29, gras: true, o: s }); if (s > 0) g.avec({ o: s }, () => alerte(g, 1));
  milieu(g, 'une photo de la feuille', centre(0), 454, { o: s }); milieu(g, 'une autre photo', centre(2), 454, { o: s }); milieu(g, 'déjà vue !', centre(2), 484, { t: 24, gras: true, c: C.brique, o: s }); g.signe(false, centre(2) - 74, 476, 24, { o: s }); milieu(g, 'notre premier découpage', 450, 419, { o: s });
  // la seconde photo rejoint la première, puis le bouquet se noue
  const vol = doux(entre(p, .1, .32)), noue = doux(entre(p, .32, .48)), py = 356, D = 122;
  if (noue <= 0) { const poser = (x, y, r, s2) => g.avec({ x, y, r: r * Math.PI / 180 }, () => feuille(g, -TF / 2, -TF / 2, TF, s2)); poser(FA[0], FA[1], -6, -1); poser(mele(FB[0], FA[0], vol), mele(FB[1], FA[1], vol) - Math.sin(vol * Math.PI) * 150, mele(6, -6, vol), 0); }
  else { const e = noue; g.avec({ e: mele(TF / 92, 1, e), x: 0, y: mele(FA[1] - (py - D), 0, e), r: mele(-6, 0, e) * Math.PI / 180, cx: FA[0], cy: py - D }, () => bouquet(g, FA[0], py, (x, y, t, q) => feuille(g, x, y, t, q), e, entre(p, .4, .52))); }
  [[1, 'b'], [2, 'c']].forEach(([i, n], j) => { const a = .44 + j * .09, q = doux(entre(p, a, a + .2)); g.avec({ o: Math.min(1, q * 2), y: (1 - q) * -150 }, () => bouquet(g, centre(i), py, (x, y, t, s2) => feuille(g, x, y, t, s2, n), mele(.35, 1, q), 1)); });
  milieu(g, 'Toutes les photos d’une feuille restent ensemble.', 450, 62, { t: 31, gras: true, c: C.limbe, o: entre(p, .5, .62) }); [0, 1, 2].forEach((i) => { const o = entre(p, .68 + i * .05, .78 + i * .05); legende(g, i, { o: i === 1 ? v2 : 1, n: o, r: o }); coche(g, i, o); });
}
function web(g, p) {
  const s = 1 - entre(p, 0, .1), e = doux(entre(p, .08, .34)), o = entre(p, .26, .38), px = [14, 168, 322], pl = 140;
  NIV.forEach((v, i) => { const x = px[i] + pl / 2; g.verre(mele(VX[i], px[i], e), mele(VY, 142, e), mele(VL, pl, e), mele(VH, 232, e), v, { r: mele(40, 32, e) }); milieu(g, JEUX[i][0], x, 408, { t: 23, gras: true, c: C.encre, o }); milieu(g, fr(PARTS[i]), x, 438, { t: 25, gras: true, c: C.limbe, o }); milieu(g, ['apprendre', 'choisir', 'noter'][i], x, 468, { o }); });
  if (s > 0) g.avec({ o: s }, () => { bouquet(g, FA[0], 356, (x, y, t, q) => feuille(g, x, y, t, q)); [[1, 'b'], [2, 'c']].forEach(([i, n]) => bouquet(g, centre(i), 356, (x, y, t, q) => feuille(g, x, y, t, q, n))); milieu(g, 'Toutes les photos d’une feuille restent ensemble.', 450, 62, { t: 31, gras: true, c: C.limbe }); [0, 1, 2].forEach((i) => { legende(g, i); coche(g, i, 1); }); });
  g.texte('PlantVillage, laboratoire', 18, 52, { t: 27, gras: true, c: C.sauge, o }); g.texte(fr(TOUT) + ' photos', 18, 102, { t: 42, gras: true, o });
  // le grand verre des photos du web : rempli, fermé, scellé
  const J = { x: 612, y: 142, l: 268, h: 260 }, m = J.x + J.l / 2, a = doux(entre(p, .24, .42)), v = lisse(0, 1, entre(p, .38, .6)), pose = vif(entre(p, .6, .72)), k = g.c;
  g.avec({ o: Math.min(1, a * 1.4), y: (1 - a) * 40 }, () => { g.verre(J.x, J.y, J.l, J.h, .93 * v, { r: 46, c: C.sauge }); g.texte('PlantDoc, photos du web', 880, 52, { t: 27, gras: true, c: C.sauge, a: 'droite' }); });
  milieu(g, fr(WEB), m, 278, { t: 86, gras: true, c: C.blanc, o: lisse(.55, .75, v) }); milieu(g, 'photos', m, 314, { t: 28, gras: true, c: C.blanc, o: lisse(.7, .9, v) });
  if (pose > 0) g.avec({ o: entre(p, .6, .65), y: (1 - pose) * -46 }, () => { k.save(); const d = k.createLinearGradient(0, 92, 0, 146); d.addColorStop(0, '#3a5244'); d.addColorStop(1, C.encre); k.fillStyle = d; k.shadowColor = 'rgba(4,30,17,.30)'; k.shadowBlur = 12 * g.e; k.shadowOffsetY = 5 * g.e; k.beginPath(); k.roundRect(J.x + 14, 98, J.l - 28, 48, 14); k.fill(); k.restore(); g.trait(J.x + 34, 110, J.x + J.l - 34, 110, { c: 'rgba(255,255,255,.35)', e: 3 }); });
  const sc = vif(entre(p, .72, .82)); if (sc > 0) g.avec({ e: mele(1.5, 1, sc), o: entre(p, .72, .75), cx: m, cy: 358 }, () => { g.etiquette('fermé jusqu’à la fin', m, 358, { t: 24, fond: C.fleur, marge: 18 }); });
  milieu(g, 'pour le test externe', m, 438, { t: 25, gras: true, c: C.encre, o: entre(p, .62, .72) }); milieu(g, 'une seule fois', m, 468, { o: entre(p, .62, .72) });
  const f = entre(p, .78, .87); g.trait(596, 232, mele(596, 478, f), 232, { c: C.sauge, e: 4, tirets: [3, 11], o: Math.min(1, f * 3) }); if (f >= 1) g.fleche(484, 232, 476, 232, { c: C.sauge, e: 4 }); g.signe(false, 537, 232, 54, { p: entre(p, .85, .91) }); ['jamais', 'pour', 'apprendre'].forEach((t, i) => milieu(g, t, 537, 292 + i * 29, { t: 24, gras: !i, c: i ? C.sauge : C.brique, o: entre(p, .84, .9) }));
}

export const donnees = {
  titre: 'Nos photos : d’où elles viennent et comment nous les partageons', vivant: true,
  images: ['vignettes', ...['a', 'b', 'c'].flatMap((n) => [0, 1, 2].map((i) => 'feuille_' + n + i))],
  etapes: [
    { t: 0, phrase: 'Cinq états : quatre maladies et la feuille saine. Ce sont les cinq réponses possibles.' },
    { t: 6, phrase: `PlantVillage : ${fr(TOUT)} photos de laboratoire, après le retrait de 14 doublons (photos en double).` },
    { t: 9, phrase: 'Trois parts : pour apprendre, pour choisir le meilleur réseau, et pour la note finale.' },
    { t: 9, phrase: 'Une fuite de données ! C’est comme avoir déjà vu les questions de l’examen.' },
    { t: 9, phrase: 'Nous avons corrigé : nous partageons les feuilles, pas les photos. Un bouquet ne se sépare jamais.' },
    { t: 9, phrase: `PlantDoc : ${fr(WEB)} photos du web. Elles servent seulement au dernier test, jamais à apprendre.` },
  ],
  dessiner(g, k, p) { [() => etats(g, 1, false), totaux, partage, fuite, parFeuille, web][k](g, p); },
};
