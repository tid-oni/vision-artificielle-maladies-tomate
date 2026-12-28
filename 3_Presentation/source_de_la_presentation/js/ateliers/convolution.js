// La convolution : un filtre qui cherche les bords, sur de vrais pixels ; puis les vraies cartes apprises par le réseau.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, lisse, teinte, signee, fr } from '../dessin.js';
import { morceau, filtre3x3 } from './_filtre.js';

const F = V.conv, FORT = Math.max(...F.sortie.flat().map(Math.abs));
const D = { entree: F.entree, noyau: F.noyau, sortie: F.sortie, nom: 'Filtre', teinte: (v) => (v ? signee(v * .82) : '#ffffff'), lire: (v) => signee(v / FORT), taille: 20,
  dire: (v) => (Math.abs(v) > 120 ? 'Loin de 0 : ici, il y a un bord.' : Math.abs(v) > 50 ? 'Moyen : un bord doux.' : 'Près de 0 : une zone unie.'),
  sous: (g, p) => { const o = entre(p, .62, .82); g.carte(398, 290, 496, 150, { o }); g.lignes('À gauche : −1. À droite : +1. Le filtre compare donc le côté droit au côté gauche.', 422, 332, 450, { t: 25, o }); } };
const FILES = [['112', 'Au début : bords, nervures', 0], ['56', 'Plus loin : contours, textures', 1], ['28', 'Encore plus loin : feuille et fond', 2], ['7', 'À la fin : de grandes zones', 3]];

export const convolution = {
  titre: 'La convolution, pixel par pixel', vivant: true,
  images: ['deg_reference', 'conv_exemple', ...FILES.flatMap(([n]) => [0, 1, 2].map((i) => `carte_${n}_${i}`))],
  etapes: [
    { t: 0, phrase: 'Reprenons notre feuille. Regardons un endroit où passe un bord sombre.' },
    { t: 5, phrase: 'En gris, la photo est une grille de nombres : 0 = noir, 255 = blanc.' },
    { t: 4, phrase: 'Un filtre d’exemple, pour voir les bords : il compare la droite et la gauche.' },
    { t: 11, phrase: 'On multiplie chaque pixel par le nombre du filtre, puis on additionne. Ici, pas de division.' },
    { t: 11, phrase: 'Le filtre glisse sur l’image. Résultat loin de 0 : un bord. Près de 0 : une zone unie.' },
    { t: 7, phrase: 'Sur toute la photo, ce filtre fait ressortir les bords et les nervures.' },
    { t: 9, phrase: 'Un réseau a beaucoup de filtres, et il apprend leurs nombres tout seul. Voici ses vraies cartes.' },
  ],
  dessiner(g, k, p) {
    if (k <= 1) return morceau(g, 'deg_reference', F.origine, F.entree, p, { debut: !k });
    if (k === 2) return filtre3x3(g, D, 'noyau', p);
    if (k === 3) return filtre3x3(g, D, 'calcul', p);
    if (k === 4) return filtre3x3(g, D, 'suite', p);
    if (k === 5) {                                                                              // l'effet sur toute la photo
      if (p < .1) g.avec({ o: 1 - lisse(0, .1, p) }, () => filtre3x3(g, D, 'suite', 1)); g.passer('deg_reference', 'conv_exemple', 14, 14, 470, 470, entre(p, .14, .78), { o: lisse(.02, .12, p) });
      [['#e2f7e2', 'Clair : un bord', 'résultat loin de 0'], ['#0b2317', 'Sombre : zone unie', 'résultat près de 0']].forEach(([f, a, b], i) => { const q = doux(entre(p, .56 + i * .10, .72 + i * .10)); g.avec({ o: Math.min(1, q * 1.3), x: (1 - q) * 30 }, () => { g.carte(508, 122 + i * 138, 380, 118); g.pixel(526, 142 + i * 138, 78, { fond: f }); g.texte(a, 624, 176 + i * 138, { t: 25, gras: true }); g.texte(b, 624, 208 + i * 138, { t: 23, c: C.sauge }); }); }); return;
    }
    FILES.forEach(([n, nom, l]) => {
      const a = .04 + l * .22, y = 10 + l * 123, q = doux(entre(p, a, a + .22)); g.avec({ o: Math.min(1, q * 1.4), x: (1 - q) * 40 }, () => {
        [0, 1, 2].forEach((i) => g.avec({ e: vif(entre(p, a + i * .03, a + i * .03 + .2)), cx: 66 + i * 124, cy: y + 56 }, () => g.photo(`carte_${n}_${i}`, 10 + i * 124, y, 112, 112, { r: 16 })));
        g.texte(nom, 398, y + 52, { t: 27, gras: true }); g.texte(`${n} × ${n} cases par carte`, 398, y + 86, { t: 23, c: C.sauge });
      });
    });
  },
};
