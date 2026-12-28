// Les erreurs du modèle : la table des réponses au laboratoire puis sur le web, les trois confusions, et le calcul des notes F1.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, mele, lisse, fr, pc, teinte, lisible } from '../dessin.js';

const LABO = V.confusion.interne, WEB = V.confusion.web, somme = (l) => l.reduce((a, b) => a + b, 0), colonne = (m, j) => somme(m.map((l) => l[j])), LIG = LABO.map(somme), LIGW = WEB.map(somme), TOTAL = somme(LIG), TOTALW = somme(LIGW), justes = (m) => somme(m.map((l, i) => l[i]));
const NOMS = V.classes.map((c) => c.nom), COURTS = ['Altern.', 'Clado.', 'Mildiou', 'Saine', 'Septo.'];
const A = 0, M = 2, RA = colonne(WEB, A), RM = colonne(WEB, M);                          // les deux réponses qui attirent tout
const VP = WEB[A][A], FPS = WEB.map((l) => l[A]).filter((_, i) => i !== A), FNS = WEB[A].filter((_, j) => j !== A), FP = somme(FPS), FN = somme(FNS), F1 = 2 * VP / (2 * VP + FP + FN), F1S = V.f1.web, MACRO = somme(F1S) / 5;
const B = { x: 186, y: 128, l: 82, h: 66 };                                               // le coin de la table, la largeur et la hauteur d'une case

const fond = (v, total, juste) => (v === 0 ? '#e9f0eb' : juste ? teinte('#cfe8d5', '#1c7440', v / total) : teinte('#f8d9d1', '#d63a1e', Math.min(1, v / total * 1.15)));
function cellule(g, i, j, v, total, { e = 1, o = 1 } = {}) {
  if (e <= .01 || o <= .003) return; const k = g.c, m = 2.5, x = B.x + j * B.l + m, y = B.y + i * B.h + m, l = B.l - 2 * m, h = B.h - 2 * m, f = fond(v, total, i === j); g.avec({ e, o, cx: x + l / 2, cy: y + h / 2 }, () => {
    k.fillStyle = f; k.beginPath(); k.roundRect(x, y, l, h, 12); k.fill(); const d = k.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, 'rgba(255,255,255,.22)'); d.addColorStop(.45, 'rgba(255,255,255,0)'); d.addColorStop(1, 'rgba(6,23,14,.06)'); k.fillStyle = d; k.fill();
    g.texte(fr(v), x + l / 2, y + h / 2 + 10, { t: v ? 29 : 24, gras: v > 0, a: 'centre', c: v ? lisible(f) : C.sauge });
  });
}
/** La table. m : les nombres ; voir(i, j) : la visibilité d'une case ; tete : visibilité des noms. */
function table(g, m, voir = null, tete = null, echelle = null) {
  const total = m.map(somme); g.texte('Réponse du modèle', B.x + 2.5 * B.l, 28, { t: 25, gras: true, a: 'centre', c: C.sauge }); g.texte('Vrai état', 16, 112, { t: 25, gras: true, c: C.sauge });
  for (let i = 0; i < 5; i++) { const o = tete ? tete('c', i) : 1; g.photo('photo_' + V.classes[i].cle, B.x + (i + .5) * B.l - 23, 38, 46, 46, { r: 13, o, ombre: false }); g.texte(COURTS[i], B.x + (i + .5) * B.l, 112, { t: 23, a: 'centre', o }); g.texte(NOMS[i], 16, B.y + (i + .5) * B.h + 8, { t: 24, o: tete ? tete('l', i) : 1 }); }
  m.forEach((l, i) => l.forEach((v, j) => cellule(g, i, j, v, total[i], { o: voir ? voir(i, j) : 1, e: echelle ? echelle(i, j) : 1 })));
}
const cadre = (g, i, j, ni, nj, o, c = C.fleur) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= Math.min(1, o); k.lineWidth = 4.5; k.strokeStyle = c; k.shadowColor = 'rgba(6,23,14,.35)'; k.shadowBlur = 6 * g.e; k.beginPath(); k.roundRect(B.x + j * B.l, B.y + i * B.h, nj * B.l, ni * B.h, 15); k.stroke(); k.restore(); };
const PX = 616, titre = (g, s, y, o = 1, c = C.encre) => g.texte(s, PX, y, { t: 28, gras: true, o, c });
const cle = (g, y, o) => { g.avec({ o }, () => { const k = g.c; [[C.limbe, 'Diagonale : juste', true], [C.tomate, 'Ailleurs : erreur', false]].forEach(([c, s, ok], i) => { k.fillStyle = c; k.beginPath(); k.roundRect(PX, y + i * 48, 36, 34, 9); k.fill(); g.signe(ok, PX + 18, y + 17 + i * 48, 20, { c: C.blanc }); g.texte(s, PX + 50, y + 26 + i * 48, { t: 25 }); }); }); };
const bilan = (g, nom, m, total, o) => { const e = total - justes(m); g.texte(nom, PX, 156, { t: 32, gras: true, o }); g.texte(fr(e), PX, 226, { t: 66, gras: true, c: C.brique, o }); g.texte(`erreurs sur ${fr(total)}`, PX, 262, { t: 25, o }); };

const exemple = (g, o) => { cadre(g, 0, 0, 1, 1, o); g.texte('Exemple, première ligne :', PX, 430, { t: 24, c: C.sauge, o }); g.texte(`${LABO[0][0]} justes sur ${LIG[0]}`, PX, 462, { t: 25, gras: true, o }); };
const FAITS = [[4, 0, ['septorioses prises', 'pour l’alternariose']], [1, 2, ['cladosporioses prises', 'pour le mildiou']], [1, 1, ['seule cladosporiose', `reconnue, sur ${LIGW[1]}`]]];

export const BILAN = { dit: 'Part de ses réponses', vrai: 'Part des vrais cas' };   // les deux titres du dernier bilan
export const erreurs = {
  titre: 'Que confond le modèle ? La table des réponses et le score F1', vivant: true, images: V.classes.map((c) => 'photo_' + c.cle),
  etapes: [
    { t: 0, phrase: 'Une ligne : le vrai état. Une colonne : la réponse. Au laboratoire, presque tout est sur la diagonale.' },
    { t: 8, phrase: 'La même table sur le web. Les photos quittent la diagonale : le modèle confond les maladies.' },
    { t: 8, phrase: 'Deux réponses attirent presque tout : alternariose et mildiou. Elles ne font pourtant que 39 % des photos.' },
    { t: 10, phrase: 'Trois faits à retenir : deux grandes confusions, et une maladie presque jamais reconnue.' },
    { t: 13, phrase: 'Le F1 est la note d’un état. Il baisse quand le modèle accuse à tort, ou quand il oublie.' },
    { t: 8, phrase: 'La moyenne des cinq notes donne le macro-F1 du web : 0,314.' },
  ],
  dessiner(g, k, p) {
    if (k === 0) { table(g, LABO); bilan(g, 'Au laboratoire', LABO, TOTAL, 1); cle(g, 296, 1); exemple(g, 1); return; }
    if (k === 1) { exemple(g, 1 - lisse(0, .1, p));
      const q = (i, j) => { const d = .10 + (i * 5 + j) * .026; return [entre(p, d, d + .05), entre(p, d + .04, d + .16)]; }; table(g, LABO, (i, j) => 1 - q(i, j)[0]); WEB.forEach((l, i) => l.forEach((v, j) => { const e = q(i, j)[1]; cellule(g, i, j, v, LIGW[i], { e: mele(.6, 1, vif(e)), o: Math.min(1, e * 4) }); }));
      bilan(g, 'Au laboratoire', LABO, TOTAL, 1 - lisse(.04, .14, p)); bilan(g, 'Sur le web', WEB, TOTALW, lisse(.74, .86, p)); cle(g, 296, 1); return;
    }
    if (k === 2) {
      const f = lisse(.04, .2, p), attire = (j) => j === A || j === M; table(g, WEB, (i, j) => (attire(j) ? 1 : 1 - .72 * f), (s, i) => (s === 'c' && !attire(i) ? 1 - .6 * f : 1)); bilan(g, 'Sur le web', WEB, TOTALW, 1 - lisse(0, .1, p)); cle(g, 296, 1 - lisse(0, .1, p));
      [A, M].forEach((j, i) => { const a = lisse(.12 + i * .08, .26 + i * .08, p); cadre(g, 0, j, 5, 1, a); g.texte(fr(j === A ? RA : RM), B.x + (j + .5) * B.l, 488, { t: 27, gras: true, a: 'centre', o: a }); }); g.texte('Total', 16, 488, { t: 24, gras: true, c: C.sauge, o: lisse(.12, .26, p) });
      const bloc = (y, a, t, s1, s2, part, c) => { const o = lisse(a, a + .1, p), n = lisse(a + .08, a + .18, p); titre(g, t, y, o); g.texte(s1, PX, y + 38, { t: 24, c: C.sauge, o }); g.calcul([s2, { s: pc(part), gras: true, t: 40, c }], PX, y + 80, { t: 24, a: 'gauche', o: n }); g.jauge(PX, y + 98, 270, 20, part * doux(entre(p, a + .08, a + .3)), { o, c }); };
      bloc(152, .34, BILAN.dit, `${RA} + ${RM} = ${RA + RM}`, `${RA + RM} ÷ ${TOTALW} ≈ `, (RA + RM) / TOTALW, C.brique); bloc(322, .58, BILAN.vrai, `${LIGW[A]} + ${LIGW[M]} = ${LIGW[A] + LIGW[M]}`, `${LIGW[A] + LIGW[M]} ÷ ${TOTALW} ≈ `, (LIGW[A] + LIGW[M]) / TOTALW, BILAN.c ?? C.limbe); return;
    }
    if (k === 3) {
      const s = 1 - lisse(0, .1, p), quand = (n) => [.10 + n * .26, .20 + n * .26], actif = (i, j) => Math.max(0, ...FAITS.map(([a, b], n) => (a === i && b === j ? lisse(...quand(n), p) : 0))), d = lisse(.06, .16, p), avant = (j) => (j === A || j === M ? 1 : .28);
      table(g, WEB, (i, j) => Math.max(mele(avant(j), .28, d), actif(i, j)), (c, i) => (c === 'c' && i !== A && i !== M ? mele(.4, 1, d) : 1)); if (s > 0) { [A, M].forEach((j) => { cadre(g, 0, j, 5, 1, s); g.texte(fr(j === A ? RA : RM), B.x + (j + .5) * B.l, 488, { t: 27, gras: true, a: 'centre', o: s }); }); g.texte('Total', 16, 488, { t: 24, gras: true, c: C.sauge, o: s });
        g.avec({ o: s }, () => { const b = (y, t, a, b2, part, c) => { titre(g, t, y); g.texte(a, PX, y + 38, { t: 24, c: C.sauge }); g.calcul([b2, { s: pc(part), gras: true, t: 40, c }], PX, y + 80, { t: 24, a: 'gauche' }); g.jauge(PX, y + 98, 270, 20, part, { c }); }; b(152, BILAN.dit, `${RA} + ${RM} = ${RA + RM}`, `${RA + RM} ÷ ${TOTALW} ≈ `, (RA + RM) / TOTALW, C.brique); b(322, BILAN.vrai, `${LIGW[A]} + ${LIGW[M]} = ${LIGW[A] + LIGW[M]}`, `${LIGW[A] + LIGW[M]} ÷ ${TOTALW} ≈ `, (LIGW[A] + LIGW[M]) / TOTALW, BILAN.c ?? C.limbe); }); }
      FAITS.forEach(([i, j, l], n) => { const [a, b] = quand(n), q = vif(entre(p, a, a + .16)), o = lisse(a, b, p), y = 128 + n * 122; g.avec({ cx: B.x + (j + .5) * B.l, cy: B.y + (i + .5) * B.h, e: 1 + .3 * (1 - q) }, () => cadre(g, i, j, 1, 1, o)); g.avec({ o, x: (1 - q) * 24 }, () => { g.texte(fr(WEB[i][j]), PX, y + 44, { t: 60, gras: true, c: C.brique }); l.forEach((t, m) => g.texte(t, PX + 2, y + 76 + m * 28, { t: 24 })); }); }); return;
    }
    if (k === 4) return note(g, p);
    return notes(g, p);
  },
};

/** La table glisse et se resserre ; à droite, le calcul de la note de l'alternariose. */
const N = { x: 112, y: 104, l: 58, h: 70 };
function note(g, p, sort = 0) {
  const e = doux(entre(p, .02, .18)), avant = { ...B }; if (e < 1) g.avec({ o: 1 - lisse(0, .10, p) }, () => { FAITS.forEach(([i, j, l], n) => { const y = 128 + n * 122; g.texte(fr(WEB[i][j]), PX, y + 44, { t: 60, gras: true, c: C.brique }); l.forEach((t, m) => g.texte(t, PX + 2, y + 76 + m * 28, { t: 24 })); }); });
  Object.assign(B, { x: mele(B.x, N.x, e), y: mele(B.y, N.y, e), l: mele(B.l, N.l, e), h: mele(B.h, N.h, e) }); const L1 = lisse(.20, .28, p), L2 = lisse(.32, .40, p), L3 = lisse(.46, .54, p), gros = 1 - lisse(0, .10, p), petit = lisse(.10, .18, p), ton = (i, j) => { const fait = FAITS.some(([a, b]) => a === i && b === j) ? 1 : .28, but = i === A && j === A ? 1 : i !== A && j === A ? mele(.28, 1, L2) : i === A ? mele(.28, 1, L3) : .28; return mele(fait, but, lisse(.04, .2, p)); };
  g.texte('Réponse du modèle', B.x + 2.5 * B.l, 28, { t: 25, gras: true, a: 'centre', c: C.sauge }); g.texte('Vrai état', 16, 112, { t: 25, gras: true, c: C.sauge, o: gros });
  for (let i = 0; i < 5; i++) { const y = B.y + (i + .5) * B.h + 8, x = B.x + (i + .5) * B.l; g.photo('photo_' + V.classes[i].cle, x - 23, mele(38, 46, e), 46, 46, { r: 13, ombre: false, o: i === A ? 1 : mele(1, .55, e) }); g.texte(COURTS[i], x, 112, { t: 23, a: 'centre', o: gros }); g.texte(NOMS[i], 16, y, { t: 24, o: gros }); g.texte(COURTS[i], 16, y, { t: 24, gras: i === A, o: petit }); }
  WEB.forEach((l, i) => l.forEach((v, j) => cellule(g, i, j, v, LIGW[i], { o: ton(i, j) }))); FAITS.forEach(([i, j]) => cadre(g, i, j, 1, 1, gros));
  cadre(g, A, A, 1, 1, L1, C.limbe); cadre(g, 1, A, 4, 1, L2, C.tomate); cadre(g, A, 1, 1, 4, L3, C.fleur); Object.assign(B, avant);
  const X = 432, q = doux(entre(p, .12, .26)); g.avec({ o: Math.min(1, q * 1.3), x: (1 - q) * 30 }, () => g.carte(X, 14, 456, 472)); const x = X + 26, o0 = lisse(.16, .24, p); g.texte('La note de l’alternariose', x, 58, { t: 29, gras: true, o: o0, c: C.limbe });
  const bloc = (y, o, c, nom, sens, m) => { g.avec({ o }, () => { const k = g.c; k.fillStyle = c; k.beginPath(); k.roundRect(x, y - 22, 8, 62, 4); k.fill(); g.calcul([{ s: `${nom}  `, gras: true }, { s: sens, c: C.sauge }], x + 24, y, { t: 24, a: 'gauche' }); g.calcul(m, x + 24, y + 35, { t: 26, a: 'gauche' }); }); }, fin = (v) => ({ s: fr(v), gras: true });
  bloc(106, L1, C.limbe, 'VP', 'vrais positifs : bien reconnues', [fin(VP)]); bloc(190, L2, C.tomate, 'FP', 'faux positifs : accusées à tort', [`${FPS.join(' + ')} = `, fin(FP)]); bloc(274, L3, C.fleur, 'FN', 'faux négatifs : oubliées', [`${FNS.join(' + ')} = `, fin(FN)]);
  const f = lisse(.60, .67, p), h = lisse(.70, .77, p), r = lisse(.79, .86, p); g.trait(x, 334, X + 430, 334, { o: f }); g.texte('F1 = 2 × VP ÷ (2 × VP + FP + FN)', x, 370, { t: 25, gras: true, o: f }); g.texte(`= 2 × ${VP} ÷ (2 × ${VP} + ${FP} + ${FN})`, x, 408, { t: 25, o: h }); g.calcul([`= ${2 * VP} ÷ ${2 * VP + FP + FN} ≈ `, { s: fr(F1, 3), gras: true, t: 40, c: C.limbe }], x, 456, { t: 25, a: 'gauche', o: r });
}
/** Les cinq notes dans cinq verres, puis leur moyenne. */
function notes(g, p) {
  if (p < .2) g.avec({ o: 1 - lisse(0, .14, p), y: -20 * lisse(0, .14, p) }, () => note(g, 1)); const y = 104, h = 250;
  F1S.forEach((v, i) => { const a = .12 + i * .07, x = [70, 226, 366, 502, 637][i], q = doux(entre(p, a, a + .16)), n = doux(entre(p, a + .06, a + .3)), o = Math.min(1, q * 1.4); g.avec({ o, y: (1 - q) * 26 }, () => { g.photo('photo_' + V.classes[i].cle, x - 30, 30, 60, 60, { r: 16, ombre: false }); g.verre(x - 45, y, 90, h, v * n); g.texte(NOMS[i], x, 388, { t: 23, a: 'centre' }); g.texte(fr(v, 3), x, 424, { t: 31, gras: true, a: 'centre', c: v < .1 ? C.brique : C.encre, o: lisse(a + .16, a + .26, p) }); }); });
  const q = doux(entre(p, .56, .72)), n = doux(entre(p, .62, .84)); g.trait(712, 40, 712, 430, { o: q }); g.avec({ o: Math.min(1, q * 1.4), y: (1 - q) * 26 }, () => { g.texte('Moyenne', 806, 56, { t: 29, gras: true, a: 'centre' }); g.texte('macro-F1', 806, 86, { t: 24, c: C.sauge, a: 'centre' }); g.verre(738, y, 136, h, MACRO * n); g.texte(fr(MACRO, 3), 806, 418, { t: 54, gras: true, a: 'centre', c: C.brique, o: lisse(.76, .86, p) }); });
  g.calcul([`(${F1S.map((v) => fr(v, 3)).join(' + ')}) ÷ 5 ≈ `, { s: fr(MACRO, 3), gras: true }], 450, 476, { t: 27, o: lisse(.66, .76, p) });
}
