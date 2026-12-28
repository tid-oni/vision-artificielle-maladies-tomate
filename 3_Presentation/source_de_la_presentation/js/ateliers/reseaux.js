// Nos réseaux comparés : le score sur la validation (macro-F1, de bas en haut) et le temps d'une photo sur le téléphone (de gauche à droite).
import { V } from '../valeurs.js';
import { C, entre, doux, vif, mele, lisse, fr } from '../dessin.js';

const X = (ms) => 104 + ms * 12.9, Y = (s) => 414 - (s - .75) / .25 * 368;                 // l'axe des scores commence à 0,75
const de = (nom, regime) => V.reseaux.find((r) => r.nom === nom && r.regime === regime);
const MAISON = de('CNN maison', 'depuis zéro'), PETIT = de('MobileNetV3-Small', 'gelé'), GRAND = de('MobileNetV3-Large', 'gelé'), PETIT2 = de('MobileNetV3-Small', 'réglage fin'), GRAND2 = de('MobileNetV3-Large', 'réglage fin');
// chaque nom est placé à la main : décalage par rapport à la perle, et côté
const GELES = [[PETIT, -18, 42, 'gauche'], [de('MobileNetV2', 'gelé'), 24, 0, 'gauche'], [GRAND, 24, 0, 'gauche'], [de('EfficientNet-B0', 'gelé'), -24, 0, 'droite']];
const nom = (g, r, dx, dy, a, o, s = r.val) => { g.texte(r.nom, X(r.ms) + dx, Y(r.val) + dy, { t: 23, gras: true, a, o }); g.texte(`${fr(s, 3)}  ·  ${fr(r.ms, 1)} ms`, X(r.ms) + dx, Y(r.val) + dy + 27, { t: 23, c: C.sauge, a, o }); };

/** Le repère : deux axes, des lignes fines, des mots simples. */
function repere(g, guide) {
  for (let i = 0; i <= 5; i++) { const s = .75 + i * .05, y = Y(s); g.trait(X(0), y, 884, y, { o: i ? .55 : 1 }); g.texte(fr(s, 2), X(0) - 14, y + 7, { t: 21, c: C.sauge, a: 'droite' }); }
  for (let i = 0; i <= 6; i++) { g.trait(X(i * 10), Y(.75), X(i * 10), Y(.75) + 7, {}); g.texte(i * 10, X(i * 10), Y(.75) + 30, { t: 21, c: C.sauge, a: 'centre' }); }
  g.texte('Score (macro-F1, validation)', 16, 24, { t: 24, gras: true, c: C.sauge }); g.texte('Temps du réseau seul, sur le téléphone (ms)', 884, 484, { t: 24, gras: true, c: C.sauge, a: 'droite' });
  if (guide <= 0) return; g.avec({ o: guide }, () => {
    const k = g.c, d = k.createRadialGradient(X(0), Y(1), 10, X(0), Y(1), 330); d.addColorStop(0, 'rgba(47,143,87,.34)'); d.addColorStop(1, 'rgba(47,143,87,0)'); k.fillStyle = d; k.fillRect(X(0), Y(1), 340, Y(.75) - Y(1));
    g.fleche(X(0) + 44, Y(.765), X(0) + 44, Y(.985), { e: 6 }); g.fleche(X(29), Y(.765), X(4.8), Y(.765), { e: 6 });
    g.texte('Plus haut :', X(0) + 70, Y(.955), { t: 28, gras: true }); g.texte('plus juste', X(0) + 70, Y(.955) + 34, { t: 28 }); g.texte('Plus à gauche : plus rapide', X(5), Y(.765) - 22, { t: 28 , gras: true });
    g.carte(500, 88, 376, 250); g.texte('Le score', 526, 132, { t: 27, gras: true, c: C.limbe }); g.texte('0 = tout faux, 1 = parfait', 526, 166, { t: 25 }); g.texte('L’axe commence à 0,75', 526, 198, { t: 25 }); g.trait(526, 220, 850, 220); g.texte('La validation', 526, 258, { t: 27, gras: true, c: C.limbe }); g.texte('des photos qui servent', 526, 292, { t: 25 }); g.texte('à choisir, pas à apprendre', 526, 322, { t: 25 });
  });
}
/** Une perle tombe dans l'eau du graphique et se pose à sa place. */
const tombe = (g, r, q, o) => g.perle(X(r.ms), Y(r.val) - (1 - vif(q)) * 90, 14, { o: Math.min(1, q * 5) * o });
const anneau = (g, x, y, r, o, c = C.eau, e = 2.5) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= o; k.lineWidth = e; k.strokeStyle = c; k.beginPath(); k.arc(x, y, r, 0, 7); k.stroke(); k.restore(); };

export const reseaux = {
  titre: 'La comparaison de nos réseaux', vivant: true, images: [],
  etapes: [
    { t: 0, phrase: 'Chaque réseau sera une perle. Le meilleur coin est en haut à gauche : juste et rapide.' },
    { t: 5, phrase: 'D’abord notre petit réseau, « CNN maison ». Il apprend tout depuis zéro : 0,803.' },
    { t: 8, phrase: 'Quatre réseaux connus, gelés, avec augmentation : seule la dernière couche apprend.' },
    { t: 7, phrase: 'Le réglage fin, cette fois sans augmentation : tout le réseau est réentraîné, doucement. Les perles montent.' },
    { t: 7, phrase: 'Notre choix : MobileNetV3-Large. Une note de 0,993, et 20,7 ms pour le réseau seul.' },
  ],
  dessiner(g, k, p, t) {
    repere(g, k ? (k === 1 ? 1 - lisse(.02, .22, p) : 0) : 1); if (!k) return;
    const pale = k === 4 ? mele(1, .22, lisse(.02, .22, p)) : 1, a = k === 1 ? entre(p, .26, .62) : 1, o1 = k === 1 ? lisse(.52, .68, p) : 1;
    tombe(g, MAISON, a, pale); g.avec({ o: pale }, () => nom(g, MAISON, 24, 0, 'gauche', o1)); 
    const f = k === 1 ? lisse(.60, .76, p) : k === 2 ? 1 - lisse(0, .08, p) : 0; g.avec({ o: f }, () => { g.carte(136, 96, 420, 172); g.texte('CNN maison', 162, 140, { t: 30, gras: true, c: C.limbe }); g.texte('Écrit par nous. Il commence', 162, 178, { t: 25 }); g.texte('sans rien savoir.', 162, 212, { t: 25 }); g.calcul(['Un petit fichier : ', { s: `${fr(MAISON.mo, 1)} Mo`, gras: true }], 162, 246, { t: 25, a: 'gauche' }); });
    if (k < 2) return;
    // quatre réseaux déjà entraînés sur d'autres images
    GELES.forEach(([r, dx, dy, cote], i) => {
      const d = .08 + i * .18, q = k === 2 ? entre(p, d, d + .24) : 1, o = k === 2 ? lisse(d + .14, d + .24, p) : 1, monte = r === PETIT || r === GRAND, part = k === 3 && monte ? lisse(.06, .16, p) : k > 3 && monte ? 1 : 0, pr = r === GRAND ? 1 : pale;
      g.avec({ o: pr }, () => { if (part > 0) anneau(g, X(r.ms), Y(r.val), 12, part * (k === 4 && r === GRAND ? pale : 1)); }); if (part < 1) tombe(g, r, q, pr * (1 - part)); g.avec({ o: k === 4 ? pale : 1 }, () => nom(g, r, dx, dy, cote, o));
    });
    if (k < 3) return;
    // le réglage fin : deux perles montent
    [[PETIT, PETIT2, .10], [GRAND, GRAND2, .38]].forEach(([r, f, d]) => {
      const q = k === 3 ? doux(entre(p, d, d + .42)) : 1, x = X(r.ms), y = mele(Y(r.val), Y(f.val), q), choisi = k === 4 && r === GRAND, o = choisi || k === 3 ? 1 : pale; if (k === 3 && p < .06) return;
      g.fleche(x, Y(r.val) - 16, x, Math.min(Y(r.val) - 16, y + 24), { e: 4, o: (k === 3 ? lisse(.06, .3, q) : 1) * (k === 4 ? pale : 1), pointe: false });
      if (!choisi) g.perle(x, y, 14, { o }); g.texte(fr(f.val, 3), x + 24, Y(f.val) + 9, { t: 27, gras: true, c: C.limbe, o: (k === 3 ? lisse(d + .26, d + .38, p) : 1) * (choisi ? 1 - lisse(.1, .3, p) : o) });
    });
    if (k < 4) { g.etiquette('réglage fin', 556, Y(.993), { t: 23, o: lisse(.8, .9, p), fond: C.pale, c: C.limbe }); return; }
    // le choix
    const x = X(GRAND2.ms), y = Y(GRAND2.val), q = vif(entre(p, .16, .46)), c = lisse(.36, .52, p); g.etiquette('réglage fin', 556, Y(.993), { t: 23, o: 1 - lisse(.02, .14, p), fond: C.pale, c: C.limbe });
    for (let i = 0; i < 3; i++) { const f = entre(p, .2 + i * .09, .56 + i * .09); if (f > 0 && f < 1) anneau(g, x, y, 24 + f * 60, (1 - f) * .6); }
    anneau(g, x, y, 33 + Math.sin(t * 1.6) * 1.2, .35 * c, C.eau, 3); g.perle(x, y, 14 + 12 * q, {});
    g.texte('MobileNetV3-Large', x + 46, y + 1, { t: 30, gras: true, o: lisse(.3, .42, p) }); g.texte('réglage fin', x + 46, y + 30, { t: 24, c: C.sauge, o: lisse(.3, .42, p) });
    const e = doux(entre(p, .38, .58)); g.avec({ o: Math.min(1, e * 1.4), y: (1 - e) * 30 }, () => {
      g.carte(396, 224, 488, 184); [[fr(GRAND2.val, 3), 'le score'], [`${fr(GRAND2.ms, 1)} ms`, 'pour une photo'], [`${fr(GRAND2.mo, 1)} Mo`, 'le fichier']].forEach(([v, s], i) => { const u = 474 + i * 168, m = lisse(.46 + i * .07, .56 + i * .07, p); g.texte(v, u, 276, { t: 38, gras: true, a: 'centre', c: C.limbe, o: m }); g.texte(s, u, 306, { t: 24, a: 'centre', c: C.sauge, o: m }); });
      const m = lisse(.70, .82, p); g.trait(420, 326, 860, 326, { o: m }); g.texte('Il résiste mieux que le Small aux photos', 420, 358, { t: 24, o: m }); g.calcul(['abîmées : ', { s: fr(V.familles.large.R, 3), gras: true, c: C.limbe }, ' contre ', { s: fr(V.familles.small.R, 3), gras: true }], 420, 390, { t: 24, a: 'gauche', o: m });
    });
  },
};
