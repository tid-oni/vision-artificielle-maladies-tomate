// Nos deux tests : le laboratoire (0,992) et le web (0,314), les erreurs comptées une par une, puis l'intervalle à 95 %.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, mele, lisse, fr, pc, borne } from '../dessin.js';

const moyenne = (m) => m.reduce((a, b) => a + b, 0) / m.length, compte = (m) => { const total = m.flat().reduce((a, b) => a + b, 0), justes = m.reduce((s, l, i) => s + l[i], 0); return { total, justes, erreurs: total - justes, malades: m[3].reduce((s, v, j) => s + (j === 3 ? 0 : v), 0), saines: m[3].reduce((a, b) => a + b, 0) }; };
const LABO = { nom: 'Laboratoire', f: moyenne(V.f1.interne), ...compte(V.confusion.interne), de: .985, a: .998 }, WEB = { nom: 'Web', f: moyenne(V.f1.web), ...compte(V.confusion.web), de: .272, a: .355 };      // les intervalles viennent du rapport (tableau du modèle livré)
const HASARD = .20, HAUT = 62, HV = 346, VX = [84, 318], VL = 196, niv = (s) => HAUT + HV * (1 - s);          // hasard : environ 0,20 (rapport)

/** Une échelle, deux verres. n : les deux niveaux ; m : visibilité des deux nombres. */
function verres(g, n, m, hasard = 0) {
  for (const s of [0, .5, 1]) { g.texte(fr(s, s === .5 ? 1 : 0), 52, niv(s) + 8, { t: 23, c: C.sauge, a: 'droite' }); g.trait(62, niv(s), VX[1] + VL, niv(s), {}); }
  [LABO, WEB].forEach((d, i) => { const x = VX[i]; g.texte(d.nom, x + VL / 2, 40, { t: 28, gras: true, a: 'centre' }); g.verre(x, HAUT, VL, HV, n[i]); g.texte(`${fr(d.total)} photos`, x + VL / 2, 438, { t: 24, c: C.sauge, a: 'centre', o: 1 - lisse(0, .3, m[i]) }); g.texte(fr(d.f, 3), x + VL / 2, 466, { t: 58, gras: true, a: 'centre', c: i ? C.brique : C.limbe, o: lisse(.3, 1, m[i]) }); });
  if (hasard > 0) { const y = niv(HASARD); g.trait(VX[1] - 14, y, mele(VX[1] - 14, 540, hasard), y, { c: C.fleur, e: 4, tirets: [2, 9] }); g.calcul([{ s: 'Hasard : ', gras: true }, 'environ 0,20'], 552, y + 9, { t: 25, a: 'gauche', o: lisse(.6, 1, hasard) }); }
}
/** Les feuilles saines déclarées malades : combien, sur combien. */
function saines(g, d, y, p, mauvais) { const e = doux(entre(p, 0, .6)), m = lisse(.3, .8, p); g.avec({ o: Math.min(1, e * 1.4), x: (1 - e) * 30 }, () => { g.carte(556, y, 332, 120); g.calcul([{ s: fr(d.malades), t: 46, gras: true, c: mauvais ? C.brique : C.limbe }, { s: `  sur ${fr(d.saines)}, ${d === LABO ? 'laboratoire' : 'web'}`, t: 25, gras: true }], 580, y + 50, { a: 'gauche' }); g.texte('feuilles saines dites', 580, y + 80, { t: 24, c: C.sauge }); g.texte('malades à tort', 580, y + 106, { t: 24, c: C.sauge }); g.signe(!mauvais, 850, y + 84, 34, { p: m }); }); }

// ---- une perle par photo : 1 083 = 57 × 19 et 473 = 43 × 11, sans trou
const PAS = 12.6, GRILLES = [{ d: LABO, col: 57, lig: 19, x: 16, y: 48, src: VX[0], v: LABO.f }, { d: WEB, col: 43, lig: 11, x: 16, y: 346, src: VX[1], v: WEB.f }];
const fract = (x) => x - Math.floor(x);
/** Toutes les perles d'une grille, colonne par colonne ; les erreurs sont les dernières. vol : du verre à la grille ; rouge : de 0 à 1, les erreurs se colorent. */
function perles(g, G, vol, rouge, o = 1) {
  const { col, lig, d } = G, n = d.total, k = g.c, lots = [[], []]; for (let i = 0; i < n; i++) {
    const c = Math.floor(i / lig), l = i % lig, e = doux(borne(vol * 1.5 - .5 * c / col)), x1 = G.x + (c + .5) * PAS, y1 = G.y + (l + .5) * PAS, a = fract(i * .6180339), b = fract(i * .7548776), x0 = G.src + 10 + a * (VL - 20), y0 = niv(0) - 8 - b * (HV * G.v - 14), rang = i - d.justes;
    lots[rang >= 0 && rang < rouge * d.erreurs ? 1 : 0].push(mele(x0, x1, e), mele(y0, y1, e) - Math.sin(Math.PI * e) * 26);
  }
  k.save(); k.globalAlpha *= o; [C.eau, C.tomate].forEach((f, j) => { const m = lots[j]; for (const [dx, dy, r, c] of [[0, 0, 5.1, f], [-1.6, -1.8, 1.4, 'rgba(255,255,255,.75)']]) { k.fillStyle = c; k.beginPath(); for (let i = 0; i < m.length; i += 2) { k.moveTo(m[i] + dx + r, m[i + 1] + dy); k.arc(m[i] + dx, m[i + 1] + dy, r, 0, 7); } k.fill(); } }); k.restore();
}
function comptes(g, o, e) {
  [[GRILLES[0], 36, 752, 122], [GRILLES[1], 334, 576, 390]].forEach(([G, yt, x, y], i) => {
    g.calcul([{ s: G.d.nom, gras: true, t: 27 }, { s: `   ${fr(G.d.total)} photos, une perle par photo`, c: C.sauge, t: 24 }], 16, yt, { a: 'gauche', o }); g.texte(fr(G.d.erreurs), x, y, { t: 72, gras: true, c: C.brique, o: e }); g.texte('erreurs', x, y + 34, { t: 27, gras: true, c: C.brique, o: e }); g.texte(`${fr(G.d.justes)} justes`, x, y + 70, { t: 24, c: C.limbe, gras: true, o: e });
    const [u, w] = i ? [738, y] : [x, y + 124]; g.texte(pc(G.d.erreurs / G.d.total, i ? 0 : 1), u, w, { t: 44, gras: true, o: e }); g.texte('d’erreurs', u, w + 34, { t: 24, c: C.sauge, o: e });
  });
}

// ---- l'intervalle : on retire au sort, on recalcule, on recommence
const TIRAGES = [[0, 2, 2, 4, 5, 5], [1, 1, 3, 4, 0, 3], [5, 2, 0, 0, 3, 4]], SX = (s) => 56 + s * 788, vignette = (g, i, x, y, l, o) => g.photo('vignettes', x, y, l, l, { o, r: 13, vue: [(i % 5) / 5 + .004, (i > 4 ? 1 : 0) / 4 + .004, .192, .242] });
function intervalle(g, p) {
  const o = lisse(.12, .24, p); g.texte('Nos photos', 16, 38, { t: 25, gras: true, c: C.sauge, o }); g.texte('Un tirage au sort', 490, 38, { t: 25, gras: true, c: C.sauge, o: lisse(.24, .32, p) }); for (let i = 0; i < 6; i++) vignette(g, i, 16 + i * 66, 52, 60, o);
  g.fleche(424, 82, 474, 82, { p: doux(entre(p, .22, .34)) }); const f = borne((p - .26) / .36) * 3, t = Math.min(2, Math.floor(f)), q = p > .62 ? 1 : f - t;
  TIRAGES[t].forEach((s, i) => { const e = doux(entre(q, i * .05, i * .05 + .45)); if (p > .26) vignette(g, s, mele(16 + s * 66, 490 + i * 66, e), 52 + Math.sin(Math.PI * e) * 16, 60, Math.min(1, e * 4) * (t < 2 ? 1 - lisse(.88, 1, q) : 1)); });
  g.texte('Certaines sortent deux fois, d’autres jamais. On recalcule, puis on recommence.', 450, 152, { t: 23, a: 'centre', c: C.encre, o: lisse(.44, .54, p) });
  g.avec({ o: lisse(.14, .30, p) }, () => { g.carte(8, 182, 884, 306); g.texte('Intervalle à 95 %', 34, 224, { t: 27, gras: true, c: C.limbe });
    for (let i = 0; i <= 5; i++) { const x = SX(i / 5); g.trait(x, 246, x, 434, { o: .7 }); g.texte(fr(i / 5, i % 5 ? 1 : 0), x, 466, { t: 23, c: C.sauge, a: 'centre' }); } g.trait(SX(0), 434, SX(1), 434, { c: 'rgba(16,38,26,.35)' }); });
  [[LABO, 292, C.eau, C.limbe], [WEB, 382, C.tomate, C.brique]].forEach(([d, y, c, ct], i) => {
    const a = .56 + i * .12, pose = vif(entre(p, a - .04, a + .10)), e = doux(entre(p, a + .04, a + .18)), m = lisse(a + .08, a + .18, p), x0 = SX(mele(d.f, d.de, e)), x1 = SX(mele(d.f, d.a, e)), k = g.c;
    g.trait(SX(0), y, SX(1), y, { o: .9 * lisse(.16, .3, p), e: 1.5 }); k.save(); k.globalAlpha *= Math.min(1, e * 2); k.fillStyle = c; k.globalAlpha *= .38; k.beginPath(); k.roundRect(x0 - 2, y - 17, x1 - x0 + 4, 34, 8); k.fill(); k.restore(); for (const x of [x0, x1]) g.trait(x, y - 17, x, y + 17, { c: ct, e: 3, o: Math.min(1, e * 2) }); g.perle(SX(d.f), y - (1 - pose) * 40, i ? 10 : 7, { fond: c, o: Math.min(1, pose * 2) });
    const s = [{ s: `${d.nom} : ${fr(d.f, 3)}`, gras: true, c: ct }, { s: `   entre ${fr(d.de, 3)} et ${fr(d.a, 3)}`, c: C.encre }]; g.calcul(s, i ? SX(d.a) + 18 : SX(d.de) - 18, y - 14, { t: 25, a: i ? 'gauche' : 'droite', o: m });
  });
}

export const mesures = {
  titre: 'Le laboratoire contre le web : scores, erreurs et intervalles', vivant: true, images: ['vignettes'],
  etapes: [
    { t: 0, phrase: 'Un seul score pour les deux tests, de 0 à 1 : le macro-F1. 1 veut dire parfait.' },
    { t: 5, phrase: 'Au laboratoire, sur des photos jamais vues : 0,992. Presque parfait.' },
    { t: 6, phrase: 'Sur les photos du web : 0,314. C’est mieux que le hasard, mais très insuffisant.' },
    { t: 10, phrase: 'Comptons les erreurs : 7 sur 1 083 au laboratoire, 288 sur 473 sur le web.' },
    { t: 11, phrase: 'Avec d’autres photos, le score bougerait un peu. 95 % des scores recalculés sont dans la barre.' },
  ],
  dessiner(g, k, p) {
    if (k <= 2) {
      const a = k === 0 ? 0 : k === 1 ? doux(entre(p, .10, .70)) : 1, b = k === 2 ? doux(entre(p, .06, .46)) : 0; verres(g, [a * LABO.f, b * WEB.f], [k === 0 ? 0 : k === 1 ? lisse(.42, .58, p) : 1, k === 2 ? lisse(.28, .42, p) : 0], k === 2 ? doux(entre(p, .42, .62)) : 0);
      const o = k === 0 ? 1 : k === 1 ? 1 - lisse(.02, .2, p) : 0; g.avec({ o }, () => { g.carte(556, 62, 332, 346); g.texte('Le macro-F1', 580, 108, { t: 29, gras: true, c: C.limbe }); g.lignes('Chaque état reçoit une note de 0 à 1.', 580, 150, 290, { t: 25 }); g.lignes('Le macro-F1 est la moyenne des 5 notes.', 580, 230, 290, { t: 25 }); g.trait(580, 288, 864, 288); g.lignes('Tous les états comptent autant, même les plus rares.', 580, 326, 290, { t: 25 }); });
      if (k) { saines(g, LABO, 62, k === 1 ? entre(p, .60, .92) : 1, false); if (k === 2) saines(g, WEB, 194, entre(p, .60, .92), true); } return;
    }
    if (k === 3) {
      if (p < .16) g.avec({ o: 1 - lisse(.0, .14, p) }, () => { verres(g, [LABO.f, WEB.f], [1, 1], 1); saines(g, LABO, 62, 1, false); saines(g, WEB, 194, 1, true); });
      const v = entre(p, .10, .52), o = lisse(.02, .14, p); GRILLES.forEach((G, i) => perles(g, G, v, entre(p, .58 + i * .06, .64 + i * .20), o)); comptes(g, lisse(.44, .54, p), lisse(.74, .86, p)); return;
    }
    if (p < .16) g.avec({ o: 1 - lisse(0, .14, p) }, () => { GRILLES.forEach((G) => perles(g, G, 1, 1)); comptes(g, 1, 1); }); intervalle(g, p);
  },
};
