// Bruit gaussien : des nombres tirés au hasard sous une courbe en cloche, ajoutés à de vrais pixels, puis les vraies réponses du modèle.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, lisse, mele, borne, teinte, signee, pc, fr, gris } from '../dessin.js';

const B = V.bruit, N = 5, E = B.entree.flat(), T = B.tirage.flat(), R = B.sortie.flat(), S = B.sigma;
const GX = [30, 330, 630], GY = 246, CC = 48;                                                         // les trois grilles : pixels, tirages, résultat
const proche = (v) => Math.abs(v) <= S, signe = (v) => (v > 0 ? '+' : '') + fr(v), eau = (v) => signee(Math.sign(v) * (Math.abs(v) / 60) ** .7);
const mot = (g, s, x, y, o = 1) => g.texte(s, x, y, { t: 25, gras: true, c: C.sauge, o });

/** La feuille, puis un petit carré de pixels qui grandit jusqu'à devenir une grille de la même hauteur que la photo. */
function agrandir(g, p, debut, grille = true) {
  const e = debut ? 0 : doux(entre(p, .02, .34)), l = mele(472, 400, e), x = mele(214, 8, e), y = mele(14, 60, e), u = l / 224, [i, j] = B.origine, q = debut ? 0 : doux(entre(p, .34, .86)), px = x + j * u, py = y + i * u, pc_ = N * u, k = g.c; g.photo('deg_reference', x, y, l, l);
  mot(g, 'Notre feuille', 12, 42, e); k.save(); k.lineWidth = 3.5; k.strokeStyle = C.fleur; k.shadowColor = 'rgba(6,23,14,.55)'; k.shadowBlur = 7 * g.e; k.beginPath(); k.roundRect(px - 5, py - 5, pc_ + 10, pc_ + 10, 5); k.stroke(); k.restore(); if (q <= 0) return;
  const c = mele(u, 80, q), X = mele(px, 492, q), Y = mele(py, 60, q); g.trait(px + pc_ + 5, py - 5, X, Y + 6, { c: C.fleur, e: 2.5, o: q * .8 }); g.trait(px + pc_ + 5, py + pc_ + 5, X, Y + c * N - 6, { c: C.fleur, e: 2.5, o: q * .8 });
  mot(g, '5 × 5 pixels, couche verte', 496, 42, lisse(.6, 1, q)); if (!grille) return; g.grille(B.entree, X, Y, c, { texte: null }); g.grille(B.entree, X, Y, c, { o: lisse(.45, .75, q) });
}

const bx = (v) => 450 + v * 6, haut = (v) => 134 * Math.exp(-v * v / (2 * S * S)), BY = 176;
/** La cloche d'eau : la courbe normale d'écart-type 20. La partie sombre va de −20 à +20. */
function cloche(g, p) {
  const k = g.c, trace = entre(p, .06, .22), plein = doux(entre(p, .14, .32)), pts = []; for (let v = -66; v <= 66; v += 1.5) pts.push([bx(v), BY - haut(v)]);
  const a0 = k.globalAlpha; k.save(); k.beginPath(); k.moveTo(bx(-66), BY); pts.forEach((q) => k.lineTo(...q)); k.lineTo(bx(66), BY); k.closePath(); k.fillStyle = 'rgba(16,38,26,.05)'; k.globalAlpha *= entre(p, .06, .14); k.fill(); k.clip(); k.globalAlpha = a0 * lisse(0, .1, plein);
  const n = BY - 150 * plein, onde = (x) => n + Math.sin(x * .034 + g.temps * 1.5) * 2.6 + Math.sin(x * .071 - g.temps * 1.1) * 1.4;
  for (const [a, b, f] of [[-70, 70, ['#bfe6c8', '#8fcf9f']], [-S, S, ['#3f9d66', '#17613a']]]) { const d = k.createLinearGradient(0, BY - 134, 0, BY); d.addColorStop(0, f[0]); d.addColorStop(1, f[1]); k.fillStyle = d; k.beginPath(); k.moveTo(bx(a), BY); for (let x = bx(a); x <= bx(b); x += 6) k.lineTo(x, onde(x)); k.lineTo(bx(b), onde(bx(b))); k.lineTo(bx(b), BY); k.closePath(); k.fill(); }
  k.restore(); g.courbe(pts, { p: trace, c: C.limbe, e: 4 }); g.trait(bx(-68), BY, bx(68), BY, { c: C.encre, o: .55 * entre(p, .04, .12) });
  for (const v of [-60, -40, -20, 0, 20, 40, 60]) { g.trait(bx(v), BY, bx(v), BY + 6, { c: C.encre, o: .55 * entre(p, .04, .12) }); g.texte(signe(v), bx(v), BY + 25, { t: 20, gras: Math.abs(v) <= S, a: 'centre', c: Math.abs(v) <= S ? C.encre : C.sauge, o: entre(p, .06, .16) }); }
  const o = entre(p, .26, .34); g.texte('68 %', 450, 122, { t: 40, gras: true, a: 'centre', c: C.blanc, o }); g.texte('rare', bx(-49), 150, { t: 23, a: 'centre', c: C.sauge, o }); g.texte('rare', bx(49), 150, { t: 23, a: 'centre', c: C.sauge, o }); g.texte('souvent', 450, 154, { t: 23, a: 'centre', c: C.blanc, o });
  mot(g, 'Courbe en cloche', 30, 40, entre(p, .08, .18)); g.texte('niveau 20 (écart-type)', 30, 70, { t: 23, c: C.sauge, o: entre(p, .08, .18) });
}
/** Le moment où chaque goutte quitte la cloche et tombe dans sa case. */
const chute = (p, i) => entre(p, .34 + i * .0205, .34 + i * .0205 + .075);
function tirages(g, p) {
  const e = doux(entre(p, 0, .14)), c = mele(80, CC, e); g.avec({ o: 1 - entre(p, 0, .07) }, () => agrandir(g, 1, false, false));
  g.grille(B.entree, mele(492, GX[0], e), mele(60, GY, e), c, {}); const o = entre(p, .12, .2); mot(g, 'Pixels', GX[0] + 2, GY - 12, o); mot(g, 'Tirages au hasard', GX[1] + 2, GY - 12, o); cloche(g, p); const fin = T.filter((v, i) => proche(v) && chute(p, i) >= 1).length;
  for (let i = 0; i < 25; i++) g.pixel(GX[1] + (i % N) * CC, GY + Math.floor(i / N) * CC, CC, { fond: 'rgba(16,38,26,.07)', o });
  g.avec({ o, y: (1 - doux(entre(p, .12, .26))) * 24 }, () => { g.carte(GX[2], GY, 240, 240); g.texte('Entre −20 et +20', GX[2] + 120, GY + 50, { t: 25, gras: true, c: C.sauge, a: 'centre' }); g.texte(String(fin), GX[2] + 120, GY + 132, { t: 78, gras: true, c: C.limbe, a: 'centre' }); g.texte('tirages sur 25', GX[2] + 120, GY + 170, { t: 24, a: 'centre' }); g.calcul(['17 ÷ 25 = ', { s: '68 %', gras: true, c: C.limbe }], GX[2] + 120, GY + 211, { t: 25, o: entre(p, .92, .96) }); });
  // les tirages déjà tombés laissent une petite perle sous la courbe
  T.forEach((v, i) => { const q = chute(p, i), x = GX[1] + (i % N) * CC, y = GY + Math.floor(i / N) * CC; if (q >= 1) g.pixel(x, y, CC, { fond: eau(v), v: signe(v), e: mele(.7, 1, vif(entre(p, .34 + i * .0205 + .075, .34 + i * .0205 + .11))) }); });
  T.forEach((v, i) => { const q = chute(p, i), x = GX[1] + (i % N + .5) * CC, y = GY + (Math.floor(i / N) + .5) * CC; if (q > 0 && q < 1) { const X = mele(bx(v), x, lisse(0, 1, q)), Y = mele(BY - Math.min(20, haut(v) * .5), y, q * q); g.avec({ e: vif(entre(q, 0, .4)), cx: X, cy: Y }, () => g.goutte(X, Y, 20, { v: signe(v), t: 17, fond: v < 0 ? C.tomate : C.eau })); } });
}

/** Le calcul, case par case : la première lentement, puis les autres. */
const avance = (p) => { if (p < .26) return [0, entre(p, .07, .26)]; const x = Math.min(23.999, entre(p, .26, .93) * 24), i = Math.floor(x); return [i + 1, p >= .93 ? 1 : x - i]; };
function somme(g, p) {
  const [i, q] = avance(p), s = doux(entre(p, .04, .13)), a = Math.floor(i / N), b = i % N, i0 = Math.max(0, i - 1), m = i ? doux(entre(q, 0, .4)) : 1, col = mele(i0 % N, b, m), lig = mele(Math.floor(i0 / N), a, m), long = i === 0;
  if (s < 1) { g.avec({ o: 1 - entre(p, 0, .05) }, () => { cloche(g, 1); g.carte(GX[2], GY, 240, 240); g.texte('Entre −20 et +20', GX[2] + 120, GY + 50, { t: 25, gras: true, c: C.sauge, a: 'centre' }); g.texte('17', GX[2] + 120, GY + 132, { t: 78, gras: true, c: C.limbe, a: 'centre' }); g.texte('tirages sur 25', GX[2] + 120, GY + 170, { t: 24, a: 'centre' }); g.calcul(['17 ÷ 25 = ', { s: '68 %', gras: true, c: C.limbe }], GX[2] + 120, GY + 211, { t: 25 }); }); }
  mot(g, 'Pixels', GX[0] + 2, GY - 12); mot(g, 'Tirages au hasard', GX[1] + 2, GY - 12); mot(g, 'Pixels avec du bruit', GX[2] + 2, GY - 12, s); g.texte('+', 300, GY + 134, { t: 42, gras: true, a: 'centre', c: C.sauge, o: s }); g.texte('=', 600, GY + 134, { t: 42, gras: true, a: 'centre', c: C.sauge, o: s });
  const pixels = () => g.grille(B.entree, GX[0], GY, CC, {}), hasard = () => g.grille(B.tirage, GX[1], GY, CC, { couleur: eau, texte: signe }); pixels(); hasard(); const pret = lisse(long ? .72 : .45, long ? .86 : .75, q);
  for (let n = 0; n < 25; n++) { const x = GX[2] + (n % N) * CC, y = GY + Math.floor(n / N) * CC, o = n < i ? 1 : n === i ? pret : 0; if (o < 1) g.pixel(x, y, CC, { fond: 'rgba(16,38,26,.07)', o: s }); g.pixel(x, y, CC, { fond: gris(R[n]), v: fr(R[n]), o, e: n === i ? mele(.6, 1, vif(entre(q, long ? .72 : .45, 1))) : 1 }); }
  const o = entre(p, .06, .11); g.loupe(GX[0] + col * CC - 2, GY + lig * CC - 2, CC + 4, CC + 4, pixels, { o, zoom: 1.08 }); g.loupe(GX[1] + col * CC - 2, GY + lig * CC - 2, CC + 4, CC + 4, hasard, { o, zoom: 1.08 }); const k = g.c; k.save(); k.globalAlpha *= o; k.lineWidth = 3.4; k.strokeStyle = C.fleur; k.beginPath(); k.roundRect(GX[2] + col * CC, GY + lig * CC, CC, CC, 10); k.stroke(); k.restore();
  // au-dessus de chaque grille, le nombre qui sert maintenant
  g.avec({ o, y: (1 - s) * -24 }, () => {
    g.carte(30, 14, 840, 184); const w = 92, y = 34, v = T[i], q1 = long ? doux(entre(q, 0, .2)) : 1, q2 = long ? entre(q, .25, .5) : 1; g.pixel(150 - w / 2, y, w, { fond: gris(E[i]), v: fr(E[i]), t: 40, e: q1, o: q1 }); g.texte(v < 0 ? '−' : '+', 300, y + 62, { t: 48, gras: true, a: 'centre', c: v < 0 ? C.tomate : C.limbe, o: q2 });
    g.goutte(450, y + 54 - (1 - doux(q2)) * 30, 42, { v: fr(Math.abs(v)), t: 40, fond: v < 0 ? C.tomate : C.eau, o: q2 }); g.texte('=', 600, y + 62, { t: 48, gras: true, a: 'centre', c: C.sauge, o: long ? entre(q, .55, .7) : 1 }); g.pixel(750 - w / 2, y, w, { fond: gris(R[i]), v: fr(R[i]), t: 40, o: pret, e: long ? mele(.6, 1, vif(entre(q, .72, 1))) : 1 });
    g.texte('Le résultat doit rester entre 0 et 255. Ici, aucun pixel ne dépasse.', 450, 174, { t: 24, a: 'centre', c: C.sauge, o: entre(p, .22, .28) });
  });
}

const NIVEAUX = [['reference', 'Sans bruit'], ['bruit_5', 'Niveau 5'], ['bruit_10', 'Niveau 10'], ['bruit_15', 'Niveau 15'], ['bruit_20', 'Niveau 20'], ['bruit_30', 'Niveau 30']];
/** Deux photos côte à côte : à droite, l'eau passe et laisse la photo abîmée. */
function comparer(g, p, A, Z, nomA, nomZ) {
  const e = doux(entre(p, .02, .2)), l = 430; g.photo(A, 8, 54, l, l, { o: entre(p, .05, .14) }); mot(g, nomA, 12, 38, entre(p, .06, .16)); const o = entre(p, .05, .14), x = mele(300, 462, e); g.passer(A, Z, x, 54, l, l, entre(p, .22, .86), { o }); mot(g, nomZ, 466, 38, entre(p, .5, .62));
}
/** Les vraies réponses, de la photo intacte à la plus abîmée : un verre d'eau par photo, plein quand le modèle est sûr. */
function reponses(g, p, liste, vraie = 'alternariose') {
  const l = 139; liste.forEach(([n, nom], i) => {
    const a = .06 + i * .125, q = doux(entre(p, a, a + .16)), d = V.degradations[n], x = 8 + i * 149, bon = d.classe === vraie, m = x + l / 2, r = entre(p, a + .08, a + .22); if (q <= 0) return;
    g.avec({ o: Math.min(1, q * 1.5), y: (1 - q) * 30 }, () => {
      g.texte(nom, m, 36, { t: 25, gras: true, a: 'centre' }); g.photo('deg_' + n.replace('.', '_'), x, 52, l, l, { r: 20 }); g.verre(x, 208, l, 166, d.confiance * doux(r), { r: 22, c: bon ? (d.confiance < .7 ? C.fleur : C.eau) : C.tomate });
      g.texte(pc(d.confiance, 1), m, 412, { t: 32, gras: true, a: 'centre', c: bon ? C.encre : C.brique }); g.texte(d.classe, m, 440, { t: 23, a: 'centre', gras: !bon, c: bon ? C.sauge : C.brique });
      const z = vif(entre(p, a + .14, a + .26)), k = g.c; g.avec({ e: z, cx: x + l - 22, cy: 52 + l - 22 }, () => { k.save(); k.shadowColor = 'rgba(16,38,26,.35)'; k.shadowBlur = 8 * g.e; k.fillStyle = C.blanc; k.beginPath(); k.arc(x + l - 22, 52 + l - 22, 17, 0, 7); k.fill(); k.restore(); g.signe(bon, x + l - 22, 52 + l - 22, 21, { p: entre(p, a + .16, a + .26) }); });
    });
  });
  g.texte('Confiance du modèle livré, sur la même feuille (photo de validation).', 450, 482, { t: 23, c: C.sauge, a: 'centre', o: entre(p, .84, .92) });
}

export const bruit = {
  titre: 'Le bruit gaussien, pixel par pixel', vivant: true,
  images: ['deg_reference', 'deg_bruit_5', 'deg_bruit_10', 'deg_bruit_15', 'deg_bruit_20', 'deg_bruit_30'],
  etapes: [
    { t: 0, phrase: 'Avec peu de lumière, une photo a du grain : c’est le bruit. Ajoutons-en à notre feuille.' },
    { t: 5, phrase: 'Prenons le vert de chaque pixel : 0 = pas de vert, 255 = le plus de vert.' },
    { t: 11, phrase: 'Le bruit gaussien, ce sont des nombres au hasard : souvent proches de 0, rarement loin.' },
    { t: 16, phrase: 'À chaque pixel, on ajoute son nombre au hasard. Il devient plus clair ou plus sombre.' },
    { t: 7, phrase: 'Sur toute la photo, un grain apparaît. Les petites taches se voient moins bien.' },
    { t: 9, phrase: 'Au niveau 30, notre modèle se trompe : il répond septoriose au lieu d’alternariose.' },
  ],
  dessiner(g, k, p) {
    if (k <= 1) return agrandir(g, p, !k);
    if (k === 2) return tirages(g, p);
    if (k === 3) return somme(g, p);
    if (k === 4) { g.avec({ o: 1 - entre(p, 0, .08) }, () => somme(g, 1)); return comparer(g, p, 'deg_reference', 'deg_bruit_30', 'Photo de départ', 'Avec du bruit, niveau 30'); }
    g.avec({ o: 1 - entre(p, 0, .07) }, () => comparer(g, 1, 'deg_reference', 'deg_bruit_30', 'Photo de départ', 'Avec du bruit, niveau 30')); reponses(g, p, NIVEAUX);
  },
};
