// Version de 10 minutes : la liste des animations. Une nouvelle (la démarche) ; les autres sont les animations complètes, raccourcies.
import { composer } from './resserrer.js';
import { demarche } from './demarche.js';
import { taille } from '../ateliers/taille.js';
import { normalisation } from '../ateliers/normalisation.js';
import { convolution } from '../ateliers/convolution.js';
import { transfert, REPERES } from '../ateliers/transfert.js';
import { reseaux } from '../ateliers/reseaux.js';
import { gradcam } from '../ateliers/gradcam.js';
import { flou } from '../ateliers/flou.js';
import { mesures } from '../ateliers/mesures.js';
import { erreurs, BILAN } from '../ateliers/erreurs.js';

Object.assign(REPERES, { gele: 'd’abord : gelé', fin: 'puis : réglage fin', gauche: 'Avec transfert', droite: 'Puis réglage fin' }); Object.assign(BILAN, { dit: 'Ce qu’il répond', vrai: 'La vérité', c: '#10261a' });   // « étape » est réservé aux cinq étapes de la démarche
const P = .4;                                           // le temps de lire la fin d'une étape
const une = (def, k, t, phrase, pause = P) => ({ t, phrase, pause, de: [[def, k]] });

const preparer = composer('Préparer la photo : la réduire, puis changer l’échelle des nombres', [
  une(taille, 0, 0, 'Le réseau veut toujours des photos de 224 × 224 pixels. Il faut donc rétrécir.'),
  une(taille, 1, 4.6, 'Une photo est une grille de pixels. Ici, chaque nombre est une clarté, de 0 à 255.'),
  une(taille, 2, 8.4, 'Quatre pixels voisins en font un seul. Les deux du milieu comptent plus : ici, 114. Puis on fait pareil dans l’autre sens.'),
  { t: 4.2, pause: P, phrase: 'Sur toute la photo : elle est plus petite, et la feuille reste reconnaissable.', de: [[taille, 6, 1, .14]] },
  { t: 7, pause: P, phrase: 'Puis la normalisation : on divise par 127,5 et on enlève 1. 114 devient −0,11.', de: [[normalisation, 2, 1, .12]] },
  { t: 4, phrase: 'Le réseau a appris avec des nombres entre −1 et 1.\nNous lui parlons dans la même langue.', de: [[normalisation, 5, 1, .12]] },
]);

const convolue = composer('La convolution, pixel par pixel', [
  une(convolution, 0, 0, 'Reprenons notre feuille. Regardons un endroit où passe un bord sombre.'),
  une(convolution, 1, 4, 'En gris, la photo est une grille de nombres : 0 = noir, 255 = blanc.'),
  une(convolution, 2, 3.8, 'Un filtre d’exemple, pour voir les bords : il compare la droite et la gauche.'),
  une(convolution, 3, 9, 'On multiplie chaque pixel par le nombre du filtre, puis on additionne. Ici : −9, presque 0.'),
  une(convolution, 4, 7, 'Puis on avance d’un pixel. Résultat loin de 0 : un bord. Près de 0 : une zone unie.'),
  une(convolution, 5, 4.6, 'Sur toute la photo, ce filtre fait ressortir les bords et les nervures.'),
  une(convolution, 6, 5.4, 'Un réseau a beaucoup de filtres, et il apprend leurs nombres tout seul. Voici ses vraies cartes.'),
]);

const transfere = composer('Le transfert d’apprentissage', [
  une(transfert, 0, 0, 'Qui joue déjà du piano apprend la guitare plus vite. Un réseau aussi peut réutiliser ce qu’il sait.'),
  une(transfert, 1, 5.2, 'Le réseau a déjà appris à voir sur ImageNet : bords, couleurs, formes.'),
  une(transfert, 2, 7, 'D’abord, réseau gelé : seule la dernière couche, toute neuve, apprend nos cinq états.'),
  une(transfert, 3, 6.4, 'Puis, réglage fin : tout le réseau bouge, à tout petits pas. On garde le meilleur moment.'),
  une(transfert, 4, 5.4, 'Partir de zéro : plus lent, moins stable. Un seul entraînement de chaque.\nUne epoch : un passage sur toutes les photos d’entraînement.'),
]);

const compare = composer('Cinq réseaux comparés', [
  une(reseaux, 0, 0, 'Chaque réseau sera une perle. Le meilleur coin est en haut à gauche : juste et rapide.'),
  une(reseaux, 1, 4.2, 'D’abord notre petit réseau, « CNN maison ». Il apprend tout depuis zéro : 0,803.'),
  une(reseaux, 2, 6.4, 'Quatre réseaux connus, déjà entraînés sur ImageNet. Ici, seule la dernière couche apprend.'),
  une(reseaux, 3, 5.4, 'Avec le réglage fin, tout le réseau apprend encore, très doucement. Les perles montent.'),
  une(reseaux, 4, 5.6, 'Notre choix : MobileNetV3-Large. \nEn validation : 0,993 en moyenne. Le réseau seul : 20,7 ms.'),
]);

const regarde = composer('Grad-CAM : où le modèle regarde', [
  une(gradcam, 0, 0, 'Le modèle a répondu. Mais où a-t-il regardé ?'),
  une(gradcam, 1, 5, 'À la fin, le réseau a 960 petites cartes. Case claire : un motif est trouvé ici. En voici quatre.'),
  une(gradcam, 2, 5, 'Chaque carte a un poids : si elle change, la réponse change-t-elle ? 486 poussent pour, 474 contre.'),
  une(gradcam, 3, 8, 'Pour une case : poids × valeur, puis on additionne. Le plus grand total est ramené à 1.'),
  une(gradcam, 4, 7.4, 'On fait ce calcul pour les 49 cases. Un total négatif devient 0. Puis la carte devient lumière.'),
  une(gradcam, 5, 5.6, 'Grad-CAM montre ce qui a compté. En laboratoire, c’est le plus souvent la feuille. Sur le web, moins.'),
]);

const floute = composer('Le flou gaussien, pixel par pixel', [
  une(flou, 0, 0, 'Reprenons notre feuille. Regardons un petit morceau, au bord d’une tache brune.'),
  une(flou, 1, 3.6, 'De près, en gris, la photo est une grille de nombres. 0 = noir, 255 = blanc.'),
  une(flou, 2, 3.6, 'Le filtre est une petite grille de poids. Le centre compte le plus, les coins le moins.'),
  une(flou, 3, 9, 'On multiplie chaque pixel par son poids, on additionne, puis on divise par 16, la somme des poids.'),
  une(flou, 4, 7, 'Le filtre avance d’un pixel et recommence. Chaque nouveau pixel ressemble à ses voisins.'),
  une(flou, 5, 4, 'Avec un filtre plus large (rayon 3), les petits détails disparaissent. Les grandes formes restent.'),
  une(flou, 6, 5.6, 'Sur cette photo, un flou fort fait hésiter le modèle : \nsa confiance tombe à 53 %. Sa réponse reste juste.'),
]);

const mesure = composer('Les résultats du test final', [
  une(mesures, 0, 0, 'Un seul score pour les deux tests, de 0 à 1 : le macro-F1. 1 veut dire parfait.'),
  une(mesures, 1, 4.4, 'Au laboratoire, sur des photos jamais vues : 0,992. Presque parfait.'),
  une(mesures, 2, 5.6, 'Sur les photos du web : 0,314.\nC’est mieux que le hasard, mais très insuffisant.'),
  une(mesures, 3, 7.6, 'Comptons les erreurs : 7 sur 1 083 au laboratoire, 288 sur 473 sur le web.', .7),
  { t: 7.4, phrase: 'Sur le web, 86 % des réponses sont « alternariose » ou « mildiou ». Ces deux maladies ne font que 39 % des photos.', de: [[erreurs, 2, 1, .12]] },
]);

export const ATELIERS = { demarche, preparer, convolue, transfere, compare, regarde, floute, mesure };
