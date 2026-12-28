// Version de 10 minutes : toute notre démarche sur une image. En haut, les cinq étapes sur l'ordinateur ; en bas, le chemin d'une photo dans le téléphone.
import { V } from '../valeurs.js';
import { photo } from '../images.js';
import { C, entre, doux, vif, lisse, mele, teinte, pc } from '../dessin.js';

const ETAPES = [
  { nom: 'Données', faits: ['7 209 photos,', 'partagées', 'par feuille'], fruit: [['stade_bouton', 1]], t: 138 },
  { nom: 'Entraînement', faits: ['5 réseaux,', '5 essais', 'chacun'], fruit: [['stade_fleur', 1]], t: 154 },
  { nom: 'Choix', faits: ['sur la', 'validation', 'seulement'], fruit: [['stade_vert', 1]], t: 122 },
  { nom: 'Réglages', faits: ['confiance,', 'seuil,', 'petit fichier'], fruit: [['stade_vert', 1], ['stade_mure', .85]], t: 146 },
  { nom: 'Test final', faits: ['une seule fois,', 'laboratoire', 'et web'], fruit: [['stade_mure', 1]], t: 162 },
];
const X = (i) => 96 + i * 177, X0 = 14, X1 = 884, milieu = (g, s, x, y, o = {}) => g.texte(s, x, y, { t: 23, c: C.sauge, a: 'centre', ...o });
const onde = (x) => 11 * Math.sin((x - 20) / 74) + 5 * Math.sin(x / 31);
/** Les feuilles : place sur la tige, côté (−1 en haut, 1 en bas), taille, inclinaison. */
const FEUILLES = [[66, -1, .74, -.42], [188, 1, 1, .24], [226, -1, .8, .62], [362, 1, .94, -.2], [330, -1, .74, -.55], [540, 1, 1, .22], [508, -1, .78, .5], [716, 1, .96, -.22], [664, -1, .74, -.5], [752, -1, .8, -.3], [832, -1, .6, .3]];

const image = (g, nom, x, y, l, h, o = 1) => { const i = photo(nom); if (!i || o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= o; k.drawImage(i, x, y, l, h); k.restore(); };
/** La plante. y : hauteur de la tige ; e : 0 en grand, 1 en haut ; seve : jusqu'où la tige est vigoureuse ; pousse(i) : le fruit de l'étape i ; f : la taille des fruits. */
function plante(g, { y, e, seve, pousse, f = 1, petit = 0 }) {
  const Y = (x) => y + onde(x) * mele(1.7, 1, e), vert = (x) => lisse(26, -26, x - seve), k = g.c;
  for (const [x, s, t, r] of FEUILLES) { const v = vert(x), T = t * mele(150, 78, e) * mele(1, .8, petit) * mele(.84, 1, v); const R = s > 0 ? Math.PI + r : r + Math.sign(r) * mele(0, .52, e); g.avec({ r: R, cx: x, cy: Y(x), o: mele(mele(.9, .74, e), 1, v) }, () => { g.trait(x, Y(x), x, Y(x) - T * .1, { c: '#4b7f43', e: 3.5 }); image(g, 'dessus_saine', x - T * .374, Y(x) - T * 1.0, T * .748, T); }); }
  ETAPES.forEach(({ fruit, t }, i) => {                  // les pédoncules, puis les fruits
    const x = X(i), v = vert(x), q = pousse(i), py = mele(mele(46, 50, e), 30, petit), a = Y(x), b = a + py; k.save(); k.lineCap = 'round'; for (const [c, l, d] of [[teinte('#8fb98d', '#2f6a38', v), 7.5, 0], [teinte('#cfe6c9', '#6fae5c', v), 2.4, -1.3]]) { k.strokeStyle = c; k.lineWidth = l * mele(1, .8, petit); k.beginPath(); k.moveTo(x - 9 + d, a); k.quadraticCurveTo(x - 1 + d, a + py * .35, x + d, b); k.stroke(); } k.restore();
    if (q < 1) g.perle(x, b + 3, mele(13, 9.5, e) * (1 - lisse(.25, .7, q)), { fond: v > .5 ? '#6fae5c' : '#a9cda3' });
    if (q > 0) { const T = t * f, dy = b - 7 - T * .02, r = i === 1 ? .10 : 0; g.avec({ e: Math.max(.02, q), cx: x, cy: b, r }, () => { k.save(); k.shadowColor = 'rgba(16,38,26,.26)'; k.shadowBlur = 16 * g.e; k.shadowOffsetY = 8 * g.e; image(g, fruit[0][0], x - T / 2, dy, T, T); k.restore(); if (fruit[1]) { k.save(); k.globalCompositeOperation = 'lighten'; image(g, fruit[1][0], x - T / 2, dy, T, T, fruit[1][1]); k.restore(); } }); }
  });
  const n = 116; for (const [d, c0, c1, l] of [[0, '#8fb98d', '#2f6a38', 1], [-.4, '#b5d5af', '#4f9148', .66], [-2.4, '#deefd8', '#a5d08a', .2]]) for (let i = 0; i < n; i++) { const a = mele(X0, X1, i / n), b = mele(X0, X1, (i + 1) / n), w = mele(14, 6, i / n) * mele(1.35, 1, e) * mele(1, .8, petit); g.trait(a, Y(a) + d * w / 14, b, Y(b) + d * w / 14, { c: teinte(c0, c1, vert(a)), e: w * l }); }
  return Y;
}
/** La carte d'une étape. o : son ouverture ; fait : le numéro devient vert. */
function carte(g, i, y, o, ici, s = 1) {
  if (s <= 0) return; const x = X(i), q = doux(o), n = lisse(0, .22, o), h = mele(92, 176, q), { nom, faits } = ETAPES[i], k = g.c; g.avec({ o: s }, () => {
    g.carte(x - 85.5, y, 171, h, { r: 26, fond: o > 0 ? '#ffffff' : 'rgba(255,255,255,.72)' }); if (ici > 0) { k.save(); k.globalAlpha *= ici; k.strokeStyle = C.fleur; k.lineWidth = 4; k.beginPath(); k.roundRect(x - 83.5, y + 2, 167, h - 4, 23); k.stroke(); k.restore(); }
    k.save(); k.fillStyle = teinte(C.pale, C.limbe, n); k.beginPath(); k.arc(x, y + 30, 18, 0, 7); k.fill(); k.restore(); milieu(g, i + 1, x, y + 38.5, { t: 24, gras: true, c: teinte(C.limbe, '#ffffff', n) }); milieu(g, nom, x, y + 77, { t: 24, gras: true, c: C.encre });
    faits.forEach((m, j) => milieu(g, m, x, y + 107 + j * 27, { o: entre(o, .45 + j * .16, .68 + j * .16) }));
  });
}

const HAUT = { y: 58, c: 312 }, REPOS = { y: 184, c: 384 };
function etape(g, k, p) {                                  // k : 1 à 5 ; la sève avance, le fruit pousse, la carte s'ouvre
  const e = k === 1 ? doux(entre(p, 0, .2)) : k ? 1 : 0, i = k - 1, d = k === 1 ? .14 : 0, av = k ? doux(entre(p, d, d + .24)) : 0, de = i > 0 ? X(i - 1) : X0 - 40, seve = k ? mele(de, X(i), av) + (k === 5 ? 110 * entre(p, .3, .6) : 0) : -80, y = mele(REPOS.y, HAUT.y, e);
  const Y = plante(g, { y, e, seve, pousse: (j) => (j < i ? 1 : j === i ? vif(entre(p, d + .3, d + .62)) * lisse(0, .08, entre(p, d + .3, d + .62)) : 0) });
  ETAPES.forEach((_, j) => carte(g, j, mele(REPOS.c, HAUT.c, e), j < i ? 1 : j === i ? entre(p, d + .42, .84) : 0, j === i ? entre(p, d + .2, d + .3) : j === i - 1 ? 1 - entre(p, 0, .12) : 0));
  if (k) { const c = entre(p, d + .22, d + .34), x = mele(de, X(i), av), o = entre(p, d, d + .04) * (1 - entre(c, .75, 1)); if (o > 0) g.goutte(x, Y(x) + (c > 0 ? 50 * doux(c) : 0) - (c > 0 ? 0 : 4), 15, { o }); }
}

// ---------------------------------------------------------------- la dernière étape : une photo entre dans le téléphone, une réponse en sort

const P = V.photos.alternariose, SEUIL = V.seuil, T = 116, YV = 358, NOMS = ['Photo', '224 × 224', 'Réseau', 'Confiance', 'Réponse'];
const STATIONS = [
  (g, x, y) => g.photo('photo_alternariose', x - T / 2, y - T / 2, T, T, { r: 20 }),
  (g, x, y, p) => { g.photo('deg_reference', x - T / 2, y - T / 2, T, T, { r: 20 }); const n = 7, q = doux(p); for (let i = 1; i < n; i++) { const u = i * T / n; for (const [a, b, c, d] of [[x - T / 2 + u, y - T / 2, x - T / 2 + u, y - T / 2 + T * q], [x - T / 2, y - T / 2 + u, x - T / 2 + T * q, y - T / 2 + u]]) g.trait(a, b, c, d, { c: 'rgba(255,255,255,.62)', e: 1.6 }); } },
  (g, x, y, p) => [2, 1, 0].forEach((j) => { const q = vif(entre(p, (2 - j) * .16, (2 - j) * .16 + .5)); if (q > 0) g.avec({ e: q, cx: x, cy: y }, () => g.photo(`carte_14_${j}`, x - 52 + (j - 1) * 12, y - 52 - (j - 1) * 11, 100, 100, { r: 16 })); }),
  (g, x, y, p) => { const l = 122; P.p.forEach((v, i) => g.jauge(x - l / 2, y - 53 + i * 23, l, 14, v * doux(entre(p, .15, .8)))); const s = x - l / 2 + l * SEUIL; g.trait(s, y - 62, s, y + 62, { c: C.fleur, e: 4, o: entre(p, .5, .8) }); },
  (g, x, y, p) => { g.carte(x - 72, y - 58, 144, 116, { r: 22 }); g.signe(true, x, y - 30, 34, { p: entre(p, .1, .6) }); milieu(g, V.classes.find((c) => c.cle === P.classe).nom, x, y + 14, { t: 21, gras: true, c: C.encre, o: entre(p, .3, .6) }); milieu(g, pc(P.confiance, 1), x, y + 44, { t: 26, gras: true, c: C.limbe, o: entre(p, .45, .75) }); },
];
function appareil(g, y) {                                  // le téléphone, couché
  const k = g.c; k.save(); k.fillStyle = 'rgba(255,255,255,.62)'; k.shadowColor = 'rgba(16,38,26,.13)'; k.shadowBlur = 24 * g.e; k.shadowOffsetY = 9 * g.e; k.beginPath(); k.roundRect(6, y, 888, 266, 46); k.fill(); k.shadowColor = 'transparent'; k.lineWidth = 4; k.strokeStyle = C.encre; k.stroke();
  k.fillStyle = C.encre; for (const [x, l] of [[640, 84], [742, 44]]) { k.beginPath(); k.roundRect(x, y - 6, l, 7, 3); k.fill(); } k.restore();
}
function auTelephone(g, p) {
  const e = doux(entre(p, .01, .2)); plante(g, { y: mele(HAUT.y, 44, e), e: 1, seve: 1100, pousse: () => 1, f: mele(1, .60, e), petit: e });
  ETAPES.forEach(({ nom }, i) => { carte(g, i, HAUT.c, 1, i === 4 ? 1 - entre(p, 0, .06) : 0, 1 - entre(p, .01, .1)); milieu(g, nom, X(i), 194, { t: 24, gras: true, c: C.encre, o: entre(p, .18, .27) }); });
  const q = doux(entre(p, .1, .3)); if (q <= 0) return;
  g.avec({ o: Math.min(1, q * 1.6), y: (1 - q) * 60 }, () => {
    appareil(g, 222); milieu(g, 'Dans le téléphone, sans Internet', 450, 268, { t: 26, gras: true, c: C.limbe });
    STATIONS.forEach((f, i) => {
      const a = .24 + i * .135, v = vif(entre(p, a, a + .13)), x = X(i); if (i) { const x0 = X(i - 1) + (i === 3 ? 68 : 66), x1 = x - (i === 4 ? 80 : 67); g.fleche(x0, YV, x1, YV, { p: entre(p, a - .05, a + .02), e: 4.5, c: C.eau }); const w = entre(p, a - .07, a + .03); if (w > 0 && w < 1) g.perle(mele(X(i - 1) + 40, x - 40, doux(w)), YV, 9, { o: Math.min(1, w * 6, (1 - w) * 6) }); }
      if (v > 0) g.avec({ e: mele(.6, 1, v), o: entre(p, a, a + .05), cx: x, cy: YV }, () => f(g, x, YV, entre(p, a + .02, a + .17))); milieu(g, NOMS[i], x, 454, { t: 24, gras: true, c: C.encre, o: entre(p, a + .03, a + .1) });
    });
  });
}

export const demarche = {
  titre: 'Notre démarche : cinq étapes sur l’ordinateur, puis le téléphone', vivant: true,
  images: ['stade_bouton', 'stade_fleur', 'stade_vert', 'stade_mure', 'dessus_saine', 'photo_alternariose', 'deg_reference', 'carte_14_0', 'carte_14_1', 'carte_14_2'],
  etapes: [
    { t: 0, phrase: 'Cinq étapes, comme une tomate : du bouton au fruit mûr.' },
    { t: 4.4, pause: .4, phrase: 'Données : des photos propres. Celles d’une même feuille restent ensemble.' },
    { t: 4.4, pause: .4, phrase: 'Entraînement : cinq réseaux apprennent, cinq fois chacun.' },
    { t: 4.4, pause: .4, phrase: 'Choix : nous comparons sur la validation, jamais sur le test.' },
    { t: 4.4, pause: .4, phrase: 'Réglages : la confiance, le seuil et un fichier plus petit.' },
    { t: 4.4, pause: .6, phrase: 'Test final : une seule fois, quand plus rien ne change.' },
    { t: 8, phrase: 'Dans le téléphone, le chemin est court : une photo entre, une réponse sort.' },
  ],
  dessiner(g, k, p) { if (k < 6) etape(g, k, p); else auTelephone(g, p); },
};
