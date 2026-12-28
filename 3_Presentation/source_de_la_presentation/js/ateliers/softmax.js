// Du score à la réponse : cinq scores bruts, softmax, température, seuil ; puis une photo que le modèle refuse de juger.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, lisse, mele, borne, fr, pc } from '../dessin.js';

const { scores: S, sans, avec, exp_sans: E1, exp_avec: E2 } = V.softmax, T = +V.temperature.toFixed(3), A = 0, B = 4, somme = (t) => t.reduce((a, b) => a + b, 0);     // A : alternariose, B : septoriose, les deux qui comptent
const RY = (i) => 106 + i * 83.5, TX = 566, TL = 222, TH = 30, LONG = 322, VX = 890, PH = { x: 14, y: 66, l: 372 }, PP = { x: 14, y: 14, l: 104 }, PR = { x: 35, y: 14, l: 330 };          // les rangées ; la photo en grand, en petit, avec la réponse
const SC = (v) => TX + (v + 25) / 33 * TL, zero = SC(0), HAUT = 42;
const titre = (g, s, x, y, o = 1) => g.texte(s, x, y, { t: 25, gras: true, c: C.sauge, o });
const poser = (a, b, e) => [mele(a.x, b.x, e), mele(a.y, b.y, e), mele(a.l, b.l, e)];
const nom = (g, i, o = 1) => g.texte(V.classes[i].nom, 408, RY(i) + 8, { t: 23.5, gras: false, o });
const valeur = (g, s, i, o = 1, c = C.encre, t = 27) => g.texte(s, VX, RY(i) + 9, { t, gras: true, a: 'droite', c, o });
const presque = (v) => (v < .0005 ? '≈ 0 %' : pc(v, 1));

/** L'échelle des scores : négatif à gauche de 0, positif à droite. */
function echelle(g, o) { if (o <= .003) return; g.trait(zero, 62, zero, 468, { o, c: 'rgba(16,38,26,.38)', e: 2.5 }); g.texte('0', zero, HAUT + 4, { t: 23, c: C.sauge, a: 'centre', o }); g.texte('négatif', zero - 24, HAUT + 4, { t: 23, c: C.brique, a: 'droite', o }); g.texte('positif', zero + 24, HAUT + 4, { t: 23, c: C.limbe, o }); }
const score = (g, i, o = 1) => { const v = S[i], x = SC(v), y = RY(i); g.trait(TX, y, TX + TL, y, { o: o * .9 }); g.trait(zero, y, x, y, { c: v < 0 ? C.tomate : C.eau, e: 6, o }); g.perle(x, y, 14, { fond: v < 0 ? C.tomate : C.eau, o }); };
const tube = (g, i, v, o = 1) => g.jauge(TX, RY(i) - TH / 2, TL, TH, v, { o });

/** Le tableau des calculs : une page, des lignes qui s'écrivent l'une après l'autre. l : [morceaux ou titre, début, fin]. */
function page(g, lignes, p, o = 1) {
  if (o <= .003) return; g.avec({ o }, () => { g.carte(14, 134, 372, 354); let y = 134 + 38; lignes.forEach(([m, a]) => { const q = entre(p, a, a + .06); if (typeof m === 'string') { g.texte(m, 36, y, { t: 23, c: C.sauge, o: q }); y += 33; } else if (!m) { g.trait(36, y - 14, 364, y - 14, { o: q }); y += 16; } else { g.calcul(m.map((s, j) => (j === m.length - 1 ? { s, gras: true, c: C.limbe, o: entre(p, a + .04, a + .09) } : s)), 36, y, { t: 24.5, a: 'gauche', o: q }); y += 35; } }); });
}
const [a1, b1] = [E1[A], E1[B]], [a2, b2] = [E2[A], E2[B]], t1 = somme(E1), t2 = somme(E2), k1 = 3, k2 = 2, x4 = (v) => fr(v / T, 4);
const LIGNES1 = [['Exponentielle : toujours positive', .16], [[`exp(${fr(S[A], 2)}) ≈ `, fr(a1, k1)], .20], [[`exp(${fr(S[B], 2)}) ≈ `, fr(b1, k1)], .28], [null, .42], ['Total (les autres : presque 0)', .42], [[`${fr(a1, k1)} + ${fr(b1, k1)} ≈ `, fr(t1, k1)], .46], [null, .60], ['On divise par le total', .60], [[`${fr(a1, k1)} ÷ ${fr(t1, k1)} ≈ `, pc(sans[A], 1)], .64], [[`${fr(b1, k1)} ÷ ${fr(t1, k1)} ≈ `, pc(sans[B], 1)], .72]];
const LIGNES2 = [['D’abord, la température', .10], [[`${fr(S[A], 2)} ÷ ${fr(T, 3)} ≈ `, x4(S[A])], .14], [[`${fr(S[B], 2)} ÷ ${fr(T, 3)} ≈ `, x4(S[B])], .21], [null, .28], ['Puis softmax, comme avant', .28], [[`exp(${x4(S[A])}) ≈ `, fr(a2, k2)], .32], [[`exp(${x4(S[B])}) ≈ `, fr(b2, k2)], .39], [[`${fr(a2, k2)} + ${fr(b2, k2)} ≈ `, fr(t2, k2)], .46], [[`${fr(a2, k2)} ÷ ${fr(t2, k2)} ≈ `, pc(avec[A], 1)], .56], [[`${fr(b2, k2)} ÷ ${fr(t2, k2)} ≈ `, pc(avec[B], 1)], .64]];
const enTete = (g, a, b, o, dy = 0) => g.avec({ o, y: dy }, () => { g.texte(a, 138, 60, { t: 33, gras: true, c: C.limbe }); g.texte(b, 138, 94, { t: 23, c: C.sauge }); });
const colonne = (g, s, o = 1) => titre(g, s, TX, HAUT + 4, o);

/** Le seuil : une ligne d'ambre qui traverse les tubes. */
function seuil(g, q, o = 1) { if (q <= 0) return; const x = TX + TL * V.seuil; g.trait(x, 66, x, mele(66, 470, doux(q)), { c: C.fleur, e: 4, o }); g.etiquette(`seuil : ${pc(V.seuil, 1)}`, x, 44, { t: 24, fond: C.fleur, c: C.encre, o: o * lisse(0, .3, q) }); }
/** La page de la réponse, sous la photo. */
function reponse(g, o, titre1, mots, couleur) { g.avec({ o, y: (1 - o) * 18 }, () => { g.carte(14, 366, 372, 120); g.texte(titre1, 38, 408, { t: 23, c: C.sauge }); g.texte(mots, 38, 454, { t: 36, gras: true, c: couleur }); }); }

function refus(g, p) {
  const s = 1 - lisse(0, .08, p), R = V.refus, e = doux(entre(p, .06, .28)), l0 = 404, L = 486, tx = mele(TX, l0, e), tl = mele(TL, L, e), ty = mele(RY(B), 92, e), th = mele(TH, 38, e), vq = doux(entre(p, .18, .40)), v = mele(avec[B], R.confiance, vq), xs = tx + tl * V.seuil;
  for (let i = 0; i < 4; i++) { nom(g, i, s); tube(g, i, avec[i], s); valeur(g, presque(avec[i]), i, s, sans[i] > .001 ? C.encre : C.sauge); } if (s > 0) { seuil(g, 1, s); reponse(g, s, 'Réponse de l’application', 'Septoriose', C.limbe); g.signe(true, 340, 428, 48, { o: s }); g.signe(true, TX + TL * avec[B] - 24, RY(B) - 40, 28, { o: s }); }
  // la photo refusée, puis l'eau trouble
  const { x, y, l } = PR, change = entre(p, .02, .30), couvre = entre(p, .62, .82); if (change < 1) g.passer('photo_hesite', 'photo_incertaine', x, y, l, l, change); else g.trouble('photo_incertaine', x, y, l, l, couvre);
  // la meilleure confiance, sur toute la longueur
  g.texte('Septoriose', mele(408, 404, e), mele(RY(B) + 8, 58, e), { t: mele(23.5, 26, e), gras: e > .5 }); g.jauge(tx, ty - th / 2 + 6 * e, tl, th, v, { c: v < V.seuil ? C.fleur : null }); g.texte(pc(vq < .5 ? avec[B] : R.confiance, 1), VX, mele(RY(B) + 9, 58, e), { t: mele(27, 34, e), gras: true, a: 'droite' });
  const q = lisse(.28, .36, p); g.trait(xs, 72, xs, 124, { c: C.encre, e: 4, o: q });
  // de près : de 31 % à 33 %
  const z = doux(entre(p, .38, .56)), m0 = .31, m1 = .33, M = (n) => l0 + (n - m0) / (m1 - m0) * L, by = 172, bh = 74; if (z > 0) {
    const a = tx + tl * m0, b = tx + tl * m1; g.trait(a, 120, mele(a, l0 + 10, z), mele(120, by, z), { c: 'rgba(16,38,26,.35)', o: z }); g.trait(b, 120, mele(b, l0 + L - 10, z), mele(120, by, z), { c: 'rgba(16,38,26,.35)', o: z });
    g.avec({ o: z }, () => { const w = M(R.confiance) - l0, k = g.c; g.dans(l0, by, L, bh, 18, () => { k.fillStyle = C.pale; k.fillRect(l0, by, L, bh); const d = k.createLinearGradient(l0, 0, l0 + w, 0); d.addColorStop(0, '#e9ad10'); d.addColorStop(1, '#f9d873'); k.fillStyle = d; const f = l0 + w * z, T_ = g.temps; k.beginPath(); k.moveTo(l0, by); for (let j = 0; j <= 14; j++) k.lineTo(f + Math.sin(j * .55 + T_ * 1.5) * 2.6 - Math.abs(j / 7 - 1) * 2, by + bh * j / 14); k.lineTo(l0, by + bh); k.closePath(); k.fill(); });
      g.texte(pc(R.confiance, 1), M(R.confiance) - 14, by + 47, { t: 30, gras: true, a: 'droite' }); g.trait(M(V.seuil), by - 8, M(V.seuil), by + bh + 8, { c: C.encre, e: 4 }); g.texte(pc(V.seuil, 1), M(V.seuil) + 14, by + 47, { t: 30, gras: true }); g.texte('31 %', l0, by + bh + 32, { t: 23, c: C.sauge }); g.texte('33 %', l0 + L, by + bh + 32, { t: 23, c: C.sauge, a: 'droite' }); g.texte('seuil', M(V.seuil), by + bh + 32, { t: 23, c: C.sauge, a: 'centre' }); g.texte('confiance', M(R.confiance) - 14, by + bh + 32, { t: 23, c: C.sauge, a: 'droite' }); }); }
  // ce qui se serait passé sans le refus
  reponse(g, lisse(.74, .84, p), 'Réponse de l’application', 'Résultat incertain', C.encre); const o = lisse(.80, .88, p), y0 = 312; g.avec({ o, y: (1 - o) * 18 }, () => { g.carte(404, y0, 486, 174); g.texte('Ici, se taire est le bon choix.', 428, y0 + 44, { t: 24.5, gras: true, c: C.limbe }); g.trait(428, y0 + 64, 866, y0 + 64); [['Sa première idée', R.classe, false], ['La vraie maladie', R.vraie, true]].forEach(([a, b, ok], i) => { g.texte(a, 428, y0 + 102 + i * 42, { t: 24 }); g.texte(b, 636, y0 + 102 + i * 42, { t: 25, gras: true, c: ok ? C.limbe : C.brique }); g.signe(ok, 846, y0 + 94 + i * 42, 24, { p: entre(p, .84, .90) }); }); });
}

export const softmax = {
  titre: 'Des scores à la confiance : softmax, température et seuil', vivant: true,
  images: ['photo_hesite', 'photo_incertaine'],
  etapes: [
    { t: 0, phrase: 'Cette feuille fait hésiter notre réseau. Cinq tubes vides attendent sa réponse.' },
    { t: 6, phrase: 'Le réseau donne cinq scores bruts. Plus un score est grand, plus il croit à cet état.' },
    { t: 11, phrase: 'Softmax : l’exponentielle (exp) rend chaque score positif et grossit les plus grands. Puis on divise par le total.' },
    { t: 11, phrase: 'Température : on divise d’abord les scores par 1,509. L’ordre reste, la confiance est plus prudente.' },
    { t: 6, phrase: 'Seuil : 74,0 % est au-dessus de 32,4 %. L’application répond « septoriose ».' },
    { t: 10, phrase: 'Une photo très abîmée : 32,0 % est sous le seuil. L’application dit qu’elle ne sait pas.' },
  ],
  dessiner(g, k, p) {
    if (k === 5) return refus(g, p); const cinq = [0, 1, 2, 3, 4];
    // la photo : en grand, puis en petit pendant les calculs, puis avec la réponse
    const [x, y, l] = k < 2 ? poser(PH, PH, 0) : k === 2 ? poser(PH, PP, doux(entre(p, .02, .16))) : k === 3 ? poser(PP, PP, 0) : poser(PP, PR, doux(entre(p, .04, .30)));
    const photo = () => g.photo('photo_hesite', x, y, l, l, { r: mele(18, 24, entre(l, 104, 330)) });
    if (k < 2) {
      photo(); titre(g, 'Une photo de validation', 18, 46); cinq.forEach((i) => nom(g, i)); if (k === 0) { colonne(g, 'Sa réponse ?'); cinq.forEach((i) => g.jauge(TX, RY(i) - TH / 2, LONG, TH, 0)); return; }
      const v = lisse(.04, .16, p); colonne(g, 'Sa réponse ?', 1 - lisse(0, .08, p)); cinq.forEach((i) => g.jauge(TX, RY(i) - TH / 2, mele(LONG, TL, doux(entre(p, 0, .16))), TH, 0, { o: 1 - v })); echelle(g, lisse(.10, .20, p));
      cinq.forEach((i) => { const d = .18 + i * .10, q = doux(entre(p, d, d + .22)), X = SC(S[i]), Y = RY(i), o = lisse(.7, 1, q), neg = S[i] < 0; g.trait(TX, Y, TX + TL, Y, { o: v * .9 }); g.trait(zero, Y, mele(zero, X, vif(entre(p, d + .16, d + .30))), Y, { c: neg ? C.tomate : C.eau, e: 6, o: entre(p, d + .16, d + .18) });
        if (q > 0) g.perle(q < 1 && p < d + .16 ? mele(330, zero, entre(doux(entre(p, d, d + .16)), 0, 1)) : mele(zero, X, vif(entre(p, d + .16, d + .30))), mele(250, Y, doux(entre(p, d, d + .16))), 14, { fond: neg ? C.tomate : C.eau, o: entre(p, d, d + .03) }); valeur(g, fr(S[i], 2), i, lisse(d + .20, d + .28, p), neg ? C.brique : C.limbe); });
      return;
    }
    cinq.forEach((i) => nom(g, i));
    if (k === 2) {
      const s = 1 - lisse(.10, .20, p), ex = doux(entre(p, .24, .42)), o = lisse(.14, .22, p), d = lisse(.64, .72, p), c = lisse(.72, .80, p); titre(g, 'Une photo de validation', 18, 46, 1 - lisse(0, .06, p)); photo(); enTete(g, 'Softmax', 'du score au pourcentage', lisse(.12, .20, p)); echelle(g, s);
      cinq.forEach((i) => { const neg = S[i] < 0, f = i === B ? c : d; if (s > 0) score(g, i, s); tube(g, i, sans[i] * ex, o); valeur(g, fr(S[i], 2), i, 1 - lisse(.18, .24, p), neg ? C.brique : C.limbe); const u = lisse(.26, .34, p); valeur(g, sans[i] > .001 ? fr(E1[i], k1) : '≈ 0', i, u * (1 - lisse(0, .5, f)), C.encre, 24); valeur(g, presque(sans[i]), i, lisse(.5, 1, f), sans[i] > .001 ? C.encre : C.sauge); });
      colonne(g, 'Exponentielle', lisse(.20, .28, p) * (1 - lisse(.60, .66, p))); colonne(g, 'Confiance', lisse(.66, .74, p)); return page(g, LIGNES1, p, lisse(.12, .18, p));
    }
    if (k === 3) {
      photo(); const n = lisse(.04, .12, p); enTete(g, 'Softmax', 'du score au pourcentage', 1 - lisse(0, .06, p)); enTete(g, 'Température', 'une confiance plus juste', n); page(g, LIGNES1, 1, 1 - lisse(0, .07, p)); page(g, LIGNES2, p, lisse(.06, .13, p)); colonne(g, 'Confiance');
      cinq.forEach((i) => { const q = doux(entre(p, .70, .88)), fort = sans[i] > .001, v = mele(sans[i], avec[i], q); tube(g, i, v); valeur(g, presque(q < .5 ? sans[i] : avec[i]), i, 1, fort ? C.encre : C.sauge); if (fort) { const X = TX + TL * sans[i], o = lisse(.68, .74, p); g.trait(X, RY(i) - 22, X, RY(i) + 22, { c: C.encre, e: 3, o, tirets: [4, 6] }); g.texte(`avant : ${pc(sans[i], 1)}`, VX, RY(i) + 42, { t: 23, c: C.sauge, a: 'droite', o }); } }); return;
    }
    const s = 1 - lisse(0, .08, p), fin = lisse(.62, .74, p); page(g, LIGNES2, 1, s); enTete(g, 'Température', 'une confiance plus juste', s); photo(); colonne(g, 'Confiance', s);
    cinq.forEach((i) => { const fort = sans[i] > .001; tube(g, i, avec[i]); valeur(g, presque(avec[i]), i, 1, fort ? C.encre : C.sauge); if (fort && s > 0) { const X = TX + TL * sans[i]; g.trait(X, RY(i) - 22, X, RY(i) + 22, { c: C.encre, e: 3, o: s, tirets: [4, 6] }); g.texte(`avant : ${pc(sans[i], 1)}`, VX, RY(i) + 42, { t: 23, c: C.sauge, a: 'droite', o: s }); } });
    seuil(g, entre(p, .26, .50)); g.signe(true, TX + TL * avec[B] - 24, RY(B) - 40, 28, { p: entre(p, .54, .64) }); reponse(g, fin, 'Réponse de l’application', 'Septoriose', C.limbe); g.signe(true, 340, 428, 48, { p: entre(p, .72, .84) });
  },
};
