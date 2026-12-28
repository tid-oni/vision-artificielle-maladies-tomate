// Le changement de domaine : presque parfait sur des photos de laboratoire, très faible sur des photos d'une autre origine. Puis nos trois objectifs.
import { C, entre, doux, vif, mele, lisse, pc, borne } from '../dessin.js';
import { photo } from '../images.js';

const LABO = .9935, AILLEURS = .31;                                         // Mohanty et al., 2016 (rapport, introduction) : ce ne sont pas nos chiffres
const SIGNES = [['Un fond uni', 92, 404, 92], ['Une seule lumière', 158, 262, 178], ['Une feuille coupée', 224, 322, 432]];      // mot, ligne, puis le point montré sur la photo
const TUILES = [['deg_luminosite_0_4', 'Peu de lumière'], ['deg_luminosite_1_6', 'Trop de soleil'], ['deg_recadrage_0_5', 'De très près'], [null, 'Plusieurs feuilles']];
const PLANTE = [['dessus_septoriose', .20, .30, .78, -.7], ['dessus_saine', .84, .24, .80, .8], ['dessus_mildiou', .80, .82, .82, 2.3], ['dessus_alternariose', .40, .62, .98, .12]];
const BUTS = [['Reconnaître', ['5 états de la feuille,', 'avec un modèle léger', 'pour un téléphone']], ['Mesurer', ['ce qu’il vaut vraiment', 'hors du laboratoire']], ['Comprendre', ['ses erreurs, et savoir', 'dire « je ne sais pas »']]];

/** Un coin de plante dessiné : plusieurs feuilles, un fond chargé. Une illustration, pas une photo. */
function plante(g, x, y, l, r, o = 1) {
  g.avec({ o }, () => { g.photo('loupe', x, y, l, l, { r }); g.dans(x, y, l, l, r, () => {
    const k = g.c, d = k.createLinearGradient(x, y, x + l, y + l); d.addColorStop(0, 'rgba(6,34,18,.55)'); d.addColorStop(1, 'rgba(6,23,14,.86)'); k.fillStyle = d; k.fillRect(x, y, l, l);
    PLANTE.forEach(([n, a, b, t, an]) => { const w = l * t * .75, h = l * t; g.avec({ x: x + a * l, y: y + b * l, r: an }, () => { k.shadowColor = 'rgba(2,14,8,.6)'; k.shadowBlur = l * .06 * g.e; k.shadowOffsetY = l * .02 * g.e; const im = photo(n); if (im) k.drawImage(im, -w / 2, -h / 2, w, h); }); });
    const s = k.createLinearGradient(x, y, x + l * .7, y + l * .7); s.addColorStop(0, 'rgba(255,238,170,.42)'); s.addColorStop(.5, 'rgba(255,238,170,0)'); k.fillStyle = s; k.fillRect(x, y, l, l);
  }); });
}

/** Le côté laboratoire : e va de 0 (grande photo) à 1 (photo, verre et grand nombre) puis à 2 (moitié gauche de la toile). */
function laboratoire(g, e, plein, nombre) {
  const a = borne(e), b = borne(e - 1), v = (x, y, z) => mele(mele(x, y, a), z, b), x = v(16, 16, 16), y = v(22, 72, 66), l = v(456, 376, 220);
  g.photo('photo_alternariose', x, y, l, l); g.texte('Au laboratoire', 16, 44, { t: 28, gras: true, o: lisse(.7, 1, a) });
  const vx = v(560, 424, 262), vl = v(150, 160, 150), vy = v(72, 72, 66), vh = v(376, 376, 340), o = lisse(.45, .95, a); if (o > 0) {
    g.verre(vx, vy, vl, vh, plein * LABO, { o });
    g.texte(pc(LABO, 2), v(612, 612, 337 - g.largeur(pc(LABO, 2), 42, true) / 2), mele(250, 474, borne(b * 1.7)), { t: v(68, 68, 42), gras: true, c: C.encre, o: nombre });
    g.texte('de réponses justes', 614, 294, { t: 26, c: C.sauge, o: nombre * (1 - lisse(0, .09, b)) }); g.texte('Une étude de 2016', 614, 412, { t: 25, gras: true, c: C.sauge, o: nombre * (1 - lisse(0, .09, b)) }); g.texte('(Mohanty et al.)', 614, 444, { t: 24, c: C.sauge, o: nombre * (1 - lisse(0, .09, b)) });
  }
  const m = lisse(.6, 1, b); g.texte('Feuille coupée,', 20, 328, { t: 24, c: C.sauge, o: m }); g.texte('fond uni,', 20, 360, { t: 24, c: C.sauge, o: m }); g.texte('une seule lumière', 20, 392, { t: 24, c: C.sauge, o: m });
}
/** Les quatre exemples : e = 0, grands et nommés ; e = 1, réunis en une seule petite image. */
function ailleurs(g, e, p) {
  g.texte('Ailleurs', 474, 44, { t: 28, gras: true, o: lisse(.05, .2, p) });
  TUILES.forEach(([n, mot], i) => {
    const q = doux(entre(p, .24 + i * .13, .24 + i * .13 + .26)), c = i % 2, r = i >> 1, x = mele(480 + c * 220, 474 + c * 112, e), y = mele(66 + r * 216, 66 + r * 112, e), l = mele(168, 108, e), o = Math.min(1, q * 1.5);
    g.avec({ o, y: (1 - q) * 34, x: (1 - q) * -20 }, () => { if (n) g.photo(n, x, y, l, l, { r: mele(24, 16, e) }); else plante(g, x, y, l, mele(24, 16, e)); g.texte(mot, x + l / 2, y + l + 28, { t: 24, gras: true, a: 'centre', o: 1 - lisse(0, .3, e) }); });
  });
}

/** L'étiquette qui dit que ces images sont des exemples : elle suit les images. */
const exemple = (g, e, o) => { const l = g.largeur('exemple d’illustration', 23) + 30; g.etiquette('exemple d’illustration', mele(884 - l, 470, e), mele(34, 426, e), { t: 23, a: 'gauche', fond: C.pale, c: C.sauge, gras: false, o }); };

export const domaine = {
  titre: 'Le changement de domaine : du laboratoire au monde réel', vivant: true,
  images: ['photo_alternariose', 'vignettes', 'loupe', ...TUILES.map(([n]) => n).filter(Boolean), ...PLANTE.map(([n]) => n)],
  etapes: [
    { t: 0, phrase: 'Au laboratoire, tout est simple : une feuille coupée, un fond uni, une seule lumière.' },
    { t: 5, phrase: 'Presque parfait : 99,35 % de réponses justes au laboratoire, dans une étude de 2016.' },
    { t: 7, phrase: 'Ailleurs, la lumière, le fond et le cadrage changent. C’est un changement de domaine.' },
    { t: 7, phrase: 'Même modèle, autres photos : environ 31 %. Une cause possible : il a aussi appris le décor.' },
    { t: 6, phrase: 'Notre projet a donc trois objectifs, et pas seulement celui d’obtenir un bon score.' },
  ],
  dessiner(g, k, p) {
    if (k <= 1) {
      const e = k ? doux(entre(p, .04, .42)) : 0, o = k ? 1 - lisse(.02, .16, p) : 1; laboratoire(g, e, k ? doux(entre(p, .36, .84)) : 0, k ? lisse(.62, .78, p) : 0);
      SIGNES.forEach(([s, y, a, b]) => { g.trait(520, y - 9, a, b, { c: C.limbe, e: 2.5, o }); g.dans(16, 22, 456, 456, 24, () => g.trait(520, y - 9, a, b, { c: C.blanc, e: 3, o })); g.perle(a, b, 9, { o }); g.perle(520, y - 9, 9, { o }); g.texte(s, 544, y, { t: 29, gras: true, o }); });
      g.texte('Les autres lui ressemblent', 510, 304, { t: 24, c: C.sauge, o }); for (let i = 0; i < 10; i++) { const c = i % 5, r = i > 4 ? 1 : 0; g.photo('vignettes', 510 + c * 76, 322 + r * 78, 70, 70, { o, r: 14, vue: [c / 5 + .004, r / 4 + .004, .192, .242] }); }
      return;
    }
    if (k === 2) { laboratoire(g, 1 + doux(entre(p, .0, .30)), 1, 1); ailleurs(g, 0, p); exemple(g, 0, lisse(.2, .4, p)); return; }
    const sort = k === 4 ? lisse(0, .16, p) : 0, q = k === 4 ? 1 : p;
    if (sort < 1) g.avec({ o: 1 - sort, y: -26 * sort }, () => {
      laboratoire(g, 2, 1, 1); ailleurs(g, doux(entre(q, .02, .32)), 1); const n = doux(entre(q, .24, .42)), chute = lisse(.46, .76, q), niveau = mele(LABO, AILLEURS, chute), x = 722, y = 66, h = 340;
      const d = doux(entre(q, .02, .32)); exemple(g, d, 1); ['Autres lumières,', 'autres fonds,', 'plusieurs feuilles'].forEach((s, i) => g.texte(s, 474, 328 + i * 32, { t: 24, c: C.sauge, o: lisse(.7, 1, d) }));
      g.verre(x, y, 150, h, niveau * n, { o: Math.min(1, n * 1.3), onde: 1 + 1.6 * Math.sin(Math.PI * chute) });
      const hy = y + h * (1 - LABO), by = y + h * (1 - AILLEURS); g.trait(x + 10, hy + 6, x + 140, hy + 6, { c: C.tomate, e: 3, tirets: [3, 9], o: lisse(.48, .56, q) }); g.fleche(x + 75, hy + 20, x + 75, mele(hy + 40, by - 22, chute), { c: C.tomate, e: 5, o: lisse(.5, .6, q), p: 1 });
      for (let i = 0; i < 6; i++) { const f = entre(q, .46 + i * .045, .62 + i * .045); if (f > 0 && f < 1) g.goutte(x + 30 + (i * 53) % 95, y + h + 8 + f * f * 70, 9, { o: Math.sin(f * Math.PI) }); }
      g.calcul([{ s: 'environ ', t: 24, c: C.sauge }, { s: pc(AILLEURS), gras: true, c: C.brique }], x + 75, 474, { t: 42, o: lisse(.76, .86, q) });
    });
    if (k === 4) BUTS.forEach(([titre, l], i) => {
      const a = .12 + i * .20, q2 = vif(entre(p, a, a + .26)), o = lisse(a, a + .06, p), x = 156 + i * 294, m = lisse(a + .16, a + .28, p); g.carte(x - 138, 190, 276, 278, { o: lisse(a - .02, a + .12, p) });
      for (let j = 0; j < 3; j++) { const f = entre(p, a + .12 + j * .04, a + .34 + j * .04); if (f > 0 && f < 1) { const c = g.c; c.save(); c.globalAlpha = (1 - f) * .5; c.lineWidth = 2.5; c.strokeStyle = C.eau; c.beginPath(); c.ellipse(x, 238, 40 + f * 90, 9 + f * 20, 0, 0, 7); c.stroke(); c.restore(); } }
      g.goutte(x, mele(-90, 160, q2), 74, { o, v: ['1', '2', '3'][i], t: 72 }); g.texte(titre, x, 304, { t: 32, gras: true, a: 'centre', o: m, c: C.limbe }); l.forEach((s, j) => g.texte(s, x, 350 + j * 36, { t: 25, a: 'centre', o: m }));
    });
  },
};
