// Le masque de saturation : séparer la feuille et le fond avec une règle simple, puis poser la question au modèle.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, mele, lisse, teinte, fr, pc } from '../dessin.js';
import { photo } from '../images.js';

const SEUIL = .2, [F, B, T] = V.saturation, M = V.masque, R = 'deg_reference', GRIS = 'rgb(127,127,127)';
const hexa = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''), CANAUX = [['Rouge', '#c8503a'], ['Vert', '#2f8f57'], ['Bleu', '#3f7fae']];
/** Le petit pixel choisi : un cadre jaune sur la photo. */
function repere(g, x, y, l, [i, j], o = 1, t = 11) { if (o <= .003) return; const k = g.c, u = l / 224, X = x + (j + .5) * u, Y = y + (i + .5) * u; k.save(); k.globalAlpha *= o; k.lineWidth = 3.5; k.strokeStyle = C.fleur; k.shadowColor = 'rgba(6,23,14,.6)'; k.shadowBlur = 7 * g.e; k.beginPath(); k.roundRect(X - t, Y - t, 2 * t, 2 * t, 6); k.stroke(); k.restore(); }
/** Le calcul (max − min) ÷ max, morceau par morceau. q : 0 à 1. */
const calcul = (g, d, x, y, q, o = 1, t = 33) => { const f = (a) => lisse(a, a + .16, q); return g.calcul([{ s: `(${d.max} − ${d.min})`, o: f(0) }, { s: ` ÷ ${d.max}`, o: f(.28) }, { s: '  ≈  ', o: f(.56) }, { s: fr(d.s, 3), gras: true, c: d.s >= SEUIL ? C.limbe : C.encre, o: f(.7) }], x, y, { t, a: 'gauche', o }); };
// deux mises en place du même panneau : u = 0 (étape 1), u = 1 (étape 2, plus haut, pour laisser la place à la règle)
const pano = (u) => ({ photo: [mele(12, 12, u), mele(44, 14, u), mele(412, 316, u)], tuile: [mele(456, 366, u), mele(84, 52, u), mele(136, 124, u)], v: { x: mele(640, 540, u), y: mele(80, 48, u), l: mele(70, 72, u), pas: mele(86, 122, u), h: mele(200, 158, u) }, calc: [mele(480, 366, u), mele(471, 318, u)] });
const melange = (a, b, q) => a.map((v, i) => Math.round(mele(v, b[i], q)));

function panneau(g, P, d, q, { o = 1, avant = null, ch = 1, nom } = {}) {                         // d : le pixel ; avant, ch : passage de l'ancien pixel au nouveau
  const rvb = avant ? melange(avant.rvb, d.rvb, ch) : d.rvb, [x, y, l] = P.tuile, n = entre(q, .30, .55), m = entre(q, .52, .66); g.avec({ o }, () => {
    g.pixel(x, y, l, { fond: `rgb(${rvb})`, e: vif(entre(q, .10, .32)) }); g.texte('Un pixel', x + l / 2, y + l + 32, { t: 25, gras: true, a: 'centre', o: entre(q, .2, .32) }); g.texte(nom, x + l / 2, y + l + 62, { t: 25, gras: true, a: 'centre', c: C.sauge, o: entre(q, .2, .32) * (avant ? Math.abs(ch * 2 - 1) : 1) });
    CANAUX.forEach(([c, t], i) => { const X = P.v.x + i * P.v.pas, bas = P.v.y + P.v.h, a = lisse(i * .2, i * .2 + .6, n), M_ = d.rvb[i] === d.max, m_ = d.rvb[i] === d.min, e = m * (avant ? lisse(.6, 1, ch) : 1);
      g.verre(X, P.v.y, P.v.l, P.v.h, rvb[i] / 255 * a, { c: t, o: Math.min(1, n * 4) * o }); g.texte(fr(d.rvb[i]), X + P.v.l / 2, bas + 34, { t: 30, gras: true, a: 'centre', o: Math.min(1, n * 4) }); g.texte(c, X + P.v.l / 2, bas + 62, { t: 24, c: C.sauge, a: 'centre', o: Math.min(1, n * 4) });
      if (M_ || m_) g.etiquette(M_ ? 'max' : 'min', X + P.v.l / 2, P.v.y - 24, { t: 23, fond: M_ ? C.fleur : C.pale, o: e, marge: 12 }); });
  });
}
const RX = 40, RL = 820, RY = 418;                                                                  // la règle de 0 à 1
function regle(g, p, o = 1) {
  if (o <= .003) return; const s = RX + RL * SEUIL, k = g.c; g.avec({ o }, () => {
    k.save(); k.beginPath(); k.roundRect(RX, RY, RL * p, 26, 13); k.clip(); k.fillStyle = '#cdbfbd'; k.fillRect(RX, RY, RL * SEUIL, 26); const f = k.createLinearGradient(s, 0, RX + RL, 0); f.addColorStop(0, '#b9ddc2'); f.addColorStop(1, '#2f8f57'); k.fillStyle = f; k.fillRect(s, RY, RL, 26); k.fillStyle = 'rgba(255,255,255,.35)'; k.fillRect(RX, RY + 4, RL, 4); k.restore();
    const q = entre(p, .7, 1); g.trait(s, RY - 16, s, RY + 40, { c: C.encre, e: 4, o: q }); g.texte('0', RX, RY + 62, { t: 24, a: 'centre', gras: true, o: q }); g.texte('1', RX + RL, RY + 62, { t: 24, gras: true, a: 'centre', o: q }); g.texte('seuil 0,20', s, RY - 32, { t: 24, gras: true, a: 'centre', o: q });
    g.texte('fond', RX + RL * .1, RY + 62, { t: 24, a: 'centre', gras: true, c: C.sauge, o: q }); g.texte('feuille', RX + RL * .6, RY + 62, { t: 24, a: 'centre', c: C.limbe, gras: true, o: q });
  });
}
const pose = (g, d, x0, y0, q, o = 1) => { if (q <= 0) return; const e = doux(q), X = RX + RL * d.s; g.goutte(mele(x0, X, e), mele(y0, RY + 11, e) - Math.sin(e * Math.PI) * 26, 19, { fond: hexa(d.rvb), o: o * Math.min(1, q * 6) }); g.texte(fr(d.s, 3), X, RY - 32, { t: 26, gras: true, a: 'centre', o: o * entre(q, .8, 1) }); };

// le bord de la feuille : 25 vrais pixels, leur saturation, puis le masque écrit case par case
const BM = V.bord_masque, GS = { x: 366, y: 62, c: 50 }, GM = { x: 668, y: 62, c: 43 }, COUL = ['rgb(14,40,27)', 'rgb(185,236,195)'];
const cadreBord = (g, [x, y, l], o) => repere(g, x, y, l, [BM.origine[0] + 2, BM.origine[1] + 2], o, 9);
const pasBord = (p) => { if (p < .38) return [0, entre(p, .20, .38)]; const x = Math.min(23.999, entre(p, .38, .95) * 24), i = Math.floor(x); return [i + 1, p >= .95 ? 1 : x - i]; };
function bord(g, p, avecPhoto = true) {
  const Q = pano(1).photo, [x, y, l] = Q, u = l / 224, [r, c] = BM.origine, s = 1 - entre(p, 0, .07), e = doux(entre(p, .05, .20)), [i, q] = pasBord(p), a = Math.floor(i / 5), b = i % 5, i0 = Math.max(0, i - 1), v = BM.rvb[a][b], sat = BM.s[a][b], m = BM.masque[a][b], M_ = Math.max(...v), m_ = Math.min(...v);
  if (avecPhoto) { g.photo(R, x, y, l, l); repere(g, x, y, l, B.origine, s); cadreBord(g, Q, entre(p, .03, .08)); }
  if (s > 0) g.avec({ o: s }, () => { panneau(g, pano(1), B, 1, { nom: 'du fond', o: s }); g.trait(x + (B.origine[1] + .5) * u + 13, y + B.origine[0] * u, 366, 114, { c: C.fleur, e: 3 }); calcul(g, B, ...pano(1).calc, 1); pose(g, F, 0, 0, 1); pose(g, B, 0, 0, 1); });
  regle(g, 1); if (e <= 0) return; const cc = mele(u, GS.c, e), X = mele(x + c * u, GS.x, e), Y = mele(y + r * u, GS.y, e), pret = lisse(.16, .22, p), glisse = doux(entre(q, 0, .35)), col = i ? mele(i0 % 5, b, glisse) : 0, lig = i ? mele(Math.floor(i0 / 5), a, glisse) : 0;
  if (avecPhoto) { g.trait(x + (c + 5) * u + 5, y + r * u - 5, X, Y + 5, { c: C.fleur, e: 2.5, o: e * .8 }); g.trait(x + (c + 5) * u + 5, y + (r + 5) * u + 5, X, Y + 5 * cc - 5, { c: C.fleur, e: 2.5, o: e * .8 }); }
  g.texte('Saturation', GS.x + 2, 44, { t: 25, gras: true, c: C.sauge, o: pret }); g.texte('Masque', GM.x + 2, 44, { t: 25, gras: true, c: C.sauge, o: pret });
  BM.rvb.forEach((li, A) => li.forEach((w, D) => { const n = A * 5 + D, vu = n < i || (n === i && q > .30); g.pixel(X + D * cc, Y + A * cc, cc, { fond: `rgb(${w})`, v: vu ? fr(BM.s[A][D], 2) : null, t: 19.5 }); const gx = GM.x + D * GM.c, gy = GM.y + A * GM.c, z = n < i ? 1 : n === i ? entre(q, .55, .95) : 0; if (z < 1) g.pixel(gx, gy, GM.c, { fond: 'rgba(16,38,26,.07)', o: pret }); if (z > 0) g.pixel(gx, gy, GM.c, { fond: COUL[BM.masque[A][D]], v: String(BM.masque[A][D]), t: 23, e: vif(z) }); }));
  const k = g.c; k.save(); k.globalAlpha *= pret; k.lineWidth = 4; k.strokeStyle = C.fleur; k.shadowColor = 'rgba(6,23,14,.45)'; k.shadowBlur = 6 * g.e; for (const [G, t] of [[GS, 9], [GM, 8]]) { k.beginPath(); k.roundRect(G.x + col * G.c, G.y + lig * G.c, G.c, G.c, t); k.stroke(); } k.restore();
  const lent = i ? 1 : 0, o = lent ? 1 : entre(q, .02, .22), S0 = BM.s[Math.floor(i0 / 5)][i0 % 5], sx = RX + RL * mele(S0, sat, i ? doux(entre(q, .10, .5)) : 1); g.calcul([`(${M_} − ${m_}) ÷ ${M_}  ≈  `, { s: fr(sat, 2), gras: true, o: lent ? 1 : entre(q, .22, .34) }], GS.x + 2, 352, { t: 25, a: 'gauche', o });
  g.etiquette(m ? 'feuille : on écrit 1' : 'fond : on écrit 0', GM.x + 107, 344, { t: 23, fond: m ? '#c6ead0' : '#dde8e0', c: m ? C.limbe : C.encre, o: lent ? 1 : entre(q, .50, .62) }); g.goutte(sx, RY + 11, 19, { fond: hexa(v), o: lent ? 1 : entre(q, .28, .40) });
}

/** La photo coupée en deux calques transparents, avec le vrai masque (préparé une seule fois). */
let calques = null;
function couper() {
  if (calques) return calques; const a = photo(R), m = photo('masque'); if (!a || !m) return null; const lire = (im) => { const t = document.createElement('canvas'); t.width = t.height = 224; const k = t.getContext('2d', { willReadFrequently: true }); k.drawImage(im, 0, 0, 224, 224); return [t, k, k.getImageData(0, 0, 224, 224)]; };
  const [t1, k1, d1] = lire(a), [t2, k2, d2] = lire(a), [, , dm] = lire(m); for (let i = 0; i < dm.data.length; i += 4) { const f = dm.data[i + 1] > 138; d1.data[i + 3] = f ? 255 : 0; d2.data[i + 3] = f ? 0 : 255; } k1.putImageData(d1, 0, 0); k2.putImageData(d2, 0, 0); return (calques = [t1, t2]);
}
const TROIS = [12, 310, 608].map((x) => [x, 52, 280]), CENTRE = [240, 40, 420], DEUX = [[24, 52, 408], [468, 52, 408]];
const REP = [['Photo entière', R, M.entiere], ['Feuille seule', 'feuille_seule', M.feuille], ['Fond seul', 'fond_seul', M.fond]], COLS = [12, 318, 624].map((x) => [x, 50, 264]);
const NIVEAUX = [['Sans le fond', .917, C.eau, 'feuille_seule'], ['Sans la feuille', .348, C.fleur, 'fond_seul'], ['Au hasard', .196, '#8fa197', null]];
const entreP = (a, b, q) => a.map((v, i) => mele(v, b[i], q));

export const masque = {
  titre: 'La feuille, ou le fond ?', vivant: true,
  images: [R, 'saturation', 'masque', 'feuille_seule', 'fond_seul'],
  etapes: [
    { t: 0, phrase: 'Le modèle lit-il la feuille, ou le fond de la photo ? Pour le savoir, séparons les deux.' },
    { t: 9, phrase: 'Saturation : couleur vive, ou grise ? On compare le plus grand et le plus petit des trois nombres.' },
    { t: 10, phrase: 'Le fond est presque gris : 0,030. Notre règle : à partir de 0,20, on compte le pixel comme feuille.' },
    { t: 14, phrase: 'Au bord de la feuille, 25 vrais pixels. À partir de 0,20, on écrit 1 : feuille. Sinon 0 : fond.' },
    { t: 10, phrase: 'La même règle partout. Sa limite : le masque oublie une partie des taches brunes, presque grises.' },
    { t: 6, phrase: 'On coupe la photo en deux. La partie retirée devient un gris moyen.' },
    { t: 9, phrase: 'Sur cette feuille, avec le fond seul, le modèle se trompe. Et il est très sûr de lui !' },
    { t: 9, phrase: 'Sur toutes les photos, le fond seul fait mieux que le hasard. Il contient un indice : un défaut de la base.' },
  ],
  dessiner(g, k, p) {
    const s = (a, b) => doux(entre(p, a, b));
    if (k <= 1) {
      const e = k ? s(0, .16) : 0, P = pano(0), [x, y, l] = entreP([230, 30, 440], P.photo, e), o = 1 - entre(p, 0, .08) * k; g.photo(R, x, y, l, l);
      g.avec({ o }, () => { g.texte('La feuille ?', 116, 170, { t: 34, gras: true, a: 'centre', c: C.limbe }); g.fleche(116, 190, 330, 262, { c: C.fleur, e: 6, courbe: .28 }); g.texte('Ou le fond ?', 784, 300, { t: 34, gras: true, a: 'centre' }); g.fleche(784, 320, 610, 420, { c: C.fleur, e: 6, courbe: -.28 }); }); if (!k) return;
      const q = entre(p, .10, 1); repere(g, x, y, l, F.origine, entre(p, .14, .20)); const u = l / 224, [tx, ty, tl] = P.tuile, lien = s(.16, .28); g.trait(x + F.origine[1] * u + 13, y + F.origine[0] * u, mele(x + F.origine[1] * u + 13, tx, lien), mele(y + F.origine[0] * u, ty + tl / 2, lien), { c: C.fleur, e: 3, o: Math.min(1, lien * 3) });
      panneau(g, P, F, q, { nom: 'de la feuille' }); g.carte(456, 392, 432, 98, { o: entre(p, .60, .66) }); g.texte('Saturation du pixel', 480, 430, { t: 25, gras: true, c: C.sauge, o: entre(p, .60, .66) }); calcul(g, F, ...P.calc, entre(p, .64, .90)); return;
    }
    if (k === 2) {
      const e = s(.06, .20), P = pano(e), [x, y, l] = P.photo, u = l / 224, ch = doux(entre(p, .30, .44)), pt = [mele(F.origine[0], B.origine[0], ch), mele(F.origine[1], B.origine[1], ch)]; g.photo(R, x, y, l, l); repere(g, x, y, l, pt); const [tx, ty, tl] = P.tuile; g.trait(x + (pt[1] + .5) * u + 13, y + pt[0] * u, tx, ty + tl / 2, { c: C.fleur, e: 3 });
      panneau(g, P, ch > .5 ? B : F, 1, { avant: F, ch: ch > .5 ? ch : 1, nom: ch > .5 ? 'du fond' : 'de la feuille' });
      g.carte(456, 392, 432, 98, { o: 1 - entre(p, 0, .06) }); g.texte('Saturation du pixel', 480, 430, { t: 25, gras: true, c: C.sauge, o: 1 - entre(p, 0, .06) }); calcul(g, F, ...P.calc, 1, 1 - entre(p, .28, .34)); if (p > .44) calcul(g, B, ...P.calc, entre(p, .46, .66));
      regle(g, s(.16, .28), entre(p, .14, .18)); pose(g, F, 640, 306, entre(p, .24, .34)); pose(g, B, 640, 306, entre(p, .68, .80)); return;
    }
    if (k === 3) return bord(g, p); k -= 1; const Q = pano(1).photo;                                // l'étape 3 est la règle, pixel par pixel ; les suivantes sont décalées
    if (k === 3) {
      const o = 1 - entre(p, 0, .08), e = s(.03, .18), [x, y, l] = entreP(Q, TROIS[0], e); 
      [['saturation', .14], ['masque', .36]].forEach(([n, a], i) => { const q = s(a, a + .14), [X, Y, L] = entreP(i ? TROIS[1] : TROIS[0], TROIS[i + 1], q); if (q <= 0) return; const w = entre(p, a + .08, a + .24); g.avec({ o: Math.min(1, q * 4) }, () => { if (i) g.photo('saturation', X, Y, L, L); g.passer(i ? 'saturation' : R, n, X, Y, L, L, w); }); });
      g.photo(R, x, y, l, l); if (o > 0) g.avec({ o }, () => bord(g, 1, false)); if (p > .36 && p < .52) g.photo('saturation', ...TROIS[1], TROIS[1][2]); cadreBord(g, Q, o);
      ['Photo', 'Saturation', 'Masque'].forEach((m, i) => g.texte(m, TROIS[i][0] + 4, 38, { t: 26, gras: true, c: C.sauge, o: entre(p, [.12, .24, .46][i], [.18, .30, .52][i]) }));
      const a = entre(p, .58, .64); g.avec({ o: a, y: (1 - doux(a)) * 20 }, () => { g.carte(608, 352, 280, 138); g.texte(pc(M.part, 1), 632, 418, { t: 48, gras: true, c: C.limbe }); g.texte('des pixels gardés', 632, 458, { t: 25 }); });
      const b = entre(p, .74, .80); TROIS.forEach((t) => repere(g, ...t, T.origine, b, 15)); g.avec({ o: b, y: (1 - doux(b)) * 20 }, () => { g.carte(12, 352, 578, 138); g.pixel(30, 370, 102, { fond: `rgb(${T.rvb})`, contour: { c: C.fleur, e: 4 } }); g.texte('Un pixel de tache brune', 156, 398, { t: 26, gras: true }); g.calcul([`(${T.max} − ${T.min}) ÷ ${T.max}  ≈  `, { s: fr(T.s, 3), gras: true, c: C.brique }], 156, 436, { t: 27, a: 'gauche' }); g.texte('Moins que 0,20 : compté comme fond.', 156, 472, { t: 24, c: C.brique }); }); return;
    }
    if (k === 4) {
      const o = 1 - entre(p, 0, .10); g.avec({ o }, () => { ['Photo', 'Saturation', 'Masque'].forEach((m, i) => g.texte(m, TROIS[i][0] + 4, 38, { t: 26, gras: true, c: C.sauge })); TROIS.slice(1).forEach((t, i) => { g.photo(['saturation', 'masque'][i], ...t, t[2]); }); TROIS.forEach((t, i) => i && repere(g, ...t, T.origine, 1, 15));
        g.carte(608, 352, 280, 138); g.texte(pc(M.part, 1), 632, 418, { t: 48, gras: true, c: C.limbe }); g.texte('des pixels gardés', 632, 458, { t: 25 }); g.carte(12, 352, 578, 138); g.pixel(30, 370, 102, { fond: `rgb(${T.rvb})`, contour: { c: C.fleur, e: 4 } }); g.texte('Un pixel de tache brune', 156, 398, { t: 26, gras: true }); g.calcul([`(${T.max} − ${T.min}) ÷ ${T.max}  ≈  `, { s: fr(T.s, 3), gras: true, c: C.brique }], 156, 436, { t: 27, a: 'gauche' }); g.texte('Moins que 0,20 : compté comme fond.', 156, 472, { t: 24, c: C.brique }); });
      const e = s(.04, .24), c = entreP(TROIS[0], CENTRE, e), q = s(.32, .72), gr = lisse(0, 1, entre(p, .44, .74)), w = couper(); if (q <= 0 || !w) { g.photo(R, ...c, c[2]); repere(g, ...c, T.origine, o, 15); if (!w && q > 0) [0, 1].forEach((i) => { const [x, y, l] = entreP(CENTRE, DEUX[i], q); g.photo(['feuille_seule', 'fond_seul'][i], x, y, l, l, { o: q }); }); return; }
      [1, 0].forEach((i) => { const [x, y, l] = entreP(CENTRE, DEUX[i], q), h = Math.sin(q * Math.PI) * 8 * (i ? 1 : -1); g.avec({ y: h, r: Math.sin(q * Math.PI) * .012 * (i ? 1 : -1), cx: x + l / 2, cy: y + l / 2 }, () => { if (gr > 0) g.carte(x, y, l, l, { fond: GRIS, o: gr }); g.dans(x, y, l, l, 24, () => g.c.drawImage(w[i], x, y, l, l)); }); g.texte(['La feuille seule', 'Le fond seul'][i], DEUX[i][0] + DEUX[i][2] / 2, 38, { t: 28, gras: true, a: 'centre', o: entre(p, .66, .78) }); }); return;
    }
    if (k === 5) {
      g.avec({ o: 1 - entre(p, 0, .08) }, () => ['La feuille seule', 'Le fond seul'].forEach((m, i) => g.texte(m, DEUX[i][0] + DEUX[i][2] / 2, 38, { t: 28, gras: true, a: 'centre' })));
      const q0 = s(.12, .28); g.photo(R, ...entreP([12, 74, 264], COLS[0], q0), 264, { o: Math.min(1, q0 * 1.6) }); [1, 0].forEach((i) => { const c = entreP(DEUX[i], COLS[i + 1], s(.02, .20)); g.photo(['feuille_seule', 'fond_seul'][i], ...c, c[2]); });
      REP.forEach(([n, , d], i) => { const ok = d.classe === M.entiere.classe, a = .24 + i * .18, q = doux(entre(p, a + .04, a + .22)), [x, , l] = COLS[i], o = entre(p, a, a + .06); g.texte(n, x + l / 2, 36, { t: 26, gras: true, a: 'centre', c: C.sauge, o: entre(p, .16, .24) }); g.jauge(x, 336, l, 24, d.confiance * q, { c: ok ? null : C.tomate, o }); g.texte(pc(d.confiance, 1), x + l / 2, 412, { t: 44, gras: true, a: 'centre', o, c: ok ? C.encre : C.brique });
        const w = g.largeur(d.classe, 28, true); g.texte(d.classe, x + l / 2 + 18, 456, { t: 28, gras: true, a: 'centre', o, c: ok ? C.limbe : C.brique }); g.signe(ok, x + l / 2 - w / 2 - 6, 447, 28, { p: entre(p, a + .14, a + .24) }); }); return;
    }
    const o = 1 - entre(p, 0, .10); g.avec({ o }, () => { g.photo(R, ...COLS[0], 264); REP.forEach(([n, , d], i) => { const ok = d.classe === M.entiere.classe, [x, , l] = COLS[i], w = g.largeur(d.classe, 28, true); g.texte(n, x + l / 2, 36, { t: 26, gras: true, a: 'centre', c: C.sauge }); g.jauge(x, 336, l, 24, d.confiance, { c: ok ? null : C.tomate }); g.texte(pc(d.confiance, 1), x + l / 2, 412, { t: 44, gras: true, a: 'centre', c: ok ? C.encre : C.brique }); g.texte(d.classe, x + l / 2 + 18, 456, { t: 28, gras: true, a: 'centre', c: ok ? C.limbe : C.brique }); g.signe(ok, x + l / 2 - w / 2 - 6, 447, 28); }); });
    const y0 = 66, h = 300, ax = entre(p, .14, .24); [0, .5, 1].forEach((v) => { const Y = y0 + h * (1 - v); g.texte(fr(v, v === .5 ? 1 : 0), 44, Y + 8, { t: 24, gras: true, a: 'droite', c: C.sauge, o: ax }); g.trait(58, Y, mele(58, 888, doux(ax)), Y, { o: ax, tirets: v ? [3, 9] : null }); });
    NIVEAUX.forEach(([n, v, c, im], i) => { const X = 84 + i * 272, a = .26 + i * .14, q = doux(entre(p, a, a + .22)), e = s(.03 + i * .02, .22 + i * .02), Y = y0 + h * (1 - v * q); g.verre(X, y0, 132, h, v * q, { c, r: 26, o: entre(p, .14, .24) });
      if (im) { const d = entreP(COLS[i + 1], [X + 146, y0 + h - 104, 104], e); g.photo(im, ...d, d[2], { r: mele(24, 18, e) }); } else g.avec({ o: entre(p, .5, .58) }, () => { g.carte(X + 146, y0 + h - 104, 104, 104, { r: 18 }); g.texte('?', X + 198, y0 + h - 28, { t: 68, gras: true, a: 'centre', c: C.sauge }); }); g.texte(fr(v, 3), X + 146, y0 + h - 115, { t: 39, gras: true, o: entre(p, a, a + .06) }); g.texte(n, X, 408, { t: 28, gras: true, o: entre(p, .18, .28) }); });
    g.carte(12, 432, 876, 58, { o: entre(p, .72, .80) }); g.texte('Score : note moyenne des cinq états, de 0 à 1. Toutes nos photos de validation.', 450, 469, { t: 24, a: 'centre', o: entre(p, .72, .80) });
  },
};
