// Le recadrage : on cadre de trop près, puis on agrandit. Le calcul, le mélange de vrais pixels, les vraies réponses, puis le score par famille d'essais.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, mele, lisse, gris, fr, pc } from '../dessin.js';

const NIV = V.recadrage.niveaux, { garde, cote, bord } = NIV.at(-1), T = 224, P = { x: 12, y: 26, l: 448 }, u = P.l / T, SOMBRE = Array.from({ length: 7 }, () => Array(7).fill(0)), R = 'deg_reference';
// quatre vrais pixels voisins : la même règle que Pillow, « bilinéaire », quand on double la taille : en largeur, puis en hauteur, avec un arrondi à chaque fois
const ar = (v) => Math.floor(v + .5), E = V.conv.entree, I0 = 2, S = [[E[I0][I0], E[I0][I0 + 1]], [E[I0 + 1][I0], E[I0 + 1][I0 + 1]]], axe = (n) => { const a = I0 + (n >> 1); return n % 2 ? [a, Math.min(a + 1, I0 + 1)] : [a, Math.max(a - 1, I0)]; };      // au bord, le voisin est le pixel lui-même
const D = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => { const [a, b] = axe(i), [c, d] = axe(j), h = (n) => ar((3 * E[n][c] + E[n][d]) / 4); return ar((3 * h(a) + h(b)) / 4); })), POIDS = [[9, 3], [3, 1]];
const G = V.familles.large, NOMS = { F: 'Photo d’origine', luminosite: 'Luminosité', contraste: 'Contraste', bruit: 'Bruit', jpeg: 'Compression JPEG', flou: 'Flou', recadrage: 'Recadrage' }, BARRES = Object.keys(NOMS).map((k) => [k, NOMS[k], G[k]]).sort((a, b) => b[2] - a[2]);
const PH = { x: 524, y: 66, l: 364 }, S4 = [680, 70, 212];

/** Le cadre du téléphone : un trait fin et quatre coins jaunes. */
function viseur(g, x, y, l, o = 1) {
  if (o <= .003) return; const k = g.c, c = Math.min(44, l * .2), r = 14; k.save(); k.globalAlpha *= o; k.strokeStyle = C.fleur; k.shadowColor = 'rgba(6,23,14,.5)'; k.shadowBlur = 8 * g.e; k.lineWidth = 2; k.beginPath(); k.roundRect(x, y, l, l, r); k.stroke(); k.lineWidth = 7;
  for (const [a, b, i, j] of [[x, y, 1, 1], [x + l, y, -1, 1], [x + l, y + l, -1, -1], [x, y + l, 1, -1]]) { k.beginPath(); k.moveTo(a, b + j * c); k.lineTo(a, b + j * r); k.quadraticCurveTo(a, b, a + i * r, b); k.lineTo(a + i * c, b); k.stroke(); } k.restore();
}
/** Une cote : un trait entre deux bornes, et sa mesure. */
function cotes(g, x1, x2, y, s, o, c = C.blanc) { if (o <= 0) return; const m = (x1 + x2) / 2, d = (x2 - x1) / 2 - 8, q = doux(o); for (const v of [-1, 1]) g.fleche(m, y, m + v * d * q, y, { p: 1, c, e: 3, o }); g.texte(s, m, y - 14, { t: 32, gras: true, a: 'centre', c, o }); }

export const recadrage = {
  titre: 'Le recadrage : cadrer de trop près', vivant: true,
  images: [R, ...NIV.map((n) => 'deg_recadrage_' + String(n.garde).replace('.', '_'))],
  etapes: [
    { t: 0, phrase: 'Et si l’utilisateur cadre de trop près ?' },
    { t: 9, phrase: `Pour l’imiter, on garde le milieu de la photo : ici, la moitié du côté. Le reste est perdu.` },
    { t: 12, phrase: 'On agrandit ce milieu à 224 pixels. Chaque nouveau pixel est un mélange de pixels voisins.' },
    { t: 8, phrase: 'Sur cette feuille, la réponse reste juste. La confiance baisse un peu quand on garde la moitié.' },
    { t: 8, phrase: 'Sur toutes les photos de validation, le recadrage est l’épreuve la plus dure : 0,868.' },
  ],
  dessiner(g, k, p) {
    const s = (a, b) => doux(entre(p, a, b)), b = bord * u, c = cote * u, X = P.x + b, Y = P.y + b;
    const reste = (q, n, f) => { g.lumiere(R, SOMBRE, P.x, P.y, P.l, P.l, { niveau: n, eclat: 0 }); const d = b * q, l = P.l - 2 * d; if (n > 0) g.dans(P.x + d, P.y + d, l, l, 14, () => g.photo(R, P.x, P.y, P.l, P.l, { ombre: false })); viseur(g, P.x + mele(16, b, q), P.y + mele(16, b, q), mele(P.l - 32, c, q)); cotes(g, P.x, X, P.y + P.l / 2, fr(bord), f); cotes(g, X + c, P.x + P.l, P.y + P.l / 2, fr(bord), f); cotes(g, X, X + c, Y - 22, fr(cote), f); };
    const cartes = (f1, f2, o1, o2) => { g.carte(488, 26, 400, 212, { o: o1 }); g.texte('Côté gardé', 688, 88, { t: 27, gras: true, c: C.sauge, a: 'centre', o: o1 }); g.calcul([`${T} × `, { s: fr(garde, 1) }, { s: '  =  ', o: f1 }, { s: fr(T * garde), gras: true, c: C.limbe, o: f1 }], 688, 160, { t: 42, o: o1 });
      g.carte(488, 262, 400, 212, { o: o2 }); g.texte('Enlevé de chaque côté', 688, 324, { t: 27, gras: true, c: C.sauge, a: 'centre', o: o2 }); g.calcul([`(${T} − ${cote}) ÷ 2`, { s: '  =  ', o: f2 }, { s: fr((T - cote) / 2), gras: true, c: C.brique, o: f2 }], 688, 396, { t: 39, o: o2 }); };
    if (k <= 1) {
      const o = k ? 1 - entre(p, 0, .08) : 1, q = k ? s(.26, .56) : 0, n = k ? lisse(0, 1, entre(p, .30, .62)) : 0; reste(q, n, k ? entre(p, .62, .70) : 0);
      g.avec({ o }, () => { g.carte(488, 26, 400, 212); g.texte('Ce que lit le réseau', 688, 88, { t: 27, gras: true, c: C.sauge, a: 'centre' }); g.texte('224 × 224', 688, 154, { t: 56, gras: true, a: 'centre' }); g.texte('pixels', 688, 196, { t: 27, a: 'centre' }); g.carte(488, 262, 400, 212, { fond: C.fleur, ombre: false }); g.texte('Et si on cadre', 688, 358, { t: 38, gras: true, a: 'centre' }); g.texte('de trop près ?', 688, 406, { t: 38, gras: true, a: 'centre' }); });
      if (k) cartes(entre(p, .18, .24), entre(p, .76, .82), entre(p, .08, .16), entre(p, .64, .72)); return;
    }
    if (k === 2) {
      const o = 1 - entre(p, 0, .10), e = s(.03, .18), gr = s(.64, .86), l = mele(PH.l / 2, PH.l, gr), px = PH.x + (PH.l - l) / 2, py = PH.y + (PH.l - l) / 2; if (o > 0) g.avec({ o }, () => { reste(1, 1, 1); cartes(1, 1, 1, 1); });
      const vu = 1 - entre(p, .80, .88); g.trait(PH.x, PH.y, PH.x + PH.l, PH.y, { tirets: [4, 10], o: e * vu, e: 3 }); g.trait(PH.x, PH.y + PH.l, PH.x + PH.l, PH.y + PH.l, { tirets: [4, 10], o: e * vu, e: 3 }); g.trait(PH.x, PH.y, PH.x, PH.y + PH.l, { tirets: [4, 10], o: e * vu, e: 3 }); g.trait(PH.x + PH.l, PH.y, PH.x + PH.l, PH.y + PH.l, { tirets: [4, 10], o: e * vu, e: 3 });
      const L = mele(c, l, e); g.photo('deg_recadrage_0_5', mele(X, px, e), mele(Y, py, e), L, L, { r: mele(14, 24, e), ombre: e > .5 }); viseur(g, X, Y, c, o * (1 - e)); g.texte('Le milieu, agrandi', PH.x + PH.l / 2, 44, { t: 26, gras: true, c: C.sauge, a: 'centre', o: entre(p, .14, .2) }); g.texte(`${fr(Math.round(mele(cote, T, gr)))} pixels de côté`, PH.x + PH.l / 2, 472, { t: 28, gras: true, a: 'centre', o: entre(p, .14, .2) });
      const A = 74, SX = 14, SY = 116, B_ = 62, DX = 240, DY = 66, a = entre(p, .18, .24), on = (i) => lisse(.36 + i * .035, .36 + i * .035 + .03, p); g.texte('2 × 2 pixels', SX + A, 98, { t: 26, gras: true, c: C.sauge, a: 'centre', o: a }); g.texte('4 × 4 pixels', DX + 2 * B_, 44, { t: 26, gras: true, c: C.sauge, a: 'centre', o: entre(p, .26, .32) });
      S.forEach((li, i) => li.forEach((v, j) => { const n = i * 2 + j, q = vif(entre(p, .17 + n * .015, .25 + n * .015)), w = on(n); if (q < .1) return; const x = SX + j * A, y = SY + i * A; g.pixel(x, y, A, { fond: gris(v), e: q, contour: w > .5 ? { c: C.fleur, e: 3.5 } : null }); g.texte(fr(v), x + A / 2, y + A / 2 + mele(9, -2, w), { t: 27, gras: true, a: 'centre', c: v > 143 ? C.encre : C.blanc, o: q }); g.etiquette('× ' + POIDS[i][j], x + A / 2, y + A - 21, { t: 18, fond: C.fleur, marge: 8, o: w }); }));
      g.fleche(SX + 2 * A + 12, SY + A, DX - 12, SY + A, { p: s(.24, .34), e: 5 });
      D.forEach((li, i) => li.forEach((v, j) => { const x = DX + j * B_, y = DY + i * B_, vise = i === 1 && j === 1, n = i * 4 + j, q = vise ? vif(entre(p, .54, .60)) : vif(entre(p, .58 + n * .008, .66 + n * .008)); g.pixel(x, y, B_, { fond: 'rgba(16,38,26,.07)', o: entre(p, .28, .34) * (1 - Math.min(1, q)), contour: vise ? { c: C.fleur, e: 3.5 } : null }); if (q > .1) g.pixel(x, y, B_, { fond: gris(v), v: fr(v), t: 24 * Math.min(1, q), e: q, contour: vise ? { c: C.fleur, e: 4 } : null }); }));
      g.carte(12, 338, 488, 150, { o: entre(p, .32, .38) }); g.texte('Le pixel encadré en jaune', 34, 376, { t: 25, gras: true, c: C.sauge, o: entre(p, .32, .38) }); const f = [S[0][0], S[0][1], S[1][0], S[1][1]], w = [9, 3, 3, 1];
      g.calcul([{ s: '(', o: on(0) }, ...f.map((v, i) => ({ s: `${i ? ' + ' : ''}${w[i]} × ${v}`, o: on(i) })), { s: ') ÷ 16 ≈ ', o: lisse(.49, .52, p) }, { s: fr(D[1][1]), gras: true, c: C.limbe, o: lisse(.52, .55, p) }], 34, 420, { t: 23.5, a: 'gauche' }); g.texte('Le plus proche compte le plus.', 34, 464, { t: 25, o: lisse(.56, .60, p) }); return;
    }
    if (k === 3) {
      const o = 1 - entre(p, 0, .10); g.avec({ o }, () => ancien(g)); const e = s(.02, .20);
      NIV.forEach((n, i) => {
        const nom = String(n.garde), d = V.degradations['recadrage_' + nom], der = i === 3, x = 8 + i * 224, l = 212, a = der ? .56 : .10 + i * .15, q = der ? 1 : s(a, a + .20), r = entre(p, a + (der ? 0 : .06), a + .26), f = doux(r), im = 'deg_recadrage_' + nom.replace('.', '_'), t = der ? entre(p, a - .06, a) : 1; if (q <= 0) return;
        g.avec({ o: Math.min(1, q * 1.5), y: (1 - q) * 30 }, () => { if (der) g.photo(im, mele(PH.x, S4[0], e), mele(PH.y, S4[1], e), mele(PH.l, l, e), mele(PH.l, l, e)); else g.photo(im, x, 70, l, l); g.texte(pc(n.garde) + ' du côté', x + l / 2, 46, { t: 26, gras: true, a: 'centre', o: t }); g.texte(`${n.cote} pixels de côté`, x + l / 2, 316, { t: 24, c: C.sauge, a: 'centre', o: t });
          g.jauge(x, 336, l, 22, d.confiance * f, { o: t }); g.texte(pc(d.confiance, 1), x + l / 2, 404, { t: 40, gras: true, a: 'centre', o: t }); g.texte(d.classe, x + l / 2, 436, { t: 24, c: C.sauge, a: 'centre', o: t }); });
      }); g.texte('Confiance du modèle livré, sur la même feuille (photo de validation).', 450, 482, { t: 23, c: C.sauge, a: 'centre', o: entre(p, .82, .90) }); return;
    }
    const o = 1 - entre(p, 0, .10); g.avec({ o, y: (1 - o) * 16 }, () => { NIV.forEach((n, i) => { const nom = String(n.garde), d = V.degradations['recadrage_' + nom], x = 8 + i * 224; g.photo('deg_recadrage_' + nom.replace('.', '_'), x, 70, 212, 212); g.texte(pc(n.garde) + ' du côté', x + 106, 46, { t: 26, gras: true, a: 'centre' }); g.texte(`${n.cote} pixels de côté`, x + 106, 316, { t: 24, c: C.sauge, a: 'centre' }); g.jauge(x, 336, 212, 22, d.confiance); g.texte(pc(d.confiance, 1), x + 106, 404, { t: 40, gras: true, a: 'centre' }); g.texte(d.classe, x + 106, 436, { t: 24, c: C.sauge, a: 'centre' }); }); g.texte('Confiance du modèle livré, sur la même feuille (photo de validation).', 450, 482, { t: 23, c: C.sauge, a: 'centre' }); });
    const y = (i) => 38 + i * 58, z = entre(p, .72, .80); g.carte(12, y(6) - 32, 876, 64, { o: z, fond: '#fdf3d3', ombre: false, r: 20 });
    BARRES.forEach(([f, n, v], i) => { const a = .04 + i * .08, q = doux(entre(p, a, a + .24)), m = f === 'recadrage', t = entre(p, a, a + .08); g.texte(n, 262, y(i) + 9, { t: 26, gras: m, a: 'droite', o: t }); g.jauge(284, y(i) - 15, 470, 30, v * q, { o: t, c: m ? C.fleur : null }); g.texte(fr(v, 3), 868, y(i) + 12, { t: 34, gras: true, a: 'droite', o: t }); });
    g.texte('Score : note moyenne des cinq états, de 0 à 1. Réseau : MobileNetV3-Large.', 450, 468, { t: 24, c: C.sauge, a: 'centre', o: entre(p, .78, .86) });
  },
};
/** L'image finale de l'étape 2, sans la photo : elle s'efface au début de l'étape 3. */
function ancien(g) { const vide = Object.create(g); vide.photo = () => {}; recadrage.dessiner(vide, 2, 1); }
