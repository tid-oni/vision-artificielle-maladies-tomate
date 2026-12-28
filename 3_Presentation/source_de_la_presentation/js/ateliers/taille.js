// Le redimensionnement : des pixels voisins font une moyenne ; d'abord en largeur, puis en hauteur, puis sur la vraie photo.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, mele, lisse, fr, teinte } from '../dessin.js';

const R = V.resize, E = R.entree, M = R.horizontal, S = R.sortie, W = R.poids, [LI, CO] = R.origine, c = 53, Y0 = 62, PHOTO = R.cote_photo, RES = R.cote_reseau;
const A = { x: 14, y: Y0, c }, B = { x: 672, y: Y0, c }, B2 = { x: 40, y: Y0, c }, D = { x: 648, y: Y0 + 2 * c, c };                    // 8 × 8, 8 × 4, 8 × 4 à gauche, 4 × 4
const FA = { x: 18, y: 78, c: 48 }, FB = { x: 452, y: 78, c: 48 }, FD = { x: 694, y: 174, c: 48 };                                    // les trois grilles à la fin
const U = 1.6, GP = { x: 16, y: 74, l: PHOTO * U }, PP = { x: 520, y: 74 + (PHOTO - RES) * U, l: RES * U };                            // la photo et le cadre du réseau, à la même échelle
const LIG = 2, COL = 1, HAUT = 1;                                                                                                     // les calculs montrés : M[2][1] puis S[1][1]
const vers = (a, b, t) => ({ x: mele(a.x, b.x, t), y: mele(a.y, b.y, t), c: mele(a.c, b.c, t) }), bout = (j) => [Math.max(0, 2 * j - 1), Math.min(7, 2 * j + 2)];
const mot = (g, s, x, y, o = 1, a = 'gauche') => g.texte(s, x, y, { t: 25, gras: true, c: C.sauge, o, a });
const poids = (v) => teinte('#dfeee2', '#1c7440', (v - .08) / .42);
const vide = (g, G, l, k, o = 1) => { for (let i = 0; i < l; i++) for (let j = 0; j < k; j++) g.pixel(G.x + j * G.c, G.y + i * G.c, G.c, { fond: 'rgba(16,38,26,.07)', o }); };
const cadre = (g, x, y, l, o = 1) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= o; k.lineWidth = 3.5; k.strokeStyle = C.fleur; k.shadowColor = 'rgba(6,23,14,.55)'; k.shadowBlur = 7 * g.e; k.beginPath(); k.roundRect(x - 4, y - 4, l + 8, l + 8, 5); k.stroke(); k.restore(); };
const contour = (g, x, y, l, o) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= o; k.lineWidth = 4; k.strokeStyle = C.fleur; k.beginPath(); k.roundRect(x + 3, y + 3, l - 6, l - 6, 10); k.stroke(); k.restore(); };

/** Le cadre vide que le réseau attend ; plein : la photo réduite y est déjà. */
function place(g, o, plein = 0) {
  if (o <= .003) return; const { x, y, l } = PP, k = g.c; k.save(); k.globalAlpha *= o * (1 - plein); k.fillStyle = 'rgba(47,143,87,.08)'; k.beginPath(); k.roundRect(x, y, l, l, 24); k.fill(); k.lineWidth = 3; k.strokeStyle = C.limbe; k.setLineDash([3, 11]); k.stroke(); k.restore();
  g.lignes('Ce que le réseau attend', x + l / 2, y + l / 2 - 8, 250, { t: 28, gras: true, c: C.limbe, a: 'centre', o: o * (1 - plein) });
}
/** Quatre pixels, quatre poids, une moyenne écrite. t : l'avancement du calcul, de 0 à 1. */
function calcul(g, v, x, t, o = 1) {
  const y = 128, h = 292, s = v.reduce((q, n, i) => q + n * W[i], 0); g.carte(x, y, 218, h, { o: o * lisse(0, .1, t) }); if (o <= .003) return;
  v.forEach((n, i) => { const q = lisse(.10 + i * .165, .10 + i * .165 + .08, t) * o, Y = y + 44 + i * 39; g.texte('+', x + 30, Y, { t: 25, a: 'centre', o: i ? q : 0 }); g.texte(fr(n), x + 90, Y, { t: 25, gras: true, a: 'droite', o: q }); g.texte('×', x + 108, Y, { t: 25, a: 'centre', o: q }); g.texte(fr(W[i], 3), x + 126, Y, { t: 25, o: q }); });
  const q = lisse(.78, .86, t) * o, z = lisse(.90, .98, t) * o; g.trait(x + 22, y + 182, x + 196, y + 182, { o: q }); g.texte('=', x + 30, y + 219, { t: 25, a: 'centre', o: q }); g.texte(fr(s, Number.isInteger(s * 100) ? 2 : 3), x + 48, y + 219, { t: 25, gras: true, o: q });
  g.texte('≈', x + 30, y + 264, { t: 30, a: 'centre', o: z }); g.texte(fr(Math.floor(s + .5)), x + 48, y + 265, { t: 36, gras: true, c: C.limbe, o: z });
}
/** Le pixel et le poids que l'on multiplie en ce moment. */
const actif = (i, t) => lisse(.07 + i * .165, .11 + i * .165, t) * (1 - lisse(.215 + i * .165, .255 + i * .165, t));
/** Largeur : la fenêtre d'eau couvre 4 pixels d'une ligne, ses poids sont dessous. */
function largeur(g, p, G, pose, plaque, t, dim) {
  const x = G.x + COL * c, y = G.y + LIG * c; g.grille(E, G.x, G.y, G.c, { opacite: (i, j) => (i === LIG && j >= 1 && j <= 4 ? 1 : 1 - .68 * dim), texte: (v, i, j) => (plaque > .9 && (i === LIG + 1 || i === LIG + 2) && j >= 1 && j <= 4 ? null : fr(v)) });
  if (plaque > 0) g.avec({ e: plaque, o: Math.min(1, plaque * 1.4), cx: x + 2 * c, cy: y + c }, () => { g.carte(x - 7, y + c + 9, 4 * c + 14, 102, { r: 20 }); W.forEach((w, i) => { g.pixel(x + i * c, y + c + 15, c, { fond: poids(w), v: fr(w, 3), t: 18 }); contour(g, x + i * c, y + c + 15, c, actif(i, t)); }); g.texte('Poids : total 1', x + 2 * c, y + 2 * c + 44, { t: 23, gras: true, c: C.sauge, a: 'centre' }); });
  if (pose > 0) g.avec({ o: pose, y: (1 - pose) * -26 }, () => g.loupe(x - 1, y - 1, 4 * c + 2, c + 2, () => g.grille([E[LIG]], G.x, y, c, {}), { r: 14 })); W.forEach((_, i) => contour(g, x + i * c, y, c, actif(i, t)));
}
/** Hauteur : la même chose, debout. */
function hauteur(g, p, G, pose, plaque, t, dim) {
  const x = G.x + COL * c, y = G.y + HAUT * c; g.grille(M, G.x, G.y, G.c, { opacite: (i, j) => (j === COL && i >= 1 && i <= 4 ? 1 : 1 - .68 * dim), texte: (v, i, j) => (plaque > .9 && j > COL && i >= 1 && i <= 5 ? null : fr(v)) });
  if (plaque > 0) g.avec({ e: plaque, o: Math.min(1, plaque * 1.4), cx: x + c, cy: y + 2 * c }, () => { g.carte(x + c + 9, y - 7, c + 32, 4 * c + 50, { r: 20 }); W.forEach((w, i) => { g.pixel(x + c + 25, y + i * c, c, { fond: poids(w), v: fr(w, 3), t: 18 }); contour(g, x + c + 25, y + i * c, c, actif(i, t)); }); g.texte('Poids', x + 1.5 * c + 25, y + 4 * c + 29, { t: 23, gras: true, c: C.sauge, a: 'centre' }); });
  if (pose > 0) g.avec({ o: pose, y: (1 - pose) * -26 }, () => g.loupe(x - 1, y - 1, c + 2, 4 * c + 2, () => g.grille(M.map((l) => [l[COL]]), x, G.y, c, {}), { r: 14 })); W.forEach((_, i) => contour(g, x, y + i * c, c, actif(i, t)));
}
/** La goutte qui porte la moyenne de la carte à sa case. */
function porter(g, v, x0, x1, y1, q) { if (q > 0 && q < 1) { const e = doux(q); g.goutte(mele(x0, x1, e), mele(378, y1, e) - Math.sin(e * Math.PI) * 30, 24, { v: fr(v), o: Math.min(1, q * 6) }); } }
/** Tout le reste, quatre par quatre : rend l'éclat de chaque case ; les gouttes sont dessinées après, au-dessus. */
const nait = (q) => { const e = vif(entre(q, .86, 1)); return e < .15 ? 0 : e; };
const moment = (p, k, r, n) => { const a = .12 + k * .2; return entre(p, a + .05 + r / n * .04, a + .16 + r / n * .04); };

export const taille = {
  titre: 'Réduire la taille d’une photo, pixel par pixel', vivant: true,
  images: ['photo_alternariose', 'deg_reference'],
  etapes: [
    { t: 0, phrase: 'Le réseau veut toujours des photos de 224 × 224 pixels. Il faut donc rétrécir.' },
    { t: 6, phrase: 'Petit exemple : 8 × 8 pixels vont devenir 4 × 4. Chaque nombre est une clarté, de 0 à 255.' },
    { t: 11, phrase: 'Quatre pixels voisins font une moyenne. Les deux du milieu comptent plus : ils ont un plus grand poids.' },
    { t: 7, phrase: 'Même calcul sur toutes les lignes. Au bord, trois pixels suffisent. Il reste 4 colonnes au lieu de 8.' },
    { t: 10, phrase: 'Ensuite, la même moyenne de haut en bas, sur ce premier résultat.' },
    { t: 8, phrase: 'Et voilà : 8 × 8 pixels sont devenus 4 × 4. Le sombre reste sombre, le clair reste clair.' },
    { t: 8, phrase: 'La feuille reste bien reconnaissable. Une photo de 12 millions de pixels rétrécit bien plus encore.' },
  ],
  dessiner(g, k, p) {
    if (k === 0 || k === 1) {
      const e = k ? doux(entre(p, 0, .28)) : 0, q = k ? doux(entre(p, .22, .80)) : 0, x = mele(GP.x, 12, e), y = mele(GP.y, 70, e), l = mele(GP.l, 400, e), u = l / PHOTO, px = x + CO * u, py = y + LI * u, o = 1 - lisse(0, .5, e);
      mot(g, `${PHOTO} × ${PHOTO} pixels`, x + 4, y - 20, 1); g.avec({ o, x: (1 - o) * 40 }, () => { place(g, 1); mot(g, `${RES} × ${RES} pixels`, PP.x + 4, PP.y - 20); g.fleche(442, 300, 502, 300, { e: 5 }); });
      g.photo('photo_alternariose', x, y, l, l); if (!k) return; cadre(g, px, py, 8 * u, lisse(.06, .20, p));
      if (q > 0) { const d = mele(u, c, q), X = mele(px, 460, q), Y = mele(py, Y0, q), f = Math.min(.8, q * 4); g.trait(px + 8 * u + 4, py - 4, X + 3, Y + 6 * q, { c: C.fleur, e: 2.5, o: f }); g.trait(px + 8 * u + 4, py + 8 * u + 4, X + 3, Y + d * 8 - 6 * q, { c: C.fleur, e: 2.5, o: f }); g.grille(E, X, Y, d, { texte: q > .6 ? 0 : null }); }
      mot(g, '8 × 8 pixels', 464, 44, entre(p, .72, .86)); return;
    }
    if (k === 2) {
      const e = doux(entre(p, 0, .13)), G = vers({ x: 460, y: Y0, c }, A, e), t = entre(p, .22, .86), f = 1 - lisse(0, .06, p);
      if (f > 0) g.avec({ o: f, x: -40 * e }, () => { g.photo('photo_alternariose', 12, 70, 400, 400); mot(g, `${PHOTO} × ${PHOTO} pixels`, 16, 50); const u = 400 / PHOTO; cadre(g, 12 + CO * u, 70 + LI * u, 8 * u); g.trait(12 + CO * u + 8 * u + 4, 70 + LI * u - 4, G.x + 3, Y0 + 6, { c: C.fleur, e: 2.5, o: .8 }); g.trait(12 + CO * u + 8 * u + 4, 70 + LI * u + 8 * u + 4, G.x + 3, Y0 + 8 * c - 6, { c: C.fleur, e: 2.5, o: .8 }); });
      const o = entre(p, .10, .18); mot(g, '8 × 8 pixels', G.x + 4, 44); mot(g, 'Résultat', B.x + 4, 44, o); vide(g, B, 8, 4, o); largeur(g, p, G, doux(entre(p, .14, .22)), vif(entre(p, .19, .29)), t, lisse(.13, .20, p));
      calcul(g, E[LIG].slice(1, 5), 446, t); const z = entre(p, .85, .93); if (z >= .97) g.pixel(B.x + COL * c, B.y + LIG * c, c, { fond: `rgb(${Array(3).fill(M[LIG][COL])})`, v: fr(M[LIG][COL]) }); porter(g, M[LIG][COL], 550, B.x + (COL + .5) * c, B.y + (LIG + .5) * c, z); return;
    }
    if (k === 3) {
      const d = 1 - lisse(0, .10, p), w = doux(entre(p, .03, .13)), part = 1 - lisse(.93, .98, p); mot(g, '8 × 8 pixels', A.x + 4, 44); mot(g, 'Résultat', B.x + 4, 44); vide(g, B, 8, 4); largeur(g, p, A, d > .02 && w <= 0 ? 1 : 0, d, 1, d); calcul(g, E[LIG].slice(1, 5), 446, 1, d);
      let [a, b] = [1, 4], f = LIG, h = 1; [0, 1, 2, 3].forEach((j) => { const [m, n] = bout(j), q = j ? doux(entre(p, .12 + j * .2 - .03, .12 + j * .2 + .05)) : w; a = mele(a, m, q); b = mele(b, n, q); }); f = mele(f, 0, w); h = mele(h, 8, w);
      if (w > 0 && part > 0) g.loupe(A.x + a * c - 1, A.y + f * c - 1, (b - a + 1) * c + 2, h * c + 2, () => g.grille(E, A.x, A.y, c, {}), { r: 16, o: part });
      M.forEach((l, i) => l.forEach((v, j) => { const deja = i === LIG && j === COL, q = deja ? 1 : moment(p, j, i, 8); g.pixel(B.x + j * c, B.y + i * c, c, { fond: `rgb(${v},${v},${v})`, v: fr(v), e: deja ? 1 : nait(q) }); }));
      M.forEach((l, i) => l.forEach((v, j) => { const q = moment(p, j, i, 8); if (q <= 0 || q >= 1 || (i === LIG && j === COL)) return; const s = lisse(0, 1, q), [m, n] = bout(j); g.goutte(mele(A.x + (m + n + 1) / 2 * c, B.x + (j + .5) * c, s), A.y + (i + .5) * c - Math.sin(s * Math.PI) * 22, 13, { o: Math.min(1, q * 6) }); }));
      const o = lisse(.90, .97, p); g.fleche(462, 274, 646, 274, { p: doux(entre(p, .88, .98)), e: 6 }); g.texte('Largeur', 554, 250, { t: 30, gras: true, a: 'centre', o }); g.texte('8 devient 4', 554, 314, { t: 25, c: C.sauge, a: 'centre', o }); return;
    }
    if (k === 4) {
      const e = doux(entre(p, 0, .15)), G = vers(B, B2, e), f = 1 - lisse(0, .08, p), t = entre(p, .22, .86), o = entre(p, .13, .21);
      if (f > 0) g.avec({ o: f, x: -50 * e }, () => { g.grille(E, A.x, A.y, c, {}); mot(g, '8 × 8 pixels', A.x + 4, 44); g.fleche(462, 274, 646, 274, { e: 6 }); g.texte('Largeur', 554, 250, { t: 30, gras: true, a: 'centre' }); g.texte('8 devient 4', 554, 314, { t: 25, c: C.sauge, a: 'centre' }); });
      mot(g, 'Résultat', G.x + 4, 44, 1 - lisse(.02, .10, p)); mot(g, '8 × 4 pixels', G.x + 4, 44, lisse(.10, .18, p)); mot(g, 'Résultat', D.x + 4, D.y - 18, o); vide(g, D, 4, 4, o);
      hauteur(g, p, G, doux(entre(p, .15, .23)), vif(entre(p, .20, .30)), t, lisse(.14, .21, p)); calcul(g, M.slice(1, 5).map((l) => l[COL]), 342, t);
      const z = entre(p, .85, .93); if (z >= .97) g.pixel(D.x + COL * c, D.y + HAUT * c, c, { fond: `rgb(${Array(3).fill(S[HAUT][COL])})`, v: fr(S[HAUT][COL]) }); porter(g, S[HAUT][COL], 446, D.x + (COL + .5) * c, D.y + (HAUT + .5) * c, z); return;
    }
    if (k === 5) {
      const P = Math.min(1, p / .62), d = 1 - lisse(0, .10, P), w = doux(entre(P, .03, .13)), part = 1 - lisse(.93, .99, P), r = doux(entre(p, .62, .88)), GB = vers(B2, FB, r), GD = vers(D, FD, r), u = GD.c;
      if (r > 0) { g.avec({ o: lisse(.72, 1, r), x: (1 - r) * -30 }, () => { g.grille(E, FA.x, FA.y, FA.c, {}); g.texte('8 × 8', FA.x + 192, 56, { t: 30, gras: true, a: 'centre' }); }); }
      vide(g, GD, 4, 4); if (r <= 0) hauteur(g, p, GB, d > .02 && w <= 0 ? 1 : 0, d, 1, d); else g.grille(M, GB.x, GB.y, GB.c, {}); calcul(g, M.slice(1, 5).map((l) => l[COL]), 342, 1, d);
      mot(g, '8 × 4 pixels', GB.x + 4, GB.y - 18, 1 - lisse(0, .3, r)); mot(g, 'Résultat', GD.x + 4, GD.y - 18, 1 - lisse(0, .3, r)); const o = lisse(.6, 1, r); g.texte('8 × 4', FB.x + 96, 56, { t: 30, gras: true, a: 'centre', o }); g.texte('4 × 4', FD.x + 96, 152, { t: 30, gras: true, c: C.limbe, a: 'centre', o });
      g.fleche(409, 270, 443, 270, { p: doux(entre(p, .82, .92)), e: 5 }); g.fleche(651, 270, 685, 270, { p: doux(entre(p, .86, .96)), e: 5 });
      let a = 1, b = 4, x = COL, l = 1; [0, 1, 2, 3].forEach((i) => { const [m, n] = bout(i), q = i ? doux(entre(P, .12 + i * .2 - .03, .12 + i * .2 + .05)) : w; a = mele(a, m, q); b = mele(b, n, q); }); x = mele(x, 0, w); l = mele(l, 4, w);
      if (w > 0 && part > 0) g.loupe(B2.x + x * c - 1, B2.y + a * c - 1, l * c + 2, (b - a + 1) * c + 2, () => g.grille(M, B2.x, B2.y, c, {}), { r: 16, o: part });
      S.forEach((L, i) => L.forEach((v, j) => { const deja = i === HAUT && j === COL, q = deja ? 1 : moment(P, i, j, 4); g.pixel(GD.x + j * u, GD.y + i * u, u, { fond: `rgb(${v},${v},${v})`, v: fr(v), e: deja ? 1 : nait(q) }); }));
      S.forEach((L, i) => L.forEach((v, j) => { const q = moment(P, i, j, 4); if (q <= 0 || q >= 1 || (i === HAUT && j === COL)) return; const s = lisse(0, 1, q), [m, n] = bout(i); g.goutte(mele(B2.x + (j + .5) * c, D.x + (j + .5) * c, s), mele(B2.y + (m + n + 1) / 2 * c, D.y + (i + .5) * c, s) - Math.sin(s * Math.PI) * 26, 16, { o: Math.min(1, q * 6) }); })); return;
    }
    // la grille rentre dans la photo, puis toute la photo rétrécit
    const f = 1 - lisse(0, .08, p), r = doux(entre(p, .02, .24)), u = U, o = lisse(.10, .22, p), z = doux(entre(p, .36, .72)), q = lisse(.72, .82, p);
    if (f > 0) g.avec({ o: f, y: -20 * (1 - f) }, () => { g.grille(M, FB.x, FB.y, FB.c, {}); g.grille(S, FD.x, FD.y, FD.c, {}); [['8 × 8', FA.x + 192, 56, C.encre], ['8 × 4', FB.x + 96, 56, C.encre], ['4 × 4', FD.x + 96, 152, C.limbe]].forEach(([s, x, y, c_]) => g.texte(s, x, y, { t: 30, gras: true, c: c_, a: 'centre' })); g.fleche(409, 270, 443, 270, { e: 5 }); g.fleche(651, 270, 685, 270, { e: 5 }); });
    g.photo('photo_alternariose', GP.x, GP.y, GP.l, GP.l, { o: lisse(.04, .20, p) }); if (r < 1) g.grille(E, mele(FA.x, GP.x + CO * u, r), mele(FA.y, GP.y + LI * u, r), mele(FA.c, u, r), { texte: r < .3 ? 0 : null, o: 1 - lisse(.9, 1, r) }); cadre(g, GP.x + CO * u, GP.y + LI * u, 8 * u, lisse(.12, .22, p) * (1 - lisse(.28, .36, p)));
    place(g, o, lisse(.35, .8, z)); g.fleche(442, 300, 502, 300, { p: doux(entre(p, .14, .30)), e: 5, o: 1 - lisse(.1, .3, z) + lisse(.8, 1, z) });
    if (z > 0) { const x = mele(GP.x, PP.x, z), y = mele(GP.y, PP.y, z), l = mele(GP.l, PP.l, z), a = lisse(.2, .8, z); g.photo('photo_alternariose', x, y, l, l); g.photo('deg_reference', x, y, l, l, { o: a, ombre: false }); }
    const compte = (n, x, y, o1, o2, c_) => { const s = `${n} × ${n}`, l = g.largeur(s + ' ', 27, true); g.texte(s, x, y, { t: 27, gras: true, o: o1 }); g.texte('pixels', mele(x + l, x + l + 6 + g.largeur('=  ', 27) + g.largeur(fr(n * n) + ' ', 27, true), lisse(0, .7, o2)), y, { t: 27, gras: true, o: o1 }); g.calcul(['=  ', { s: fr(n * n), gras: true, c: c_ }], x + l + 6, y, { t: 27, a: 'gauche', o: o1 * lisse(.6, 1, o2) }); };
    compte(PHOTO, GP.x + 4, GP.y - 20, o, lisse(.24, .32, p), C.encre); compte(RES, PP.x + 4, PP.y - 20, o, q, C.limbe);
  },
};
