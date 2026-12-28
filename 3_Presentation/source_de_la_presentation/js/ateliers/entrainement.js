// Comment nous avons entraîné : une tige de tomate et cinq étapes, du bouton au fruit mûr, puis nos trois règles.
import { photo } from '../images.js';
import { C, entre, doux, vif, lisse, mele, teinte } from '../dessin.js';

const ETAPES = [
  { nom: 'Données', faits: ['nettoyage,', 'découpage', 'par feuille'], fruit: [['stade_bouton', 1]], t: 138 },
  { nom: 'Entraînement', faits: ['5 réseaux,', '5 essais', 'chacun'], fruit: [['stade_fleur', 1]], t: 154 },
  { nom: 'Choix', faits: ['sur la', 'validation', 'seulement'], fruit: [['stade_vert', 1]], t: 122 },
  { nom: 'Réglages', faits: ['confiance,', 'seuil,', 'petit fichier'], fruit: [['stade_vert', 1], ['stade_mure', .85]], t: 146 },
  { nom: 'Test final', faits: ['une seule fois,', '25 décembre', '2026'], fruit: [['stade_mure', 1]], t: 162 },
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

const RX = (i) => 8 + i * 298, RL = 288, RY = 218, REGLES = [['Choisir sans', 'regarder le test'], ['Écrire les règles', 'avant les calculs'], ['Répéter cinq fois,', 'donner la moyenne']];
function bocal(g, x, y, p) {                               // le test reste fermé ; l'œil est barré
  const k = g.c; g.verre(x - 98, y - 34, 92, 86, .86, { c: C.sauge, r: 20 }); k.save(); k.fillStyle = C.encre; k.beginPath(); k.roundRect(x - 92, y - 52, 80, 20, 7); k.fill(); k.restore(); milieu(g, 'test', x - 52, y + 20, { t: 26, gras: true, c: C.blanc });
  k.save(); k.strokeStyle = C.encre; k.lineWidth = 5.5; k.beginPath(); k.moveTo(x + 18, y); k.quadraticCurveTo(x + 58, y - 46, x + 98, y); k.quadraticCurveTo(x + 58, y + 46, x + 18, y); k.closePath(); k.stroke(); k.fillStyle = C.encre; k.beginPath(); k.arc(x + 58, y, 11, 0, 7); k.fill(); k.restore(); if (p > 0) { const q = doux(p), f = (c, e) => g.trait(x + 24, y + 38, mele(x + 24, x + 92, q), mele(y + 38, y - 38, q), { c, e }); f(C.blanc, 15); f(C.tomate, 6.5); }
}
function page(g, x, y, p) {                                // la règle s'écrit, ligne après ligne
  const k = g.c, x0 = x - 72, y0 = y - 56; g.carte(x0, y0, 144, 116, { fond: C.papier, r: 14 }); milieu(g, 'Règle', x, y0 + 33, { t: 24, gras: true, c: C.encre }); const L = [104, 86, 98], n = p * 3; let bx = x0 + 20, by = y0 + 56; L.forEach((l, i) => { const q = lisse(0, 1, n - i), yy = y0 + 56 + i * 20; if (q > 0) { g.trait(x0 + 20, yy, x0 + 20 + l * q, yy, { c: C.limbe, e: 5 }); bx = x0 + 20 + l * q; by = yy; } });
  g.avec({ r: .62, cx: bx, cy: by }, () => { k.save(); k.fillStyle = C.fleur; k.beginPath(); k.roundRect(bx - 7, by - 72, 14, 56, 3); k.fill(); k.fillStyle = C.papier; k.strokeStyle = C.encre; k.lineWidth = 1.5; k.beginPath(); k.moveTo(bx - 7, by - 16); k.lineTo(bx + 7, by - 16); k.lineTo(bx, by); k.closePath(); k.fill(); k.stroke(); k.fillStyle = C.encre; k.beginPath(); k.moveTo(bx - 2.5, by - 5.5); k.lineTo(bx + 2.5, by - 5.5); k.lineTo(bx, by); k.closePath(); k.fill(); k.restore(); });
}
function cinq(g, x, y, p) {                                // cinq essais, cinq gouttes, une moyenne
  const n = 5; for (let i = 0; i < n; i++) { const q = vif(entre(p, i * .1, i * .1 + .3)), gx = x + (i - 2) * 48; g.goutte(gx, y - 22 - (1 - q) * 34, 18, { v: i + 1, t: 22, o: entre(p, i * .1, i * .1 + .1) }); const f = doux(entre(p, .58, .8)); g.fleche(gx, y + 4, mele(gx, x, .62), y + 30, { p: f, pointe: false, e: 3.5, c: C.eau, o: .7 }); }
  g.etiquette('moyenne', x, y + 46, { t: 25, fond: C.limbe, o: entre(p, .74, .92) });
}
function regles(g, p) {
  const e = doux(entre(p, .02, .28)); plante(g, { y: mele(HAUT.y, 46, e), e: 1, seve: 1100, pousse: () => 1, f: mele(1, .60, e), petit: e });
  ETAPES.forEach(({ nom }, i) => { carte(g, i, HAUT.c, 1, i === 4 ? 1 - entre(p, 0, .08) : 0, 1 - entre(p, .02, .12)); milieu(g, nom, X(i), 198, { t: 24, gras: true, c: C.encre, o: entre(p, .26, .36) }); });
  REGLES.forEach((m, i) => { const a = .16 + i * .18, q = doux(entre(p, a, a + .2)), x = RX(i), cx = x + RL / 2, dessin = entre(p, a + .1, a + .36); g.avec({ o: Math.min(1, q * 1.5), y: (1 - q) * 40 }, () => { g.carte(x, RY, RL, 270, { r: 32 }); g.avec({ e: 1.14, cx, cy: RY + 92 }, () => [bocal, page, cinq][i](g, cx, RY + 90, dessin)); m.forEach((s, j) => milieu(g, s, cx, RY + 206 + j * 34, { t: 27, gras: true, c: C.encre })); }); });
}

export const entrainement = {
  titre: 'Comment nous avons entraîné le modèle, en cinq étapes', vivant: true,
  images: ['stade_bouton', 'stade_fleur', 'stade_vert', 'stade_mure', 'dessus_saine'],
  etapes: [
    { t: 0, phrase: 'Notre travail en cinq étapes, comme une tomate : du bouton au fruit mûr.' },
    { t: 5.5, phrase: 'Nous nettoyons les photos. Toutes les photos d’une même feuille vont dans la même part.' },
    { t: 5.5, phrase: '5 réseaux, 5 essais chacun. La graine, un tirage au sort de départ, change à chaque essai.' },
    { t: 5.5, phrase: 'Nous comparons les réseaux sur les photos de validation. Aucun n’est encore noté sur le test.' },
    { t: 5.5, phrase: 'Nous corrigeons la confiance, nous fixons le seuil et nous allégeons le fichier.' },
    { t: 5.5, phrase: 'Tout est figé : le modèle ne change plus. Nous faisons les tests une seule fois.' },
    { t: 9, phrase: 'Trois règles rendent nos résultats crédibles. Nous donnons la moyenne, pas le meilleur essai.' },
  ],
  dessiner(g, k, p) { if (k < 6) etape(g, k, p); else regles(g, p); },
};
