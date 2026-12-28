// Dans le téléphone : la photo suit une tige et passe par six stations, de l'appareil photo à la réponse.
import { V } from '../valeurs.js';
import { photo } from '../images.js';
import { C, entre, doux, vif, lisse, mele, teinte, fr, pc } from '../dessin.js';

const NOMS = ['Photo', 'Redressement', '224 × 224', 'Réseau', 'Confiance', 'Réponse'], SX = (i) => 98 + i * 140.8, PAS = 140.8, RAIL = 404, COTE = 224;
const ZOOM = { l: 143, c: 91, n: 8 }, P = V.photos.alternariose, TETE = 56;
const CARTES = [[112, 304, 126], [56, 459, 106], [28, 593, 86], [14, 706, 68], [7, 805, 52]];
const milieu = (g, s, x, y, o = {}) => g.texte(s, x, y, { t: 23, c: C.sauge, a: 'centre', ...o }), titre = (g, s, x, y, o = 1) => g.texte(s, x, y, { t: 35, gras: true, o });

/** Une petite feuille de la tige (illustration), son pied en (x, y). */
function feuillette(g, x, y, t, r, e = 1) { const i = photo('dessus_saine'); if (!i || e <= .01) return; g.avec({ e, r, cx: x, cy: y }, () => g.c.drawImage(i, x - t * .374, y - t * .925, t * .748, t)); }
/** Le signe de chaque station, tracé dans un carré de côté 2 r. */
function icone(g, i, x, y, r, c, o = 1) {
  if (o <= .003) return; const k = g.c, R = (a, b, l, h, q) => { k.beginPath(); k.roundRect(a, b, l, h, q); }; k.save(); k.globalAlpha *= o; k.translate(x, y); k.scale(r / 50, r / 50); k.strokeStyle = k.fillStyle = c; k.lineWidth = Math.max(4.6, 100 / r);
  if (i === 0) { R(-25, -15, 50, 35, 8); k.stroke(); R(-10, -23, 20, 9, 3); k.fill(); k.beginPath(); k.arc(0, 3, 9, 0, 7); k.stroke(); }
  if (i === 1) { k.beginPath(); k.arc(0, 0, 20, -.5, 4.2); k.stroke(); k.beginPath(); k.moveTo(-19, -25); k.lineTo(-9, -17.5); k.lineTo(-19, -8); k.stroke(); R(-8, -8, 16, 16, 3); k.fill(); }
  if (i === 2) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { R(-24 + a * 17, -24 + b * 17, 14, 14, 3); k.fill(); }
  if (i === 3) { const A = [-15, 0, 15], B = [-9, 9]; k.lineWidth *= .55; for (const a of A) for (const b of B) { k.beginPath(); k.moveTo(-22, a); k.lineTo(0, b); k.lineTo(22, 0); k.stroke(); } for (const [X, l] of [[-22, A], [0, B], [22, [0]]]) for (const Y of l) { k.beginPath(); k.arc(X, Y, 6, 0, 7); k.fill(); } }
  if (i === 4) [46, 14, 24].forEach((l, j) => { R(-23, -20 + j * 15, l, 9, 4.5); k.fill(); });
  if (i === 5) { R(-25, -21, 50, 34, 10); k.stroke(); k.beginPath(); k.moveTo(-8, 13); k.lineTo(-14, 25); k.lineTo(5, 13); k.closePath(); k.fill(); k.beginPath(); k.moveTo(-10, -4); k.lineTo(-3, 3); k.lineTo(11, -11); k.stroke(); }
  k.restore();
}
/** La tige et ses stations. e : 0 en grand, 1 posée en bas. fait : stations finies (nombre à virgule). ici : la station en cours. */
function tige(g, e, fait, ici, q) {
  const A = mele(62, 0, e), cy = mele(250, RAIL, e), r = mele(50, 19, e), f = (x) => cy + A * Math.cos(Math.PI * (x - SX(0)) / PAS), pts = [], n = 90, x0 = 30, x1 = SX(5); for (let i = 0; i <= n; i++) { const x = mele(x0, x1, i / n); pts.push([x, f(x)]); }
  for (let i = 0; i < 5; i++) { const x = SX(i) + PAS * .5, s = i % 2 ? 1 : -1; feuillette(g, x, f(x), mele(74, 28, e), s > 0 ? mele(2.5, 2.2, e) : mele(-.5, .95, e)); }
  g.courbe(pts, { c: C.clair, e: mele(11, 8, e) }); const but = ici ? SX(ici - 1 + q) : mele(x0, SX(0), q); if (ici >= 0) g.courbe(pts, { c: C.eau, e: mele(11, 8, e), p: (but - x0) / (x1 - x0) });
  NOMS.forEach((nom, i) => {
    const x = SX(i), y = f(x), vert = lisse(0, 1, fait - i), actif = i === ici && vert < 1, k = g.c; k.save(); k.shadowColor = 'rgba(16,38,26,.16)'; k.shadowBlur = 12 * g.e; k.shadowOffsetY = 4 * g.e; k.fillStyle = C.blanc; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); k.shadowColor = 'transparent'; k.lineWidth = mele(4, 3.2, e); k.strokeStyle = C.clair; k.stroke(); k.restore();
    icone(g, i, x, y, r, C.limbe, 1 - vert); if (vert > 0) { g.perle(x, y, r * vif(vert) * 1.02); g.signe(true, x, y, r * 1.05, { p: entre(vert, .35, 1), c: C.blanc }); }
    if (actif && q > .5) { k.save(); k.globalAlpha *= entre(q, .7, 1) * (1 - vert); k.lineWidth = 4.5; k.strokeStyle = C.fleur; k.beginPath(); k.arc(x, y, r + 5, 0, 7); k.stroke(); k.restore(); }
    const o = { t: mele(25, 23, e), gras: true, c: teinte(C.sauge, C.encre, i < ici ? 1 : i === ici ? q : 0) }; if (i % 2) milieu(g, nom, x, y - 68, { ...o, o: 1 - entre(e, .05, .4) }); milieu(g, nom, x, y + mele(88, 58, e), { ...o, o: i % 2 ? entre(e, .7, 1) : 1 });
  });
}
/** La vignette ronde qui voyage de station en station. */
function voyage(g, de, q, r90) { if (q <= 0 || q >= 1) return; const o = Math.min(entre(q, 0, .12), 1 - entre(q, .9, 1)), x = mele(SX(de), SX(de + 1), doux(q)), y = RAIL - Math.sin(doux(q) * Math.PI) * 26, k = g.c; k.save(); k.globalAlpha *= o; k.fillStyle = C.fleur; k.beginPath(); k.arc(x, y, 25, 0, 7); k.fill(); k.beginPath(); k.arc(x, y, 21, 0, 7); k.clip(); const i = photo('deg_reference'); k.translate(x, y); if (r90) k.rotate(-Math.PI / 2); if (i) k.drawImage(i, -23, -23, 46, 46); k.restore(); }
function cadre(g) { const k = g.c; k.save(); k.fillStyle = 'rgba(255,255,255,.42)'; k.beginPath(); k.roundRect(11, 14, 878, 476, 54); k.fill(); k.lineWidth = 4; k.strokeStyle = C.encre; k.stroke(); k.fillStyle = C.encre; for (const [x, l] of [[610, 92], [722, 48]]) { k.beginPath(); k.roundRect(x, 8, l, 7, 3); k.fill(); } k.restore(); }
/** Les quatre coins du viseur. */
function viseur(g, cx, cy, d, o) { if (o <= 0) return; const k = g.c; k.save(); k.globalAlpha *= o; k.strokeStyle = C.fleur; k.lineWidth = 5; for (const a of [-1, 1]) for (const b of [-1, 1]) { k.beginPath(); k.moveTo(cx + a * d, cy + b * (d - 34)); k.lineTo(cx + a * d, cy + b * d); k.lineTo(cx + a * (d - 34), cy + b * d); k.stroke(); } k.restore(); }

const CX = 212, CY = 200, T0 = 256;                      // la grande photo, à gauche
const quart = -Math.PI / 2, posee = (g, r, f) => g.avec({ r, cx: CX, cy: CY }, f), grande = (g, o = {}) => g.photo('photo_alternariose', CX - T0 / 2, CY - T0 / 2, T0, T0, o);
const texte1 = (g, o, o2 = o) => { titre(g, 'La photo', 420, 142, o); g.texte('Appareil photo ou galerie', 420, 184, { t: 26, c: C.sauge, o }); g.etiquette('Ici, elle est couchée', 420, 240, { t: 25, fond: C.fleur, a: 'gauche', o: o2 }); };
const texte2 = (g, o, o2 = o) => { titre(g, 'Le redressement', 420, 142, o); g.texte('Remise dans le bon sens', 420, 184, { t: 26, c: C.sauge, o }); g.signe(true, 436, 240, 30, { p: o2 }); g.texte('Elle est droite', 462, 249, { t: 27, gras: true, c: C.limbe, o: o2 }); };

function prise(g, p) {                                    // la photo sort du flou, comme une mise au point
  viseur(g, CX, CY, 146, entre(p, .22, .34)); const n = 1 - lisse(0, 1, entre(p, .34, .72)), a = doux(entre(p, .24, .42)); if (a > 0) g.avec({ o: Math.min(1, a * 1.4), e: mele(.82, 1, a), cx: CX, cy: CY }, () => posee(g, quart, () => g.trouble('photo_alternariose', CX - T0 / 2, CY - T0 / 2, T0, T0, n)));
  texte1(g, entre(p, .3, .42), entre(p, .7, .8));
}
function redresse(g, p) {
  const e = doux(entre(p, .2, .58)), o = 1 - entre(p, .02, .12); viseur(g, CX, CY, 146, 1 - entre(p, .06, .18)); posee(g, quart * (1 - e), () => grande(g)); texte1(g, o); texte2(g, entre(p, .14, .26), entre(p, .6, .74));
  const f = entre(p, .16, .26) * (1 - entre(p, .62, .74)); if (f > 0) { const k = g.c, a = -2.75, b = a + 1.25 * Math.max(.02, e), R = 166; k.save(); k.globalAlpha *= f; k.strokeStyle = C.fleur; k.lineWidth = 7; k.beginPath(); k.arc(CX, CY, R, a, b); k.stroke(); const x = CX + R * Math.cos(b), y = CY + R * Math.sin(b), d = b + Math.PI / 2; k.beginPath(); k.moveTo(x - 17 * Math.cos(d - .6), y - 17 * Math.sin(d - .6)); k.lineTo(x, y); k.lineTo(x - 17 * Math.cos(d + .6), y - 17 * Math.sin(d + .6)); k.stroke(); k.restore(); }
}
const D3 = { x: 88, y: 46 };                              // la photo de 224 pixels, dessinée avec une unité par pixel
function regles(g, o) { if (o <= 0) return; const { x, y } = D3, b = y + COTE + 18, a = x - 18; for (const [u, v, w, z] of [[x, b, x + COTE, b], [x, b - 6, x, b + 6], [x + COTE, b - 6, x + COTE, b + 6], [a, y, a, y + COTE], [a - 6, y, a + 6, y], [a - 6, y + COTE, a + 6, y + COTE]]) g.trait(u, v, w, z, { c: C.sauge, e: 2.6, o }); milieu(g, `${COTE} pixels`, x + COTE / 2, b + 32, { t: 25, gras: true, c: C.encre, o }); g.avec({ r: -Math.PI / 2, cx: a - 13, cy: y + COTE / 2 }, () => milieu(g, `${COTE} pixels`, a - 13, y + COTE / 2, { t: 25, gras: true, c: C.encre, o })); }
function pixels(g, p, o) {
  if (o <= 0) return; const { x, y } = D3, q = doux(entre(p, .4, .62)), u = ZOOM.n, X0 = x + ZOOM.c, Y0 = y + ZOOM.l, X = mele(X0, 430, q), Y = mele(Y0, 94, q), l = mele(u, 168, q), k = g.c; k.save(); k.globalAlpha *= o;
  k.lineWidth = 3.2; k.strokeStyle = C.fleur; k.beginPath(); k.roundRect(X0 - 4, Y0 - 4, u + 8, u + 8, 3); k.stroke(); if (q > 0) { g.trait(X0 + u + 4, Y0 - 4, X, Y + 4, { c: C.fleur, e: 2.5 }); g.trait(X0 + u + 4, Y0 + u + 4, X, Y + l - 4, { c: C.fleur, e: 2.5 }); g.photo('deg_reference', X, Y, l, l, { net: false, r: mele(1, 12, q), vue: [ZOOM.c / COTE, ZOOM.l / COTE, u / COTE, u / COTE] }); for (let i = 1; i < u; i++) { const s = i * l / u; g.trait(X + s, Y, X + s, Y + l, { c: 'rgba(255,255,255,.34)', e: 1.2, o: q }); g.trait(X, Y + s, X + l, Y + s, { c: 'rgba(255,255,255,.34)', e: 1.2, o: q }); } } k.restore();
}
function calculs(g, a, b) { const n = COTE * COTE; g.calcul([`${COTE} × ${COTE}  =  `, { s: `${fr(n)} pixels`, gras: true, c: C.limbe }], 430, 306, { t: 27, a: 'gauche', o: a }); g.calcul([`${fr(n)} × 3  =  `, { s: `${fr(n * 3)} nombres`, gras: true, c: C.limbe }], 430, 348, { t: 27, a: 'gauche', o: b }); }
const texte3 = (g, o) => { titre(g, 'La bonne taille', 430, 72, o); }, motPixel = (g, o) => { g.texte('Une case,', 620, 170, { t: 26, c: C.sauge, o }); g.texte('un pixel', 620, 203, { t: 26, gras: true, c: C.sauge, o }); };
function taille(g, p) {
  texte2(g, 1 - entre(p, .02, .12)); const e = doux(entre(p, .1, .3)), t = mele(T0, COTE, e), x = mele(CX - T0 / 2, D3.x, e), y = mele(CY - T0 / 2, D3.y, e); g.photo('photo_alternariose', x, y, t, t); g.photo('deg_reference', x, y, t, t, { o: entre(p, .24, .34), ombre: false });
  regles(g, entre(p, .28, .38)); texte3(g, entre(p, .16, .26)); pixels(g, p, entre(p, .36, .42)); motPixel(g, entre(p, .58, .66)); calculs(g, entre(p, .66, .74), entre(p, .76, .84));
}
const NET = { t: 148, x: 52, y: 206 };
function cartes(g, p) {                                   // les vraies cartes de notre réseau, de plus en plus petites
  CARTES.forEach(([n, x, t], i) => {
    const a = .26 + i * .115, q = vif(entre(p, a, a + .16)), av = i ? CARTES[i - 1] : [0, NET.x + NET.t / 2, NET.t], x0 = av[1] + av[2] / 2 + (i ? 7 : 3), x1 = x - t / 2 - 6; g.fleche(x0, NET.y, x1, NET.y, { p: entre(p, a - .05, a + .03), pointe: false, e: 5, c: C.eau });
    const v = entre(p, a - .06, a + .04); if (v > 0 && v < 1) g.perle(mele(x0, x1, v), NET.y, 9);
    if (q > 0) g.avec({ e: mele(.5, 1, q), o: entre(p, a, a + .06), cx: x, cy: NET.y }, () => [2, 1, 0].forEach((j) => g.photo(`carte_${n}_${j}`, x - t / 2 + j * 5, NET.y - t / 2 - j * 7, t, t, { r: t * .14, ombre: !j })));
    milieu(g, `${n} × ${n}`, x, 318, { t: 24, gras: true, c: C.encre, o: entre(p, a + .05, a + .12) });
  });
}
const texte4 = (g, o, o2 = o) => { titre(g, 'MobileNetV3-Large', NET.x, 74, o); g.texte(`${fr(V.parametres.retenu)} nombres appris`, 848, 72, { t: 26, gras: true, a: 'droite', c: C.limbe, o: o2 }); };
function reseau(g, p) {
  const e = doux(entre(p, .06, .26)), t = mele(COTE, NET.t, e); g.photo('deg_reference', mele(D3.x, NET.x, e), mele(D3.y, NET.y - NET.t / 2, e), t, t, { r: mele(24, 20, e) });
  const s = 1 - entre(p, .02, .12); if (s > 0) { regles(g, s); texte3(g, s); pixels(g, 1, s); motPixel(g, s); calculs(g, s, s); }
  milieu(g, `${COTE} × ${COTE}`, NET.x + NET.t / 2, 318, { t: 24, gras: true, c: C.encre, o: entre(p, .2, .28) });
  texte4(g, entre(p, .14, .24), entre(p, .72, .82)); cartes(g, p); milieu(g, 'De vraies cartes de notre réseau, pour cette feuille', 450, 354, { o: entre(p, .8, .88) });
}
const J5 = { x: 512, l: 238 }, SEUIL = V.seuil, Y5 = (i) => 122 + i * 45, B5 = { x: 56, y: 98, t: 212 };
function barres(g, p, o = 1) {
  if (o <= 0) return; g.avec({ o }, () => { V.classes.forEach(({ nom }, i) => { const a = .22 + i * .04, q = entre(p, a, a + .08), v = P.p[i] * doux(entre(p, .4, .66)), grand = P.p[i] > .5; g.texte(nom, 312, Y5(i) + 8, { t: 25, gras: grand, o: q }); g.jauge(J5.x, Y5(i) - 11, J5.l, 23, v, { o: q }); g.texte(P.p[i] < .001 ? '< 0,1 %' : pc(P.p[i], 1), 856, Y5(i) + 9, { t: grand ? 29 : 24, gras: grand, c: grand ? C.limbe : C.sauge, a: 'droite', o: entre(p, .4, .5) }); });
    const s = doux(entre(p, .7, .82)), x = J5.x + J5.l * SEUIL; g.trait(x, 100, x, mele(100, 326, s), { c: C.fleur, e: 4.5, tirets: [2, 9], o: Math.min(1, s * 4) }); g.etiquette(`Seuil : ${pc(SEUIL, 1)}`, x, 347, { t: 24, fond: C.fleur, o: entre(p, .78, .87) }); });
}
function confiance(g, p) {
  const s = 1 - entre(p, .02, .12); texte4(g, s); if (s > 0) g.avec({ o: s }, () => { cartes(g, 1); milieu(g, `${COTE} × ${COTE}`, NET.x + NET.t / 2, 318, { t: 24, gras: true, c: C.encre }); milieu(g, 'De vraies cartes de notre réseau, pour cette feuille', 450, 354); });
  const e = doux(entre(p, .08, .28)), t = mele(NET.t, B5.t, e); g.photo('deg_reference', mele(NET.x, B5.x, e), mele(NET.y - NET.t / 2, B5.y, e), t, t, { r: 20 }); titre(g, 'Cinq confiances', B5.x, 74, entre(p, .16, .26)); barres(g, p);
}
const BR = [{ y: 32, nom: 'Confiance assez haute : réponse', dire: 'Alternariose', v: P.confiance, c: C.limbe, image: 'deg_reference' }, { y: 204, nom: 'Trop basse : pas de réponse', dire: 'Résultat incertain', v: V.refus.confiance, c: '#7a5600', image: 'photo_incertaine' }];
function branches(g, p) {
  const s = 1 - entre(p, .02, .12); titre(g, 'Cinq confiances', B5.x, 74, s); barres(g, 1, s); const nx = 122, ny = 194, nait = vif(entre(p, .1, .24));
  BR.forEach((b, i) => {
    const a = .2 + i * .3, cy = b.y + 78, q = doux(entre(p, a, a + .16)), c = i ? C.fleur : C.eau; g.fleche(nx + 40, ny, 240, cy, { p: entre(p, a, a + .12), courbe: i ? .16 : -.16, c, e: 7, pointe: false });
    g.avec({ o: Math.min(1, q * 1.5), x: (1 - q) * 40 }, () => { g.carte(240, b.y, 618, 156, { r: 30 }); g.c.save(); g.c.fillStyle = c; g.c.beginPath(); g.c.arc(240, cy, 8, 0, 7); g.c.fill(); g.c.restore(); });
    const l = { x: 262, y: b.y + 18, t: 120 }; if (i) g.photo(b.image, l.x, l.y, l.t, l.t, { r: 18, o: q }); else { const e = doux(entre(p, .04, .3)), t = mele(B5.t, l.t, e); g.photo(b.image, mele(B5.x, l.x, e), mele(B5.y, l.y, e), t, t, { r: 19 }); }
    const o = entre(p, a + .08, a + .16), m = doux(entre(p, a + .12, a + .26)), jx = 408, jl = 300, jy = b.y + 114; g.texte(b.nom, jx, b.y + 42, { t: 25, c: C.sauge, o }); g.texte(b.dire, jx, b.y + 90, { t: 39, gras: true, c: b.c, o: entre(p, a + .2, a + .28) });
    g.jauge(jx, jy, jl, 20, b.v * m, { o, c: i ? C.fleur : null }); const x = jx + jl * SEUIL; g.trait(x, jy - 6, x, jy + 26, { c: C.encre, e: 3.5, o }); g.texte(pc(b.v, 1), 838, jy + 20, { t: 30, gras: true, a: 'droite', c: b.c, o }); const w = entre(p, a + .22, a + .3); if (i) g.texte('?', 812, b.y + 62, { t: 52, gras: true, a: 'centre', c: b.c, o: w }); else g.signe(true, 812, b.y + 48, 44, { p: w });
  });
  g.avec({ e: nait, o: entre(p, .1, .16), cx: nx, cy: ny }, () => { const k = g.c, d = k.createLinearGradient(nx - 40, ny - 58, nx + 40, ny + 58); d.addColorStop(0, '#12422a'); d.addColorStop(1, C.eau); k.save(); k.fillStyle = d; k.shadowColor = 'rgba(4,30,17,.34)'; k.shadowBlur = 22 * g.e; k.shadowOffsetY = 9 * g.e; k.beginPath(); k.arc(nx, ny, 60, 0, 7); k.fill(); k.shadowColor = 'transparent'; k.lineWidth = 2; k.strokeStyle = 'rgba(255,255,255,.5)'; k.beginPath(); k.arc(nx, ny, 55, 0, 7); k.stroke(); k.restore(); milieu(g, 'seuil', nx, ny - 8, { t: 24, c: C.blanc }); milieu(g, pc(SEUIL, 1), nx, ny + 21, { t: 28, gras: true, c: C.blanc }); });
}

const SCENES = [null, prise, redresse, taille, reseau, confiance, branches];
export const telephone = {
  titre: 'De la photo à la réponse, dans le téléphone', vivant: true,
  images: ['photo_alternariose', 'deg_reference', 'photo_incertaine', 'dessus_saine', ...CARTES.flatMap(([n]) => [0, 1, 2].map((i) => `carte_${n}_${i}`))],
  etapes: [
    { t: 0, phrase: 'Six stations sur une tige. Tout se passe dans le téléphone, sans Internet.' },
    { t: 6, phrase: 'On photographie une feuille, ou on choisit une image. Pour l’exemple, elle est couchée.' },
    { t: 6, phrase: 'Le téléphone tourne la photo dans le bon sens. C’est le redressement.' },
    { t: 8, phrase: 'La photo est réduite à 224 × 224 pixels. Un pixel a 3 nombres : rouge, vert et bleu.' },
    { t: 8, phrase: 'Le réseau calcule des cartes, de plus en plus petites. Elles résument ce qui compte dans la photo.' },
    { t: 8, phrase: 'Les cinq scores deviennent cinq confiances. Le seuil est la confiance minimale pour répondre.' },
    { t: 9, phrase: 'Au-dessus du seuil, l’application répond. En dessous, elle préfère dire : « Résultat incertain ».' },
  ],
  dessiner(g, k, p) {
    cadre(g); const e = k ? (k === 1 ? doux(entre(p, 0, .24)) : 1) : 0, va = entre(p, 0, .16), bout = k === 6 ? entre(p, .84, .92) : entre(p, .86, .95);
    tige(g, e, k ? k - 1 + bout : 0, k ? k - 1 : -1, va); if (k > 1) voyage(g, k - 2, va, k === 2);
    const o = k ? 1 - entre(p, 0, .08) : 1; if (k < 2) { milieu(g, 'De la photo à la réponse', 450, 74, { t: 35, gras: true, c: C.encre, o }); g.etiquette('Tout se passe dans le téléphone, sans Internet', 450, 446, { t: 25, o }); }
    if (k) SCENES[k](g, p);
  },
};
