// Compression JPEG : un vrai bloc de 8 × 8 pixels devient 64 nombres, 5 sont gardés, le bloc est refait ; puis la taille du fichier et les vraies réponses.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, lisse, mele, teinte, signee, pc, fr, gris } from '../dessin.js';

const J = V.jpeg, N = 8, CC = 48, GX = 8, DX = 508, GY = 56, VIDE = 'rgba(16,38,26,.07)';             // deux grilles de 8 × 8 et, au milieu, une colonne de 116
const E = J.entree.flat(), F = J.dct.flat(), T = J.table.flat(), Q = J.quantifie.flat(), R = J.rendu.flat(), S = J.sortie.flat(), lig = (n) => Math.floor(n / N), diag = (n) => (lig(n) + n % N) / 14;
const mot = (g, s, x, y, o = 1, a = 'gauche') => g.texte(s, x, y, { t: 25, gras: true, c: C.sauge, o, a }), force = (v) => signee(Math.sign(v) * Math.sqrt(Math.min(1, Math.abs(v) / 301))), papier = (v) => teinte('#fbfdfb', '#a9b9ae', v / 255);
/** Le motif (u, v) de la DCT : une onde verticale fois une onde horizontale, de −1 à 1. */
const motif = (n) => Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => Math.cos((2 * i + 1) * lig(n) * Math.PI / 16) * Math.cos((2 * j + 1) * (n % N) * Math.PI / 16)));
const EXEMPLES = [0, 1, 8, 63], GARDES = Q.map((v, n) => [v, n]).filter(([v]) => v).map(([, n]) => n).sort((a, b) => diag(a) - diag(b)), MOTIFS = new Map([...EXEMPLES, ...GARDES].map((n) => [n, motif(n)]));
/** Le bloc refait avec les m premiers motifs gardés (la DCT inverse, puis + 128). */
const SOMMES = GARDES.reduce((l, n) => { const e = (n < N ? Math.SQRT1_2 : 1) * (n % N ? 1 : Math.SQRT1_2) / 4 * R[n], m = MOTIFS.get(n).flat(); l.push(l[l.length - 1].map((v, k) => v + e * m[k])); return l; }, [E.map(() => 128)]);
const ECART = E.reduce((s, v, n) => s + Math.abs(v - S[n]), 0) / 64;

function agrandir(g, p, debut, grille = true) {
  const e = debut ? 0 : doux(entre(p, .02, .34)), l = mele(472, 400, e), x = mele(214, 8, e), y = mele(14, 60, e), u = l / 224, [i, j] = J.origine, q = debut ? 0 : doux(entre(p, .34, .86)), px = x + j * u, py = y + i * u, pc_ = N * u, k = g.c; g.photo('deg_reference', x, y, l, l);
  mot(g, 'Notre feuille', 12, 42, e); k.save(); k.lineWidth = 3.5; k.strokeStyle = C.fleur; k.shadowColor = 'rgba(6,23,14,.55)'; k.shadowBlur = 7 * g.e; k.beginPath(); k.roundRect(px - 4, py - 4, pc_ + 8, pc_ + 8, 5); k.stroke(); k.restore(); if (q <= 0) return;
  const c = mele(u, 50, q), X = mele(px, 492, q), Y = mele(py, 60, q); g.trait(px + pc_ + 4, py - 4, X, Y + 6, { c: C.fleur, e: 2.5, o: q * .8 }); g.trait(px + pc_ + 4, py + pc_ + 4, X, Y + c * N - 6, { c: C.fleur, e: 2.5, o: q * .8 });
  mot(g, '8 × 8 pixels, luminosité', 496, 42, lisse(.6, 1, q)); if (!grille) return; g.grille(J.entree, X, Y, c, { texte: null }); g.grille(J.entree, X, Y, c, { o: lisse(.45, .75, q) });
}

/** Un motif dessiné avec sa vraie formule, dans un petit carreau. */
function tuile(g, n, x, y, t, o = 1, e = 1, actif = false) {
  g.avec({ o, e, cx: x + t / 2, cy: y + t / 2 }, () => { const k = g.c; g.dans(x, y, t, t, 11, () => g.mosaique(MOTIFS.get(n), x, y, t / N, (v) => gris(134 + v * 112))); k.save(); k.lineWidth = actif ? 4 : 2; k.strokeStyle = actif ? C.fleur : 'rgba(16,38,26,.30)'; k.beginPath(); k.roundRect(x, y, t, t, 11); k.stroke(); k.restore(); });
}
const cadre = (g, x, y, o = 1, c = C.fleur) => { if (o <= 0) return; const k = g.c; k.save(); k.globalAlpha *= o; k.lineWidth = 4; k.strokeStyle = c; k.beginPath(); k.roundRect(x + 1, y + 1, CC - 2, CC - 2, 10); k.stroke(); k.restore(); };
const ou = (X, n) => [X + (n % N) * CC, GY + lig(n) * CC];

/** La recette : quatre motifs en exemple avec leur nombre, puis les 64 nombres. */
function recette(g, p) {
  const e = doux(entre(p, 0, .11)), o = entre(p, .10, .16); g.avec({ o: 1 - entre(p, 0, .06) }, () => agrandir(g, 1, false, false)); g.grille(J.entree, mele(492, GX, e), mele(60, GY, e), mele(50, CC, e), {});
  mot(g, 'Bloc de pixels', GX + 4, 42, o); mot(g, 'Motifs', 450, 42, o, 'centre'); mot(g, 'Force de chaque motif', DX + 4, 42, o);
  F.forEach((v, n) => { const [x, y] = ou(DX, n), r = EXEMPLES.indexOf(n), a = r >= 0 ? .24 + r * .09 : .56 + diag(n) * .24, q = entre(p, a, a + .08); if (q < 1) g.pixel(x, y, CC, { fond: VIDE, o }); if (q > 0) g.pixel(x, y, CC, { fond: force(v), v: fr(v), o: Math.min(1, q * 2), e: vif(q) }); });
  EXEMPLES.forEach((n, r) => { const a = .16 + r * .09, q = entre(p, a, a + .08), y = GY + 1 + r * 97, [x1, y1] = ou(DX, n); if (q <= 0) return; tuile(g, n, 416, y, 68, Math.min(1, q * 2), vif(q), true); g.texte(fr(F[n]), 450, y + 90, { t: 22, gras: true, a: 'centre', c: F[n] < 0 ? C.brique : C.limbe, o: entre(p, a + .07, a + .11) }); cadre(g, x1, y1, entre(p, a + .07, a + .10)); });
  g.texte('On enlève 128 à chaque pixel. Un nombre négatif veut dire : motif inversé.', 450, 476, { t: 25, a: 'centre', o: entre(p, .14, .20) });
}

/** De case en case : trois divisions lentes, puis les autres. */
function avance(p, debut, lentes, fin) {
  let a = debut; for (let i = 0; i < lentes.length; i++) { if (p < lentes[i]) return [i, entre(p, a, lentes[i]), true]; a = lentes[i]; }
  const n = 64 - lentes.length, x = entre(p, a, fin) * n; if (x >= n) return [63, 1, false]; const i = Math.floor(x); return [i + lentes.length, x - i, false];
}
const deux = (v) => fr(v, 2).replace(/,?0+$/, '') || '0', gardee = (g, x, y, n, v, o = 1, e = 1) => (Q[n] ? g.pixel(x, y, CC, { fond: signee(Q[n] < 0 ? -.86 : .86), v: fr(v), o, e }) : g.pixel(x, y, CC, { fond: 'rgba(16,38,26,.05)', v: '0', encre: 'rgba(74,99,84,.62)', o, e }));
/** La division par la table, puis l'arrondi : presque tout devient 0. */
function quantifier(g, p) {
  const e = doux(entre(p, 0, .12)), [i, q, long] = avance(p, .20, [.32, .47, .57], .84), t0 = long ? .66 : .3, pret = lisse(t0, long ? t0 + .14 : 1, q), fin = entre(p, .85, .90), o = entre(p, .10, .17), X = mele(DX, GX, e);
  g.avec({ o: 1 - entre(p, 0, .07) }, () => { g.grille(J.entree, GX, GY, CC, {}); mot(g, 'Bloc de pixels', GX + 4, 42); mot(g, 'Motifs', 450, 42, 1, 'centre'); mot(g, 'Force de chaque motif', DX + 4, 42); EXEMPLES.forEach((n, r) => { const y = GY + 1 + r * 97, [x1, y1] = ou(DX, n); tuile(g, n, 416, y, 68, 1, 1, true); g.texte(fr(F[n]), 450, y + 90, { t: 22, gras: true, a: 'centre', c: F[n] < 0 ? C.brique : C.limbe }); cadre(g, x1, y1); }); g.texte('On enlève 128 à chaque pixel. Un nombre négatif veut dire : motif inversé.', 450, 476, { t: 25, a: 'centre' }); });
  mot(g, 'Force de chaque motif', GX + 4, 42, o); mot(g, 'Table de la qualité 10', DX + 4, 42, o * (1 - entre(p, .82, .85))); mot(g, 'Divisé, puis arrondi', DX + 4, 42, fin);
  const gauche = () => g.grille(J.dct, X, GY, CC, { couleur: force, opacite: (a, b) => (Q[a * N + b] ? 1 : 1 - .72 * fin) }), droite = () => T.forEach((v, n) => { const [x, y] = ou(DX, n), a = .09 + diag(n) * .05, w = n < i ? 1 : n === i ? pret : 0, s = entre(p, a, a + .06); if (w < 1 && s > 0) g.pixel(x, y, CC, { fond: papier(v), v: fr(v), o: Math.min(1, s * 2) * (1 - w), e: vif(s) }); if (w > 0) gardee(g, x, y, n, Q[n], w); });
  gauche(); droite(); const h = Math.max(0, i - 1), m = i ? doux(entre(q, 0, long ? .2 : .5)) : 1, cx = mele(h % N, i % N, m) * CC, cy = mele(lig(h), lig(i), m) * CC, w = entre(p, .18, .21) * (1 - fin); g.loupe(GX + cx - 2, GY + cy - 2, CC + 4, CC + 4, gauche, { o: w, zoom: 1.08 }); g.loupe(DX + cx - 2, GY + cy - 2, CC + 4, CC + 4, droite, { o: w, zoom: 1.08 });
  const z = vif(entre(p, .12, .20)); g.avec({ e: z, cx: 450, cy: 220 }, () => g.goutte(450, 220, 42, { v: '÷', t: 48 })); g.texte('puis on', 450, 306, { t: 23, a: 'centre', c: C.sauge, o }); g.texte('arrondit', 450, 334, { t: 23, a: 'centre', c: C.sauge, o });
  // le calcul de la case en cours
  const v = F[i] / T[i], exact = Math.abs(v * 100 - Math.round(v * 100)) < 1e-9, nul = !exact && fr(v, 2) === '0,00', s = (d) => (long ? entre(q, d, d + .12) : 1), entier = Number.isInteger(v);
  g.calcul([{ s: `${fr(F[i])} ÷ ${T[i]}`, o: s(.10) }, entier || nul ? null : { s: `  ${exact ? '=' : '≈'}  ${deux(v)}`, o: s(.34) }, { s: `  ${entier ? '=' : '≈'}  `, o: s(.58) }, { s: fr(Q[i]), gras: true, c: Q[i] > 0 ? C.limbe : Q[i] ? C.brique : C.encre, o: s(.58) }], 450, 478, { t: 31, o: w });
  g.calcul(['64 nombres au départ, ', { s: `${J.non_nuls} gardés`, gras: true, c: C.limbe }, '. Tous les autres valent 0.'], 450, 476, { t: 26, o: entre(p, .88, .92) });
}

/** Le retour : chaque nombre gardé retrouve sa force et ajoute son motif au bloc. */
function refaire(g, p) {
  const e = doux(entre(p, 0, .10)), X = mele(DX, GX, e), o = entre(p, .08, .13), pas = .118, deb = .13, tour = (r) => entre(p, deb + r * pas, deb + (r + 1) * pas), y5 = (r) => GY + r * 80;
  g.avec({ o: 1 - entre(p, 0, .06) }, () => { g.grille(J.dct, GX, GY, CC, { couleur: force, opacite: (a, b) => (Q[a * N + b] ? 1 : .28) }); mot(g, 'Force de chaque motif', GX + 4, 42); mot(g, 'Divisé, puis arrondi', DX + 4, 42); g.goutte(450, 220, 42, { v: '÷', t: 48 }); g.texte('puis on', 450, 306, { t: 23, a: 'centre', c: C.sauge }); g.texte('arrondit', 450, 334, { t: 23, a: 'centre', c: C.sauge }); g.calcul(['64 nombres au départ, ', { s: `${J.non_nuls} gardés`, gras: true, c: C.limbe }, '. Tous les autres valent 0.'], 450, 476, { t: 26 }); });
  const change = (n) => entre(p, .80 + diag(n) * .07, .86 + diag(n) * .07), avant = entre(p, .79, .84); mot(g, 'Nombres gardés', GX + 4, 42, o * (1 - avant)); mot(g, 'Bloc de départ', GX + 4, 42, entre(p, .84, .89)); mot(g, 'Motifs', 450, 42, o, 'centre'); mot(g, 'Bloc refait', DX + 4, 42, o);
  // à droite, le bloc grandit motif après motif
  let m = 0, w = 0; GARDES.forEach((_, r) => { const q = tour(r); if (q > 0) { m = r; w = doux(entre(q, .5, .95)); } }); const lu = entre(p, .73, .79); S.forEach((v, n) => { const [x, y] = ou(DX, n), t = mele(SOMMES[m][n], SOMMES[m + 1][n], w), f = gris(t); g.pixel(x, y, CC, { fond: f, o }); if (lu > 0) g.texte(fr(v), x + CC / 2, y + CC / 2 + 7, { t: Math.min(CC * .44, CC * 1.45 / 3), gras: true, a: 'centre', c: v > 141 ? C.encre : C.blanc, o: lu }); });
  for (let n = 0; n < 64; n++) { const [x, y] = [X + (n % N) * CC, GY + lig(n) * CC], r = GARDES.indexOf(n), c = change(n), f = r >= 0 && tour(r) > .42; if (c < 1) gardee(g, x, y, n, f ? R[n] : Q[n], 1 - lisse(.2, .6, c), f ? mele(.8, 1, vif(entre(tour(r), .42, .8))) : 1); if (c > 0) g.pixel(x, y, CC, { fond: gris(E[n]), v: fr(E[n]), o: Math.min(1, c * 2), e: vif(c) }); }
  GARDES.forEach((n, r) => {
    const q = tour(r); if (q <= 0) return; const [x, y] = ou(GX, n), vu = q < 1 || r === GARDES.length - 1 ? 1 - entre(p, .74, .765) : 0, actif = q < 1; tuile(g, n, 418, y5(r), 64, entre(q, .30, .45), vif(entre(q, .30, .62)), actif); if (actif) cadre(g, x, y, entre(q, 0, .10));
    g.calcul([`${fr(Q[n])} × ${T[n]}`, { s: '  =  ', o: entre(q, .22, .34) }, { s: fr(R[n]), gras: true, c: R[n] < 0 ? C.brique : C.limbe, o: entre(q, .30, .42) }], 450, 478, { t: 31, o: vu * entre(q, 0, .10) * (r < GARDES.length - 1 ? 1 - entre(q, .93, 1) : 1) });
  });
  g.texte('On additionne les 5 motifs, puis on rajoute 128.', 450, 476, { t: 25, a: 'centre', o: entre(p, .765, .79) * (1 - entre(p, .86, .885)) });
  g.calcul(['Écart moyen entre les deux blocs : ', { s: `environ ${fr(ECART)}`, gras: true, c: C.limbe }, ', sur une échelle de 0 à 255.'], 450, 476, { t: 25, o: entre(p, .88, .93) });
}

/** Toute la photo : l'eau passe, et la barre du fichier se vide. Les deux barres sont à la même échelle. */
function fichier(g, p) {
  const e = doux(entre(p, .05, .16)), o = entre(p, .05, .13), l = 310, q = entre(p, .30, .82), b = doux(entre(p, .10, .30)), v = doux(entre(p, .46, .84)), fois = J.octets_bruts / J.octets_10, z = entre(p, .84, .90);
  mot(g, 'Photo de départ', 12, 34, o); mot(g, 'JPEG, qualité 10', 586, 34, entre(p, .52, .62)); g.photo('deg_reference', 8, 46, l, l, { o }); g.passer('deg_reference', 'deg_jpeg_10', mele(300, 582, e), 46, l, l, q, { o });
  g.fleche(340, 88, 560, 88, { p: doux(entre(p, .24, .40)), e: 5 }); g.avec({ o: z, y: (1 - doux(z)) * 16 }, () => { g.texte('environ', 450, 160, { t: 25, a: 'centre', c: C.sauge }); g.texte(fr(fois), 450, 246, { t: 96, gras: true, a: 'centre', c: C.limbe }); g.texte('fois moins', 450, 288, { t: 27, gras: true, a: 'centre' }); g.texte(`${fr(J.octets_bruts)} ÷ ${fr(J.octets_10)}`, 450, 330, { t: 23, a: 'centre', c: C.sauge }); });
  g.calcul(['Sans compression : 224 × 224 × 3 = ', { s: `${fr(J.octets_bruts)} octets`, gras: true }], 12, 392, { t: 24, a: 'gauche', o }); g.jauge(8, 402, 884, 20, b, { o }); g.calcul(['En JPEG, qualité 10 : ', { s: `${fr(J.octets_10)} octets`, gras: true, c: C.limbe, o: entre(p, .78, .86) }], 12, 456, { t: 24, a: 'gauche', o: entre(p, .34, .44) });
  g.jauge(8, 466, 884, 20, mele(1, J.octets_10 / J.octets_bruts, v), { o: entre(p, .34, .44) });
}

const NIVEAUX = [['reference', 'Original'], ['jpeg_75', 'Qualité 75'], ['jpeg_50', 'Qualité 50'], ['jpeg_30', 'Qualité 30'], ['jpeg_20', 'Qualité 20'], ['jpeg_10', 'Qualité 10']];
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

export const jpeg = {
  titre: 'La compression JPEG, sur un bloc de 8 × 8 pixels', vivant: true,
  images: ['deg_reference', 'deg_jpeg_75', 'deg_jpeg_50', 'deg_jpeg_30', 'deg_jpeg_20', 'deg_jpeg_10'],
  etapes: [
    { t: 0, phrase: 'Une photo envoyée par un téléphone est compressée, souvent en JPEG. Regardons 8 × 8 pixels.' },
    { t: 5, phrase: 'Voici sa luminosité : 64 nombres. Les couleurs suivent les mêmes étapes, avec moins de détails.' },
    { t: 11, phrase: 'La DCT décrit le bloc comme une recette : la force de 64 motifs, du plus lisse au plus fin.' },
    { t: 15, phrase: 'On divise chaque nombre par celui de la table, puis on arrondit. Les petits deviennent 0.' },
    { t: 14, phrase: 'Avec 5 motifs, on refait le bloc. Il est proche du départ, mais plus lisse.' },
    { t: 9, phrase: 'Bloc par bloc, toute la photo est compressée. Le fichier est très petit, mais des détails sont perdus.' },
    { t: 9, phrase: 'À la qualité 10, notre modèle se trompe : septoriose. Et il est très sûr de lui.' },
  ],
  dessiner(g, k, p) {
    if (k <= 1) return agrandir(g, p, !k);
    if (k === 2) return recette(g, p);
    if (k === 3) return quantifier(g, p);
    if (k === 4) return refaire(g, p);
    if (k === 5) { g.avec({ o: 1 - entre(p, 0, .06) }, () => refaire(g, 1)); return fichier(g, p); }
    g.avec({ o: 1 - entre(p, 0, .07) }, () => fichier(g, 1)); reponses(g, p, NIVEAUX);
  },
};
