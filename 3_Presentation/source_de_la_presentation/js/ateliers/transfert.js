// Le transfert d'apprentissage : un réseau qui sait déjà voir apprend nos cinq états ; puis le réglage fin, avec les vraies courbes.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, lisse, mele, borne, fr, chemin } from '../dessin.js';

const { gele: A, fin: B, zero: Z } = V.courbes, CLES = V.classes.map((c) => c.cle), FIXE = '#9fb9ac', N = 6;
const haut = (t) => { let m = 0; t.forEach((v, i) => { if (v > t[m]) m = i; }); return m; }, iA = haut(A), iB = haut(B), iZ = haut(Z);
const hex = (a, b, t) => { const f = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map((i) => Math.round(mele(f(a, i), f(b, i), borne(t))).toString(16).padStart(2, '0')).join(''); };
const mot = (g, s, x, y, o = 1, a = 'gauche') => g.texte(s, x, y, { t: 25, gras: true, c: C.sauge, o, a });

// ---------------------------------------------------------------- l'idée : deux personnes apprennent la guitare
function idee(g, o) {
  if (o <= .003) return; const x0 = 78, x1 = 850, y0 = 418, h = 300, k = g.c, pt = (f) => Array.from({ length: 61 }, (_, i) => [mele(x0, x1, i / 60), y0 - h * f(i / 60)]), a = pt((t) => .36 + .59 * (1 - Math.exp(-4.2 * t)) / (1 - Math.exp(-4.2))), b = pt((t) => .02 + .60 * t ** 1.25);
  g.avec({ o }, () => {
    g.texte('Apprendre la guitare', x0, 52, { t: 34, gras: true }); g.etiquette('idée, sans mesure', x1, 41, { t: 23, a: 'droite', c: C.sauge });
    for (const [pts, c0, c1] of [[a, 'rgba(47,143,87,.42)', 'rgba(47,143,87,.05)'], [b, '#f3cfc4', '#f1f3ee']]) { const d = k.createLinearGradient(0, y0 - h, 0, y0); d.addColorStop(0, c0); d.addColorStop(1, c1); k.fillStyle = d; k.beginPath(); k.moveTo(x0, y0); pts.forEach((q) => k.lineTo(...q)); k.lineTo(x1, y0); k.closePath(); k.fill(); }
    g.trait(x0, y0, x1 + 16, y0, { e: 3, c: 'rgba(16,38,26,.35)' }); g.trait(x0, y0, x0, 92, { e: 3, c: 'rgba(16,38,26,.35)' }); g.courbe(b, { c: C.tomate, e: 6 }); g.courbe(a, { e: 6 });
    for (const [pts, c] of [[b, C.tomate], [a, C.eau]]) { g.perle(...pts[0], 12, { fond: c }); g.perle(...pts[60], 12, { fond: c }); }
    g.texte('Cette personne joue déjà du piano.', 392, 218, { t: 26, gras: true, c: C.limbe }); g.texte('Cette personne part de zéro.', 470, 392, { t: 26, gras: true, c: C.brique });
    g.texte('temps', x1, y0 + 38, { t: 24, c: C.sauge, a: 'droite' }); g.texte('niveau', x0 + 14, 108, { t: 24, c: C.sauge });
  });
}

// ---------------------------------------------------------------- les images générales : de petits dessins simples
const DESSINS = [
  (k) => { k.fillStyle = '#cfe6d6'; k.fillRect(0, 0, 100, 100); k.fillStyle = '#ffffff'; k.beginPath(); k.arc(72, 28, 12, 0, 7); k.fill(); k.fillStyle = '#7fb592'; k.beginPath(); k.moveTo(-4, 100); k.lineTo(36, 34); k.lineTo(78, 100); k.fill(); k.fillStyle = '#4c8f66'; k.beginPath(); k.moveTo(36, 100); k.lineTo(72, 54); k.lineTo(108, 100); k.fill(); },
  (k) => { k.fillStyle = '#e6efe8'; k.fillRect(0, 0, 100, 100); k.fillStyle = '#1c7440'; k.beginPath(); k.moveTo(18, 50); k.lineTo(50, 22); k.lineTo(82, 50); k.fill(); k.fillStyle = '#ffffff'; k.fillRect(27, 50, 46, 32); k.fillStyle = '#4a6354'; k.fillRect(43, 60, 14, 22); k.fillStyle = '#a9cdb5'; k.fillRect(0, 82, 100, 18); },
  (k) => { k.fillStyle = '#dcebf0'; k.fillRect(0, 0, 100, 100); k.fillStyle = '#ffffff'; k.beginPath(); k.moveTo(48, 16); k.lineTo(48, 60); k.lineTo(20, 60); k.fill(); k.fillStyle = '#7fb592'; k.beginPath(); k.moveTo(54, 24); k.lineTo(54, 60); k.lineTo(78, 60); k.fill(); k.fillStyle = '#10261a'; k.beginPath(); k.moveTo(16, 66); k.lineTo(84, 66); k.lineTo(72, 82); k.lineTo(28, 82); k.fill(); k.fillStyle = '#8fbccb'; k.fillRect(0, 80, 100, 20); },
  (k) => { k.fillStyle = '#f6f1e2'; k.fillRect(0, 0, 100, 100); k.fillStyle = '#4a6354'; k.beginPath(); k.moveTo(24, 48); k.lineTo(26, 18); k.lineTo(44, 34); k.lineTo(56, 34); k.lineTo(74, 18); k.lineTo(76, 48); k.fill(); k.beginPath(); k.arc(50, 56, 28, 0, 7); k.fill(); k.fillStyle = '#ffffff'; k.beginPath(); k.arc(40, 52, 5.5, 0, 7); k.arc(60, 52, 5.5, 0, 7); k.fill(); k.fillStyle = '#cfe6d6'; k.beginPath(); k.moveTo(45, 64); k.lineTo(55, 64); k.lineTo(50, 70); k.fill(); },
  (k) => { k.fillStyle = '#d5e4da'; k.fillRect(0, 0, 100, 100); k.fillStyle = '#2f8f57'; k.beginPath(); k.roundRect(12, 48, 76, 24, 8); k.fill(); k.beginPath(); k.moveTo(26, 50); k.lineTo(36, 30); k.lineTo(64, 30); k.lineTo(76, 50); k.fill(); k.fillStyle = '#ffffff'; k.beginPath(); k.moveTo(34, 48); k.lineTo(40, 35); k.lineTo(49, 35); k.lineTo(49, 48); k.fill(); k.beginPath(); k.moveTo(53, 48); k.lineTo(53, 35); k.lineTo(61, 35); k.lineTo(68, 48); k.fill(); k.fillStyle = '#10261a'; k.beginPath(); k.arc(31, 73, 9, 0, 7); k.arc(69, 73, 9, 0, 7); k.fill(); },
  (k) => { k.fillStyle = '#eef3ee'; k.fillRect(0, 0, 100, 100); k.lineWidth = 7; k.strokeStyle = '#1c7440'; k.beginPath(); k.arc(68, 54, 13, -1.5, 1.6); k.stroke(); k.fillStyle = '#1c7440'; k.beginPath(); k.roundRect(24, 36, 46, 42, [4, 4, 18, 18]); k.fill(); k.fillStyle = '#b9ecc3'; k.fillRect(28, 40, 38, 6); k.lineWidth = 3.5; k.strokeStyle = '#4a6354'; k.beginPath(); k.moveTo(38, 28); k.quadraticCurveTo(33, 22, 38, 16); k.moveTo(54, 28); k.quadraticCurveTo(49, 22, 54, 16); k.stroke(); },
];
const image = (g, i, x, y, c, o = 1) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= borne(o); k.shadowColor = 'rgba(16,38,26,.20)'; k.shadowBlur = 12 * g.e; k.shadowOffsetY = 5 * g.e; k.fillStyle = C.pale; chemin(k, x, y, c, c, c * .2); k.fill(); k.shadowColor = 'transparent'; k.clip(); k.translate(x, y); k.scale(c / 100, c / 100); DESSINS[i](k); k.restore(); };
const caseIm = (i) => [18 + (i % 2) * 98, 122 + Math.floor(i / 2) * 98];

// ---------------------------------------------------------------- le réseau : des plaques d'eau, l'une après l'autre
/** x : gauche ; y : milieu ; u : échelle ; plein(i) de 0 à 1 ; gel de 0 à 1 ; bouge : petits pas ; p : pour le mouvement. */
function reseau(g, { x, y, u, plein = () => 1, gel = 0, bouge = 0, p = 0, o = 1 }) {
  for (let i = 0; i < N; i++) { const l = 74 * u, h = (300 - i * 26) * u, X = x + i * 94 * u, d = bouge * Math.sin(p * 34 + i * 1.15) * 5, Y = y - h / 2, q = borne(gel * (N + 1.5) / 1.5 - i / 1.5);
    g.verre(X, Y + d, l, h, plein(i) * .93, { o, c: hex(C.eau, FIXE, q), onde: 1 - q, r: 16 * Math.max(.7, u) });
    if (q > 0) g.avec({ o: o * q }, () => g.dans(X, Y + d, l, h, 16 * Math.max(.7, u), () => { g.c.fillStyle = 'rgba(240,245,241,.26)'; g.c.fillRect(X, Y + d, l, h); for (let j = 0; j < 3; j++) g.trait(X - 4, Y + d + h * (.34 + j * .26), X + l + 4, Y + d + h * (.34 + j * .26) - l * .8, { c: 'rgba(255,255,255,.55)', e: 2 }); })); }
}
const NET1 = { x: 322, y: 250, u: 1 }, NET2 = { x: 270, y: 118, u: .5 };

/** Nos photos, la nouvelle couche et les cinq états. appris de 0 à 1. */
function bande(g, { q = 1, appris = 0, gele = 1, regle = 0, bouge = 0, p = 0, o = 1 }) {
  if (o <= .003) return; g.avec({ o }, () => {
    const a = entre(q, 0, .5); mot(g, 'Nos photos', 16, 28, a); CLES.forEach((c, i) => { const e = doux(entre(q, i * .06, i * .06 + .5)); g.photo('photo_' + c, 14 + i * 31 - (1 - e) * 50, 74, 88, 88, { o: e, r: 18 }); }); g.fleche(232, 118, 260, 118, { p: entre(q, .4, .7), e: 4 });
    const f = lisse(.45, .75, q), d = bouge * Math.sin(p * 34 + 7.4) * 5; mot(g, 'Couches gelées', 406, 28, f * gele, 'centre'); g.texte('elles ne changent pas', 406, 222, { t: 23, c: C.sauge, a: 'centre', o: f * gele });
    mot(g, 'Tout le réseau bouge un peu', 430, 28, regle, 'centre'); g.texte(`${fr(V.parametres.retenu)} nombres en tout`, 430, 222, { t: 23, c: C.sauge, a: 'centre', o: regle });
    g.fleche(560, 118, 616, 118, { p: entre(q, .55, .8), e: 4 }); const n = vif(entre(q, .6, .95)); g.avec({ e: n, cx: 646, cy: 118 }, () => { g.verre(627, 68 + d, 38, 100, .08 + .85 * appris, { r: 12, o }); const k = g.c; k.save(); k.globalAlpha *= 1 - regle; k.lineWidth = 4; k.strokeStyle = C.fleur; chemin(k, 622, 63, 48, 110, 15); k.stroke(); k.restore(); });
    g.texte('nouvelle', 646, 198, { t: 23, c: C.sauge, a: 'centre', o: lisse(.7, .95, q) * (1 - regle) }); g.texte('couche', 646, 222, { t: 23, c: C.sauge, a: 'centre', o: lisse(.7, .95, q) * (1 - regle) });
    V.classes.forEach((c, i) => { const y = 54 + i * 32, w = lisse(.72 + i * .04, .84 + i * .04, q); g.trait(672, 118, 718, y, { o: w, e: 2.5, c: 'rgba(28,116,64,.35)' }); g.perle(727, y, 5 + 4 * appris, { o: w, fond: hex(FIXE, C.eau, appris) }); g.texte(c.nom, 744, y + 8, { t: 23, o: w }); });
  });
}

// ---------------------------------------------------------------- les vraies courbes
/** Les noms des deux moments, écrits sur la courbe. La version de 10 minutes les change. */
export const REPERES = { gele: 'étape 1 : gelé', fin: 'étape 2 : réglage fin' };
/** bas : le bas de l'axe (0,90 ou 0) ; a, b, z : avancement des trois courbes ; y0, y1 : haut et bas du cadre. */
function courbes(g, { bas = .9, a = 0, b = 0, z = 0, y0 = 292, y1 = 446, o = 1, etape2 = 0, reperes = 1, large = 0 }) {
  if (o <= .003) return; const X = (i) => 104 + i * 44.2 + (i > 9 ? 12 : 0), Y = (v) => y1 - (v - bas) / (1 - bas) * (y1 - y0), fond = X(9) + 28, droite = mele(fond, 890, etape2), k = g.c;
  g.avec({ o }, () => {
    const zoom = borne((.9 - bas) / .9); for (const [v, s, w] of [[1, zoom > .5 ? '1' : '1,00', Math.abs(zoom - .5) * 2], [.95, '0,95', 1 - lisse(0, .12, zoom)], [.9, '0,90', 1 - lisse(0, .3, zoom)], [.5, '0,5', lisse(.6, 1, zoom)], [0, '0', lisse(.6, 1, zoom)]]) { const y = Y(v); if (y > y1 + 1) continue; g.trait(76, y, droite, y, { o: w }); g.texte(s, 66, y + 8, { t: 23, c: C.sauge, a: 'droite', o: w }); }
    g.trait(76, y1, droite, y1, { c: 'rgba(16,38,26,.35)', e: 2.5 }); for (const [i, n] of [[0, 1], [4, 5], [9, 10], [10, 1], [14, 5], [17, 8]]) g.texte(n, X(i), y1 + 28, { t: 21, c: C.sauge, a: 'centre', o: i > 9 ? etape2 : 1 }); g.texte('epoch', X(6.5), y1 + 28, { t: 23, c: C.sauge, a: 'centre' });
    if (etape2 > 0) g.trait(X(9) + 28, y0 - 6, X(9) + 28, y1, { tirets: [5, 8], o: etape2, c: 'rgba(16,38,26,.40)' });
    const pts = (t, d) => t.map((v, i) => [X(d + i), Y(v)]), suivre = (t, d, q, c) => { if (q <= 0) return; const w = pts(t, d); g.courbe(w, { p: q, c, e: 5 }); const n = (t.length - 1) * q; w.forEach(([x, y], i) => g.perle(x, y, 7 * lisse(-.25, 0, n - i), { fond: c === C.limbe ? C.eau : c })); };
    suivre(Z, 0, z, C.tomate); suivre(A, 0, a, C.limbe); suivre(B, 10, b, C.limbe);
    // les valeurs qui comptent
    const r = reperes; g.texte(fr(A[0], 3), X(0) - 10, Y(A[0]) - 22, { t: 25, gras: true, a: 'centre', o: entre(a, .02, .1) * r }); g.texte(fr(A[iA], 3), X(iA), Y(A[iA]) - 15, { t: 25, gras: true, a: 'centre', o: entre(a, .92, 1) * r });
    const mb = entre(b, .96, 1), x = X(10 + iB), y = Y(B[iB]); if (mb > 0) { g.trait(x, y + 12, x, y1, { tirets: [5, 7], c: C.fleur, e: 3, o: mb * r }); k.save(); k.globalAlpha *= mb; k.lineWidth = 4; k.strokeStyle = C.fleur; k.beginPath(); k.arc(x, y, 14, 0, 7); k.stroke(); k.restore(); g.texte(fr(B[iB], 3), x + 14, y1 - 44, { t: 32, gras: true, c: C.limbe, o: mb * r }); g.texte('meilleur', x + 14, y1 - 16, { t: 23, c: C.sauge, o: mb * r }); }
    if (large > 0) { const X9 = X(iZ), Y9 = Y(Z[iZ]), w = entre(z, .98, 1); k.save(); k.globalAlpha *= w; k.lineWidth = 4; k.strokeStyle = C.fleur; k.beginPath(); k.arc(X9, Y9, 14, 0, 7); k.stroke(); k.restore(); g.texte(fr(Z[iZ], 3), X9 - 4, Y9 - 24, { t: 26, gras: true, c: C.brique, a: 'centre', o: w }); g.texte(fr(B[iB], 3), x, y + 46, { t: 26, gras: true, c: C.limbe, a: 'centre', o: lisse(.7, 1, large) }); }
  });
}
const titreCourbe = (g, s, y, o = 1) => mot(g, s, 20, y, o);
/** Deux mots définis, à droite de la première courbe. */
function definitions(g, o, dx = 0) {
  g.avec({ o, x: dx }, () => { g.carte(556, 246, 336, 244); g.texte('epoch', 580, 280, { t: 25, gras: true, c: C.limbe }); g.lignes('une lecture complète de toutes les photos d’entraînement', 580, 308, 292, { t: 23, i: 1.17 }); g.trait(580, 379, 868, 379); g.texte('macro-F1', 580, 411, { t: 25, gras: true, c: C.limbe }); g.lignes('la note moyenne des cinq états : 1 = tout est juste', 580, 439, 292, { t: 23, i: 1.17 }); });
}

export const transfert = {
  titre: 'Le transfert d’apprentissage et le réglage fin', vivant: true,
  images: CLES.map((c) => 'photo_' + c),
  etapes: [
    { t: 0, phrase: 'Qui joue déjà du piano apprend la guitare plus vite. Un réseau aussi peut réutiliser ce qu’il sait.' },
    { t: 7, phrase: 'Le réseau a déjà appris à voir sur ImageNet : bords, couleurs, formes.' },
    { t: 9, phrase: 'Étape 1, réseau gelé : seule la dernière couche, toute neuve, apprend nos cinq états.' },
    { t: 9, phrase: 'Étape 2, réglage fin : tout le réseau bouge, à tout petits pas. On garde le meilleur moment.' },
    { t: 9, phrase: 'Partir de zéro : plus lent et moins stable. Ici, un seul entraînement de chaque.' },
  ],
  dessiner(g, k, p) {
    if (k === 0) return idee(g, 1);
    if (k === 1 || (k === 2 && p < .2)) {
      const s = k === 1 ? 1 : 1 - lisse(0, .10, p), q = k === 1 ? p : 1; if (k === 1) idee(g, 1 - lisse(0, .12, p)); const nait = lisse(.10, .22, q);
      g.avec({ o: nait * s }, () => { g.texte('ImageNet', 18, 48, { t: 32, gras: true }); g.texte('une grande base', 18, 78, { t: 23, c: C.sauge }); g.texte('d’images générales', 18, 104, { t: 23, c: C.sauge }); mot(g, 'Les couches du réseau', 322, 62); });
      for (let i = 0; i < 6; i++) { const [x, y] = caseIm(i), e = vif(entre(q, .10 + i * .025, .26 + i * .025)); g.avec({ e, cx: x + 45, cy: y + 45 }, () => image(g, i, x, y, 90, s)); }
      g.fleche(222, 256, 304, 256, { p: doux(entre(q, .22, .36)), e: 5, o: s });
      if (k === 1) reseau(g, { ...NET1, o: nait, plein: (i) => doux(entre(q, .30 + i * .075, .56 + i * .075)) });
      if (k === 1) for (let i = 0; i < 12; i++) { const t = entre(q, .26 + i * .034, .40 + i * .034); if (t > 0 && t < 1) { const [x, y] = caseIm(i % 6), e = lisse(0, 1, t); image(g, i % 6, mele(x + 10, 326, e), mele(y + 10, 222, e) - Math.sin(e * Math.PI) * 26, mele(70, 60, e), Math.min(1, t * 6, (1 - t) * 5)); } }
      [['bords, couleurs', 322, 584, .62], ['formes', 604, 866, .82]].forEach(([m, a, b, d]) => { const o = lisse(d, d + .1, q) * s; g.trait(a, 424, b, 424, { c: 'rgba(28,116,64,.5)', e: 3, o }); g.texte(m, (a + b) / 2, 458, { t: 27, gras: true, a: 'centre', c: C.limbe, o }); });
      if (k === 1) return;
    }
    const bandeau = (r, o = 1) => { const e = r.e ?? 1; reseau(g, { x: mele(NET1.x, NET2.x, e), y: mele(NET1.y, NET2.y, e), u: mele(1, .5, e), gel: r.gel, bouge: r.bouge || 0, p, o }); bande(g, { ...r, p, o }); };
    if (k === 2) {
      const e = doux(entre(p, .06, .24)), a = entre(p, .46, .86), nait = lisse(.26, .36, p); bandeau({ e, gel: entre(p, .24, .38), q: entre(p, .18, .46), appris: doux(a) * .999 });
      titreCourbe(g, 'Macro-F1 sur les photos de validation', 262, nait); courbes(g, { a, o: nait }); definitions(g, lisse(.30, .40, p), 40 * (1 - doux(entre(p, .30, .46)))); return;
    }
    if (k === 3) {
      const d = lisse(0, .12, p), b = entre(p, .40, .82), m = lisse(.12, .2, p) * (1 - lisse(.82, .9, p)); definitions(g, 1 - lisse(0, .09, p), 40 * d); bandeau({ gel: 1 - entre(p, .04, .26), gele: 1 - lisse(.02, .1, p), regle: lisse(.12, .24, p), appris: .999, bouge: m });
      titreCourbe(g, 'Macro-F1 sur les photos de validation', 262, 1); courbes(g, { a: 1, b, etape2: lisse(.1, .3, p) }); const o = lisse(.2, .32, p); g.texte(REPERES.gele, 508, 424, { t: 23, c: C.sauge, a: 'droite', o }); g.texte(REPERES.fin, 888, 262, { t: 23, c: C.sauge, a: 'droite', o }); return;
    }
    const s = 1 - lisse(0, .08, p), e = doux(entre(p, .07, .34)), z = entre(p, .44, .80); if (s > 0) bandeau({ gel: 0, gele: 0, regle: 1, appris: .999 }, s);
    titreCourbe(g, 'Macro-F1 sur les photos de validation', mele(262, 38, e), 1); const r = 1 - lisse(0, .1, p); g.texte(REPERES.gele, 508, 424, { t: 23, c: C.sauge, a: 'droite', o: r }); g.texte(REPERES.fin, 888, 262, { t: 23, c: C.sauge, a: 'droite', o: r });
    courbes(g, { a: 1, b: 1, z, etape2: 1, bas: mele(.9, 0, e), y0: mele(292, 76, e), y1: mele(446, 452, e), reperes: r, large: lisse(.2, .4, p) });
    const o1 = lisse(.34, .44, p), o2 = lisse(.62, .76, p); g.texte(REPERES.droite ?? 'Avec transfert', 560, 38, { t: 26, gras: true, c: C.limbe, o: o1 }); if (REPERES.gauche) g.texte(REPERES.gauche, 112, 150, { t: 26, gras: true, c: C.limbe, o: o1 }); g.avec({ o: o2, y: (1 - o2) * 16 }, () => { g.carte(560, 226, 330, 190); g.texte('Depuis zéro', 584, 268, { t: 26, gras: true, c: C.brique }); g.texte('notre petit réseau', 584, 300, { t: 23, c: C.sauge }); g.trait(584, 318, 866, 318); [['au mieux', iZ, 352], ['à la fin', Z.length - 1, 390]].forEach(([m, i, y]) => { g.texte(m, 584, y, { t: 25 }); g.texte(fr(Z[i], 3), 866, y, { t: 28, gras: true, a: 'droite', c: C.brique }); }); });
  },
};
