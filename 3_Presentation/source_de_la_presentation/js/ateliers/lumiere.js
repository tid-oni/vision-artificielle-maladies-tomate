// Luminosité et contraste : chaque pixel multiplié par le même nombre, les valeurs bloquées à 255, les valeurs serrées autour de la moyenne, puis les vraies réponses.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, lisse, mele, borne, teinte, pc, fr, gris } from '../dessin.js';

const D = V.lumiere, N = 5, E = D.entree.flat(), M = D.moyenne, K = D.contraste, [BAS, HAUT] = D.niveaux, VIDE = 'rgba(16,38,26,.07)';
const GY = 60, A = { x: 14, c: 64 }, Z = { x: 566, c: 64 };                                           // la grille de départ et la grille d'arrivée
const mot = (g, s, x, y, o = 1) => g.texte(s, x, y, { t: 25, gras: true, c: C.sauge, o }), juste = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? fr(v) : fr(v, 1));
const BLOQUES = E.map((v) => v * HAUT > 255), NB = BLOQUES.filter(Boolean).length;                    // 10 pixels, 10 valeurs différentes au départ

function agrandir(g, p, debut, grille = true) {
  const e = debut ? 0 : doux(entre(p, .02, .34)), l = mele(472, 400, e), x = mele(214, 8, e), y = mele(14, 60, e), u = l / 224, [i, j] = D.origine, q = debut ? 0 : doux(entre(p, .34, .86)), px = x + j * u, py = y + i * u, pc_ = N * u, k = g.c; g.photo('deg_reference', x, y, l, l);
  mot(g, 'Notre feuille', 12, 42, e); k.save(); k.lineWidth = 3.5; k.strokeStyle = C.fleur; k.shadowColor = 'rgba(6,23,14,.55)'; k.shadowBlur = 7 * g.e; k.beginPath(); k.roundRect(px - 5, py - 5, pc_ + 10, pc_ + 10, 5); k.stroke(); k.restore(); if (q <= 0) return;
  const c = mele(u, 80, q), X = mele(px, 492, q), Y = mele(py, 60, q); g.trait(px + pc_ + 5, py - 5, X, Y + 6, { c: C.fleur, e: 2.5, o: q * .8 }); g.trait(px + pc_ + 5, py + pc_ + 5, X, Y + c * N - 6, { c: C.fleur, e: 2.5, o: q * .8 });
  mot(g, '5 × 5 pixels, en gris', 496, 42, lisse(.6, 1, q)); if (!grille) return; g.grille(D.entree, X, Y, c, { texte: null }); g.grille(D.entree, X, Y, c, { o: lisse(.45, .75, q) });
}

/** De case en case : les premières lentement (leurs fins sont données), puis les autres jusqu'à `fin`. */
function avance(p, debut, lentes, fin) {
  let a = debut; for (let i = 0; i < lentes.length; i++) { if (p < lentes[i]) return [i, entre(p, a, lentes[i]), true]; a = lentes[i]; }
  const n = 25 - lentes.length, x = entre(p, a, fin) * n; if (x >= n) return [24, 1, false]; const i = Math.floor(x); return [i + lentes.length, x - i, false];
}
/** Le calcul écrit pour un pixel : son carreau, le nombre, le produit, puis le nouveau carreau. */
function ligne(g, v, f, r, s = () => 1, pret = 1) {
  const x = v * f, trop = x > 255, T = { t: 34, gras: true, a: 'centre' }; g.pixel(112, 411, 68, { fond: gris(v), v: fr(v), t: 30 }); g.texte('× ' + fr(f, 1), 262, 457, { ...T, c: C.limbe, o: s(.14) }); g.texte('=  ' + juste(x), 424, 457, { ...T, o: s(.34) });
  g.texte(trop ? 'trop grand, bloqué à' : juste(x) === fr(Math.round(x)) ? 'nombre entier' : 'arrondi à', 618, 454, { t: 25, a: 'centre', gras: trop, c: trop ? C.brique : C.sauge, o: s(.5) }); g.pixel(754, 411, 68, { fond: gris(r), v: fr(r), t: 30, o: pret, contour: trop ? { c: C.fleur, e: 4 } : null });
}
/** Une multiplication, pixel par pixel. avant : la grille d'arrivée de l'étape précédente, qui s'efface. */
function produit(g, p, f, sortie, titre, lentes, fin, avant = null) {
  const R = sortie.flat(), e = avant ? 1 : doux(entre(p, 0, .09)), [i, q, long] = avance(p, .07, lentes, fin), a = Math.floor(i / N), b = i % N, h = Math.max(0, i - 1), m = i ? doux(entre(q, 0, long ? .2 : .4)) : 1, col = mele(h % N, b, m), lig = mele(Math.floor(h / N), a, m), haut = f > 1, o = avant ? 1 : entre(p, .05, .10), t0 = long ? .68 : .42;
  if (!avant) g.avec({ o: 1 - entre(p, 0, .06) }, () => agrandir(g, 1, false, false));
  const c = mele(80, A.c, e), pret = lisse(t0, t0 + .15, q), fait = (n) => (n < i ? 1 : n === i ? pret : 0), entree = () => g.grille(D.entree, mele(492, A.x, e), GY, c, {}); entree(); mot(g, 'Pixels de départ', A.x + 4, 42, o); mot(g, titre, Z.x + 4, 42, avant ? entre(p, .04, .09) : o); if (avant) mot(g, avant.titre, Z.x + 4, 42, 1 - entre(p, 0, .04));
  for (let n = 0; n < 25; n++) {
    const x = Z.x + (n % N) * Z.c, y = GY + Math.floor(n / N) * Z.c, w = fait(n); if (w < 1) g.pixel(x, y, Z.c, { fond: VIDE, o }); if (avant) g.pixel(x, y, Z.c, { fond: gris(avant.m.flat()[n]), v: fr(avant.m.flat()[n]), o: 1 - entre(p, 0, .06) });
    g.pixel(x, y, Z.c, { fond: gris(R[n]), v: fr(R[n]), o: w, e: n === i ? mele(.6, 1, vif(entre(q, t0, 1))) : 1, contour: haut && BLOQUES[n] ? { c: C.fleur, e: 4 } : null });
    if (haut && BLOQUES[n] && w > 0) g.pixel(A.x + (n % N) * A.c, y, A.c, { fond: gris(E[n]), v: fr(E[n]), o: w, contour: { c: C.fleur, e: 4 } });
  }
  // la goutte qui multiplie : la même pour tous les pixels
  const r = avant ? doux(entre(p, .02, .10)) : doux(entre(p, .04, .13)), z = avant ? 1 : r; g.fleche(346, 220, 384, 220, { p: z, e: 5 }); g.fleche(516, 220, 554, 220, { p: z, e: 5 });
  const vieux = avant && r < .5, ez = avant ? Math.abs(2 * r - 1) : vif(entre(p, .04, .13)); g.avec({ e: ez, cx: 450, cy: 224 }, () => g.goutte(450, 224, 58, { v: '× ' + fr(vieux ? BAS : f, 1), t: 34 })); g.texte('le même nombre', 450, 324, { t: 23, a: 'centre', c: C.sauge, o }); g.texte('pour chaque pixel', 450, 352, { t: 23, a: 'centre', c: C.sauge, o });
  const w = avant ? lisse(.05, .08, p) : lisse(.08, .11, p); g.loupe(A.x + col * A.c - 2, GY + lig * A.c - 2, A.c + 4, A.c + 4, entree, { o: w, zoom: 1.06 }); if (!pret || !haut) { const k = g.c; k.save(); k.globalAlpha *= w; k.lineWidth = 4; k.strokeStyle = haut ? C.limbe : C.fleur; k.beginPath(); k.roundRect(Z.x + col * Z.c + 2, GY + lig * Z.c + 2, Z.c - 4, Z.c - 4, 12); k.stroke(); k.restore(); }
  // le calcul du pixel en cours
  const v = E[i], u = haut ? 1 - entre(p, fin + .02, fin + .05) : 1, s = (d) => (long ? entre(q, d, d + .14) : 1); g.carte(14, 400, 872, 90, { o });
  g.avec({ o: w * u }, () => ligne(g, v, f, R[i], s, pret)); if (avant) g.avec({ o: 1 - entre(p, 0, .04) }, () => { ligne(g, E[24], BAS, avant.m.flat()[24]); g.loupe(A.x + 4 * 64 - 2, GY + 4 * 64 - 2, 68, 68, entree, { zoom: 1.06 }); g.pixel(Z.x + 4 * 64, GY + 4 * 64, 64, { fond: gris(avant.m[4][4]), v: fr(avant.m[4][4]), contour: { c: C.fleur, e: 4 } }); });
  if (haut) g.texte(`${NB} valeurs différentes au départ, la même à l’arrivée : 255.`, 450, 454, { t: 27, gras: true, a: 'centre', o: entre(p, fin + .05, fin + .09) });
}

// ---------------------------------------------------------------- le contraste : tout se rapproche de la moyenne

const c4 = 52, X4 = [14, 626], AV = 364, AP = 536, ech = (v) => 320 - v * 260 / 255, serre = (v) => M + K * (v - M), P = D.pale.flat(), EX = [20, 4];                       // EX : 48 et 198, le plus sombre et le plus clair
function contraste(g, p) {
  const e = doux(entre(p, 0, .10)), c = mele(64, c4, e), xz = mele(Z.x, X4[1], e), clair = D.clair.flat(), k = g.c, o = entre(p, .08, .15), qui = (n) => { const r = EX.indexOf(n); if (r >= 0) return entre(p, .36 + r * .20, .44 + r * .20); const d = (n % N + Math.floor(n / N)) / 8; return entre(p, .66 + d * .10, .76 + d * .10); };
  g.avec({ o: 1 - entre(p, 0, .05) }, () => { g.fleche(346, 220, 384, 220, { e: 5 }); g.fleche(516, 220, 554, 220, { e: 5 }); g.goutte(450, 224, 58, { v: '× ' + fr(HAUT, 1), t: 34 }); g.texte('le même nombre', 450, 324, { t: 23, a: 'centre', c: C.sauge }); g.texte('pour chaque pixel', 450, 352, { t: 23, a: 'centre', c: C.sauge }); mot(g, 'Plus clair', Z.x + 4, 42); });
  mot(g, 'Pixels de départ', A.x + 4, 42); mot(g, 'Moins de contraste', X4[1] + 2, 42, o); for (let n = 0; n < 25; n++) {
    const i = Math.floor(n / N), j = n % N, x = xz + j * c, y = GY + i * c, q = lisse(.8, 1, qui(n)), s = 1 - entre(p, 0, .07), d = BLOQUES[n] ? { c: C.fleur, e: 4 * s + .01 } : null; g.pixel(A.x + j * c, y, c, { fond: gris(E[n]), v: fr(E[n]), contour: s > 0 ? d : null }); if (q < 1) g.pixel(x, y, c, { fond: VIDE }); g.pixel(x, y, c, { fond: gris(clair[n]), v: fr(clair[n]), o: s, contour: d }); g.pixel(x, y, c, { fond: gris(P[n]), v: fr(P[n]), o: q });
  }
  g.loupe(A.x + 4 * c - 2, GY + 4 * c - 2, c + 4, c + 4, () => g.grille(D.entree, A.x, GY, c, {}), { zoom: 1.06, o: 1 - entre(p, 0, .05) });
  // l'échelle de 0 à 255, avant et après
  g.texte('avant', AV, 42, { t: 25, gras: true, c: C.sauge, a: 'centre', o }); g.texte('après', AP, 42, { t: 25, gras: true, c: C.sauge, a: 'centre', o }); for (const x of [AV, AP]) { k.save(); k.globalAlpha *= o; k.lineWidth = 16; k.strokeStyle = 'rgba(16,38,26,.08)'; k.beginPath(); k.moveTo(x, ech(255)); k.lineTo(x, ech(0)); k.stroke(); k.restore(); }
  g.texte('255', AV - 24, ech(255) + 8, { t: 21, a: 'droite', c: C.sauge, o }); g.texte('0', AV - 24, ech(0) + 6, { t: 21, a: 'droite', c: C.sauge, o }); const m = entre(p, .16, .24);
  E.forEach((v, n) => { const q = doux(qui(n)); if (q > 0) g.trait(AV, ech(v), mele(AV, AP, q), mele(ech(v), ech(serre(v)), q), { c: EX.includes(n) ? C.fleur : 'rgba(47,143,87,.45)', e: EX.includes(n) ? 4 : 2.5 }); });
  g.trait(AV - 22, ech(M), mele(AV - 22, AP + 26, m), ech(M), { c: C.encre, e: 2.5, tirets: [7, 7], o: m }); g.etiquette(fr(M), AP + 54, ech(M), { t: 23, fond: C.encre, marge: 10, o: lisse(.7, 1, m) }); g.texte('moyenne de toute la photo : ' + fr(M), 450, 358, { t: 23, a: 'centre', c: C.encre, o: m });
  E.forEach((v, n) => { const i = Math.floor(n / N), j = n % N, q = doux(entre(p, .10 + n * .002, .18 + n * .002)), f = EX.includes(n) ? C.fleur : C.eau, r = EX.includes(n) ? 8 : 6; if (q > 0) g.perle(mele(A.x + (j + .5) * c4, AV, q), mele(GY + (i + .5) * c4, ech(v), q), r, { fond: f, o: Math.min(1, q * 3) }); });
  E.forEach((v, n) => { const q = doux(qui(n)); if (q > 0) g.perle(mele(AV, AP, q), mele(ech(v), ech(serre(v)), q), EX.includes(n) ? 8 : 6, { fond: EX.includes(n) ? C.fleur : C.eau }); });
  // les deux calculs écrits
  g.carte(14, mele(400, 380, e), 872, mele(90, 110, e)); g.texte(`${NB} valeurs différentes au départ, la même à l’arrivée : 255.`, 450, 454, { t: 27, gras: true, a: 'centre', o: 1 - entre(p, 0, .05) });
  EX.forEach((n, r) => {
    const v = E[n], a = .23 + r * .20, s = (d) => entre(p, a + d, a + d + .035), y = 424 + r * 42, x = K * (v - M), z = M + x; if (p < a) return; const O = 1 - .001, kk = g.c; kk.save(); const ga = kk.globalAlpha; kk.lineWidth = 4; kk.strokeStyle = C.fleur; for (const [X, w] of [[X4[0], 1], [X4[1], lisse(.8, 1, qui(n))]]) { kk.globalAlpha = ga * s(0) * w; kk.beginPath(); kk.roundRect(X + (n % N) * c4 + 2, GY + Math.floor(n / N) * c4 + 2, c4 - 4, c4 - 4, 10); kk.stroke(); } kk.restore();
    g.pixel(34, y - 26, 38, { fond: gris(v), v: fr(v), t: 18, o: s(0) * O }); g.calcul([{ s: `${M} + ${fr(K, 2)} × (`, o: s(.02) }, { s: fr(v), gras: true, o: s(.02) }, { s: ` − ${M})  =  `, o: s(.02) }, { s: `${M} ${x < 0 ? '−' : '+'} ${juste(Math.abs(x))}  =  `, o: s(.06) }, juste(z) === fr(P[n]) ? null : { s: juste(z) + '  ≈  ', o: s(.09) }, { s: fr(P[n]), gras: true, c: C.limbe, o: s(.10) }], 90, y, { t: 26, a: 'gauche' });
    g.texte(r ? 'il descend' : 'il monte', 866, y, { t: 25, gras: true, c: C.sauge, a: 'droite', o: s(.12) });
  });
}

const PHOTOS = [['reference', 'Original'], ['luminosite_0.4', 'Lumière × 0,4'], ['luminosite_1.6', 'Lumière × 1,6'], ['contraste_0.35', 'Contraste × 0,35']];
function reponses(g, p) {
  const l = 212; PHOTOS.forEach(([n, nom], i) => {
    const a = .05 + i * .17, q = doux(entre(p, a, a + .16)), d = V.degradations[n], x = 8 + i * 224, m = x + l / 2, r = entre(p, a + .16, a + .32), img = 'deg_' + n.replace('.', '_'); if (q <= 0) return;
    g.avec({ o: Math.min(1, q * 1.5), y: (1 - q) * 30 }, () => {
      g.texte(nom, m, 46, { t: 26, gras: true, a: 'centre' }); if (i) g.passer('deg_reference', img, x, 70, l, l, entre(p, a + .04, a + .30)); else g.photo(img, x, 70, l, l); g.jauge(x, 312, l, 22, d.confiance * doux(r), { c: d.confiance < .7 ? C.fleur : null });
      g.texte(pc(d.confiance, 1), m, 382, { t: 38, gras: true, a: 'centre' }); g.texte(d.classe, m, 414, { t: 23, c: C.sauge, a: 'centre' });
      const z = vif(entre(p, a + .24, a + .34)), k = g.c, cx = x + l - 28, cy = 70 + l - 28; g.avec({ e: z, cx, cy }, () => { k.save(); k.shadowColor = 'rgba(16,38,26,.35)'; k.shadowBlur = 8 * g.e; k.fillStyle = C.blanc; k.beginPath(); k.arc(cx, cy, 19, 0, 7); k.fill(); k.restore(); g.signe(d.classe === 'alternariose', cx, cy, 24, { p: entre(p, a + .26, a + .35) }); });
    });
  });
  g.texte('Confiance du modèle livré, sur la même feuille (photo de validation).', 450, 470, { t: 23, c: C.sauge, a: 'centre', o: entre(p, .84, .92) });
}

export const lumiere = {
  titre: 'La luminosité et le contraste, pixel par pixel', vivant: true,
  images: ['deg_reference', 'deg_luminosite_0_4', 'deg_luminosite_1_6', 'deg_contraste_0_35'],
  etapes: [
    { t: 0, phrase: 'Au champ, la lumière change tout le temps. Regardons des pixels au bord de la feuille.' },
    { t: 5, phrase: 'Un pixel de la feuille est sombre : petit nombre. Un pixel du fond est clair : grand nombre.' },
    { t: 13, phrase: 'Pour assombrir la photo, on multiplie chaque pixel par 0,4.' },
    { t: 15, phrase: 'Avec × 1,6, des pixels dépassent 255, le maximum. On les bloque : l’information est perdue.' },
    { t: 14, phrase: 'Le contraste, c’est l’écart entre clair et sombre. Ici, chaque pixel se rapproche de la moyenne.' },
    { t: 9, phrase: 'La lumière gêne peu notre modèle. Le manque de contraste le gêne plus.' },
  ],
  dessiner(g, k, p) {
    if (k <= 1) return agrandir(g, p, !k);
    if (k === 2) return produit(g, p, BAS, D.sombre, 'Plus sombre', [.24], .93);
    if (k === 3) return produit(g, p, HAUT, D.clair, 'Plus clair', [.19, .36], .82, { m: D.sombre, titre: 'Plus sombre' });
    if (k === 4) return contraste(g, p);
    g.avec({ o: 1 - entre(p, 0, .06) }, () => contraste(g, 1)); reponses(g, p);
  },
};
