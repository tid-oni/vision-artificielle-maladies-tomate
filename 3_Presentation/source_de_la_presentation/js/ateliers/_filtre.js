// Un filtre 3 × 3 qui passe sur de vrais pixels : la même mise en scène pour le flou et pour la recherche de bords.
import { C, L, entre, doux, vif, lisse, parcours, mele, fr, gris, borne } from '../dessin.js';

const G = { x: 14, y: 62, c: 58 }, N = { x: 404, y: 62, c: 54 }, S = { x: 672, y: 62, c: 54 };     // pixels, filtre, résultat
const mot = (g, s, x, y, o = 1) => g.texte(s, x, y, { t: 25, gras: true, c: C.sauge, o });

/** Le petit morceau choisi sur la photo : un cadre, puis il s'agrandit jusqu'à devenir la grille. */
export function morceau(g, nom, origine, m, p, { cote = 224, n = m.length, debut = false } = {}) {
  const e = debut ? 0 : doux(entre(p, .02, .34)), l = mele(472, 400, e), x = mele(214, 10, e), y = mele(14, 46, e), u = l / cote, [i, j] = origine, q = debut ? 0 : doux(entre(p, .36, .92)), px = x + j * u, py = y + i * u, pc = n * u; g.photo(nom, x, y, l, l);
  const a = 1, k = g.c; k.save(); k.globalAlpha = a; k.lineWidth = 3.5; k.strokeStyle = C.fleur; k.shadowColor = 'rgba(6,23,14,.55)'; k.shadowBlur = 7 * g.e; k.beginPath(); k.roundRect(px - 5, py - 5, pc + 10, pc + 10, 5); k.stroke(); k.restore();
  if (q > 0) { const c = mele(u, 66, q), X = mele(px, 470, q), Y = mele(py, 52, q); g.trait(px + pc + 5, py - 5, X + c * n * .02, Y, { c: C.fleur, e: 2.5, o: q * .8 }); g.trait(px + pc + 5, py + pc + 5, X + c * n * .02, Y + c * n, { c: C.fleur, e: 2.5, o: q * .8 }); g.grille(m, X, Y, c, { texte: q > .55 ? 0 : null, encre: null }); }
}

/** d : { entree, noyau, sortie, somme?, diviseur, lire(v) couleur de sortie, regle } */
export function filtre3x3(g, d, phase, p) {
  const { entree: E, noyau: K, sortie: R } = d, n = R.length, total = n * n, scan = phase === 'suite' ? parcours(p, total - 1, .5) : null, i0 = scan ? scan.i + 1 : 0, gl = scan ? scan.g : 1;
  const ou = (i) => [Math.floor(i / n), i % n], [r1, c1] = ou(i0), [r0, c0] = ou(Math.max(0, i0 - 1)), fr_ = scan ? mele(r0, r1, gl) : 0, fc = scan ? mele(c0, c1, gl) : 0;
  mot(g, 'Pixels de la photo', G.x + 4, G.y - 18); mot(g, d.nom || 'Filtre', N.x + 4, N.y - 18, phase === 'pixels' ? 0 : 1);
  g.grille(E, G.x, G.y, G.c, {}); const nait = phase === 'noyau' ? p : 1;
  if (phase === 'pixels') return;
  // le filtre et ses poids
  K.forEach((l, i) => l.forEach((v, j) => { const q = vif(entre(nait, .06 * (i * 3 + j), .06 * (i * 3 + j) + .34)); g.pixel(N.x + j * N.c, N.y + i * N.c, N.c, { fond: d.teinte(v), v: fr(v), e: q, o: Math.min(1, q * 1.4), t: 27 }); }));
  if (phase === 'noyau') { if (d.sous) d.sous(g, p, N); return; }
  mot(g, 'Résultat', S.x + 4, S.y - 18); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) g.pixel(S.x + j * S.c, S.y + i * S.c, S.c, { fond: 'rgba(16,38,26,.07)' });
  const fait = phase === 'calcul' ? (p > .90 ? 1 : 0) : i0 + (scan.reste > .55 ? 1 : 0);
  for (let i = 0; i < fait; i++) { const [a, b] = ou(i), q = i === i0 && phase === 'suite' ? vif(entre(scan.reste, .55, 1)) : 1; g.pixel(S.x + b * S.c, S.y + a * S.c, S.c, { fond: d.lire(R[a][b]), v: fr(R[a][b]), e: 1, o: q, t: d.taille || null }); }
  // l'eau du filtre, posée sur neuf pixels
  const lx = G.x + fc * G.c, ly = G.y + fr_ * G.c, pose = phase === 'calcul' ? doux(entre(p, 0, .10)) : 1; g.avec({ o: pose, y: (1 - pose) * -26 }, () => g.loupe(lx - 1, ly - 1, G.c * 3 + 2, G.c * 3 + 2, () => g.grille(E, G.x, G.y, G.c, {})));
  // le calcul, ligne par ligne
  const [a, b] = phase === 'calcul' ? [0, 0] : [r1, c1], s = K.map((l, i) => l.reduce((t, v, j) => t + v * E[a + i][b + j], 0)), T = s[0] + s[1] + s[2], X = 398, Y = 290, H = 202; g.carte(X, Y, 496, H, {});
  const rang = (i) => (phase === 'calcul' ? entre(p, .12 + i * .17, .12 + i * .17 + .15) : 1);
  for (let i = 0; i < 3; i++) {
    const q = rang(i); if (q <= 0) continue; const y = Y + 36 + i * 35, m = []; K[i].forEach((v, j) => { const o = phase === 'calcul' ? lisse(j * .26, j * .26 + .3, q) : 1; if (j) m.push({ s: ' + ', o }); m.push({ s: `${v < 0 ? '(' + fr(v) + ')' : fr(v)} × ${E[a + i][b + j]}`, o }); });
    m.push({ s: '  =  ', o: lisse(.75, .95, q) }, { s: fr(s[i]), gras: true, c: C.limbe, o: lisse(.75, .95, q) }); g.calcul(m, X + 24, y, { t: 24, a: 'gauche' });
    if (phase === 'calcul' && q > 0 && q < 1) for (let j = 0; j < 3; j++) { const o = lisse(j * .26, j * .26 + .3, q) * (1 - lisse(.8, 1, q)); const k = g.c; k.save(); k.globalAlpha = o; k.lineWidth = 4; k.strokeStyle = C.fleur; for (const [gx, gy, c] of [[G.x, G.y, G.c], [N.x, N.y, N.c]]) { k.beginPath(); k.roundRect(gx + (j + (gx === G.x ? b : 0)) * c + 3, gy + (i + (gx === G.x ? a : 0)) * c + 3, c - 6, c - 6, 10); k.stroke(); } k.restore(); }
  }
  const q = phase === 'calcul' ? entre(p, .64, .76) : 1, y = Y + 144; g.trait(X + 24, y - 19, X + 472, y - 19, { o: q });
  g.calcul([`${fr(s[0])} ${s[1] < 0 ? '−' : '+'} ${fr(Math.abs(s[1]))} ${s[2] < 0 ? '−' : '+'} ${fr(Math.abs(s[2]))}  =  `, { s: fr(T), gras: true }], X + 24, y + 9, { t: 24, a: 'gauche', o: q });
  if (d.diviseur) g.calcul([`${fr(T)} ÷ ${d.diviseur} ≈ `, { s: fr(R[a][b]), gras: true, c: C.limbe }], X + 24, y + 43, { t: 24, a: 'gauche', o: phase === 'calcul' ? entre(p, .76, .84) : 1 });
  else if (d.dire) g.texte(d.dire(R[a][b]), X + 24, y + 43, { t: 24, gras: true, c: C.limbe, o: phase === 'calcul' ? entre(p, .76, .84) : 1 });
  // la goutte porte le résultat jusqu'à sa case
  const cx = S.x + (b + .5) * S.c, cy = S.y + (a + .5) * S.c, vol = phase === 'calcul' ? entre(p, .82, .93) : entre(scan.reste, .05, .60);
  if (vol > 0 && vol < 1) { const e = doux(vol), x0 = phase === 'calcul' ? X + 330 : lx + G.c * 1.5, y0 = phase === 'calcul' ? y + 30 : ly + G.c * 1.5; g.goutte(mele(x0, cx, e), mele(y0, cy, e) - Math.sin(e * Math.PI) * (phase === 'calcul' ? 30 : 46), 24, { v: fr(R[a][b]), o: Math.min(1, vol * 6) }); }
}
