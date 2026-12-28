// Flou gaussien : un exemple de filtre 3 × 3 sur de vrais pixels, puis le vrai flou de nos essais sur la vraie photo.
import { V } from '../valeurs.js';
import { C, entre, doux, lisse, teinte, pc, gris, fr } from '../dessin.js';
import { morceau, filtre3x3 } from './_filtre.js';

const F = V.flou, D = { entree: F.entree, noyau: F.noyau, sortie: F.sortie, diviseur: 16, lire: gris, teinte: (v) => teinte('#dfeee2', '#1c7440', (v - 1) / 3.2), nom: 'Filtre (poids)',
  sous: (g, p, N) => { const o = entre(p, .62, .82); g.carte(398, 290, 496, 118, { o }); g.texte('Somme des poids', 422, 334, { t: 25, gras: true, c: C.sauge, o }); g.calcul(['1 + 2 + 1 + 2 + 4 + 2 + 1 + 2 + 1  =  ', { s: '16', gras: true, c: C.limbe }], 422, 378, { t: 25, a: 'gauche', o }); } };
const NIVEAUX = [['reference', 'Photo nette'], ['flou_1', 'Rayon 1'], ['flou_2', 'Rayon 2'], ['flou_3', 'Rayon 3']];

export const flou = {
  titre: 'Le flou gaussien, pixel par pixel', vivant: true,
  images: ['deg_reference', 'deg_flou_1', 'deg_flou_2', 'deg_flou_3'],
  etapes: [
    { t: 0, phrase: 'Reprenons notre feuille. Regardons un petit morceau, au bord d’une tache brune.' },
    { t: 5, phrase: 'De près, en gris, la photo est une grille de nombres. 0 = noir, 255 = blanc.' },
    { t: 4, phrase: 'Le filtre est une petite grille de poids. Le centre compte le plus, les coins le moins.' },
    { t: 11, phrase: 'On multiplie chaque pixel par son poids, on additionne, puis on divise par 16, la somme des poids.' },
    { t: 11, phrase: 'Le filtre avance d’un pixel et recommence. Chaque nouveau pixel ressemble à ses voisins.' },
    { t: 6, phrase: 'Avec un filtre plus large (rayon 3), les petits détails disparaissent. Les grandes formes restent.' },
    { t: 7, phrase: 'Plus le flou est fort, plus notre modèle hésite : sa confiance tombe à 53 %.' },
  ],
  dessiner(g, k, p) {
    if (k <= 1) return morceau(g, 'deg_reference', F.origine, F.entree, p, { debut: !k });
    if (k === 2) return filtre3x3(g, D, 'noyau', p);
    if (k === 3) return filtre3x3(g, D, 'calcul', p);
    if (k === 4) return filtre3x3(g, D, 'suite', p);
    if (k === 5) { if (p < .1) g.avec({ o: 1 - lisse(0, .1, p) }, () => filtre3x3(g, D, 'suite', 1)); g.passer('deg_reference', 'deg_flou_3', 215, 14, 470, 470, entre(p, .14, .82), { o: lisse(.02, .12, p) }); return; }
    NIVEAUX.forEach(([n, nom], i) => {
      const q = doux(entre(p, i * .2, i * .2 + .3)), d = V.degradations[n], x = 8 + i * 224, l = 212; g.avec({ o: Math.min(1, q * 1.5), y: (1 - q) * 30 }, () => {
        g.photo('deg_' + n, x, 70, l, l); g.texte(nom, x + l / 2, 46, { t: 26, gras: true, a: 'centre' }); g.jauge(x, 312, l, 22, d.confiance * doux(entre(p, i * .2 + .1, i * .2 + .4)), { c: d.confiance < .7 ? C.fleur : null });
        g.texte(pc(d.confiance, d.confiance > .995 ? 1 : 0), x + l / 2, 382, { t: 38, gras: true, a: 'centre' }); g.texte('alternariose', x + l / 2, 414, { t: 23, c: C.sauge, a: 'centre' });
      });
    });
    ['Rayon : jusqu’où le flou mélange les pixels.', 'Confiance du modèle livré, sur la même feuille (photo de validation).'].forEach((s, i) => g.texte(s, 450, 452 + i * 30, { t: 23, c: C.sauge, a: 'centre', o: entre(p, .8, 1) }));
  },
};
