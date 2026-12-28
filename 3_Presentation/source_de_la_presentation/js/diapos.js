// Présentation : les textes et les notes orales des 30 diapositives.
// Tous les chiffres viennent du rapport et de js/valeurs.js ; verifier.py les compare aux fichiers de mesure du projet.
// notes : ce que l'on dit. si : une réponse courte, prête si le jury pose la question.
import { html } from './dom.js';

/** Les huit parties du plan. */
export const PARTIES = ['Titre et membres', 'Idée, problème et objectifs', 'Outils', 'Démarche', 'Approches', 'Comparaison et choix', 'Résultats', 'Limites et conclusion'];

export const ETATS = [
  ['alternariose', 'Alternariose', 'taches brunes en anneaux'],
  ['cladosporiose', 'Cladosporiose', 'taches jaunes diffuses'],
  ['mildiou', 'Mildiou', 'grandes taches sombres'],
  ['septoriose', 'Septoriose', 'nombreuses petites taches rondes'],
  ['saine', 'Feuille saine', 'aucun signe visible'],
];

const QUESTIONS = ['C’est quoi ?', 'À quoi ça sert ?', 'Comment ça marche ?', 'Pourquoi l’avons-nous utilisé ?'];
/** Une diapositive de méthode : une comparaison de tous les jours, puis quatre réponses, toujours dans le même ordre. */
const methode = (titre, comparaison, ...reponses) => html`<div class="texte"><h1>${titre}</h1><p class="chapeau">${comparaison}</p>
  <dl class="questions">${QUESTIONS.map((q, i) => html`<div><dt>${(i === 3 && reponses[4]) || q}</dt><dd>${reponses[i]}</dd></div>`)}</dl></div>`;   // une cinquième réponse : la quatrième question, accordée avec le titre
const liste = (...l) => html`<ul class="gouttes">${l.map((x) => html`<li>${x}</li>`)}</ul>`;
const sens = (mot, texte) => html`<p class="sens"><b>${mot}</b> : ${texte}</p>`;

export const DIAPOS = [
  // ---------------------------------------------------------------- 1. Titre et membres
  { id: 'titre', partie: 0, genre: 'rosee', mot: 'vision', heure: 'aube', court: 'Titre et membres',
    texte: html`<div class="rosee-page"><h1>Reconnaissance des maladies de la feuille de tomate par vision artificielle</h1><p class="noms">Abdelali SAHIA et Hibatallah BAETOUTY</p><p class="module">Module Vision artificielle, 5IAD. Encadré par Pr. Houda ORCHI. Année 2026-2027.</p></div>`,
    notes: ['Bonjour à toutes et à tous. Nous sommes Abdelali Sahia et Hibatallah Baetouty.', 'Notre projet : reconnaître les maladies de la feuille de tomate avec la vision artificielle. La vision artificielle, c’est apprendre à un ordinateur à comprendre une image.', 'Nous allons tout expliquer simplement, avec des animations. Chaque mot technique sera défini tout de suite.'] },

  // ---------------------------------------------------------------- 2. Idée, problème et objectifs
  { id: 'idee', partie: 1, genre: 'idee', heure: 'aube', court: 'L’idée du projet',
    texte: html`<div class="texte"><h1>L’idée : une photo, une réponse</h1><p class="chapeau">Une maladie de la tomate laisse des signes sur la feuille : des taches, des anneaux, du jaune.</p>
      <p class="chapeau">Notre programme regarde la photo d’une feuille et propose l’un de ces cinq états.</p>${sens('Vision artificielle', 'apprendre à un ordinateur à comprendre ce qu’il y a dans une image.')}</div>`,
    notes: ['Quand une tomate est malade, sa feuille change. On voit des taches, des anneaux ou des zones jaunes. Une personne habituée reconnaît ces signes.', 'Notre idée : donner ce regard à un téléphone. On prend une photo, et le programme propose un état parmi cinq : quatre maladies, ou une feuille saine.', 'La feuille qui tourne ici est une image d’exemple. Elle n’a servi à aucune mesure.'] },
  { id: 'probleme', partie: 1, atelier: 'domaine', heure: 'aube', court: 'Le problème et les objectifs',
    texte: html`<div class="texte"><h1>Bon en laboratoire, perdu ailleurs</h1><p class="chapeau">Comme un élève qui révise toujours le même exercice : à l’examen, une question un peu différente le perd.</p>
      ${sens('Changement de domaine', 'les photos rencontrées ne ressemblent plus à celles de l’apprentissage.')}<h2>Nos trois objectifs</h2>
      ${liste(html`<b>Reconnaître</b> les cinq états avec un modèle assez léger pour un téléphone.`, html`<b>Mesurer</b> ce qu’il vaut sur des photos d’une autre origine.`, html`<b>Comprendre</b> ses erreurs, et lui permettre de dire « je ne sais pas ».`)}</div>`,
    notes: ['Un modèle, c’est un programme qui a appris avec des exemples. Beaucoup de modèles dépassent 99 % sur des photos de laboratoire. Mais ces photos sont faciles : une feuille coupée, posée sur un fond uni.', 'Dans une étude connue, celle de Mohanty en 2016, le même modèle passe de 99 % à environ 31 % sur des photos d’une autre origine. On appelle cela un changement de domaine.', 'Nous avons donc trois objectifs : reconnaître, mesurer honnêtement, et comprendre les erreurs.'] },

  // ---------------------------------------------------------------- 3. Outils
  { id: 'outils', partie: 2, atelier: 'outils', heure: 'jour', court: 'Nos outils et leur rôle',
    texte: html`<div class="texte"><h1>Nos outils et leur rôle</h1><p class="chapeau">Comme dans une cuisine : l’un lave, l’autre coupe, le dernier cuit.</p>
      ${liste(html`<b>Python</b> : relie tous les outils.`, html`<b>NumPy</b> : calcule sur les pixels.`, html`<b>Pillow</b> : ouvre et transforme les photos.`, html`<b>TensorFlow et Keras</b> : construisent le réseau et l’entraînent.`, html`<b>LiteRT et Android</b> : font tourner le modèle dans le téléphone.`)}
      <p class="sens">Et autour : <b>Matplotlib</b> trace les graphiques, <b>Docker</b> garde partout les mêmes réglages, <b>Git</b> garde l’historique.</p></div>`,
    notes: ['Chaque outil a son travail. Python relie tout. NumPy voit la photo comme un tableau de nombres, et calcule dessus. Pillow ouvre la photo, la redresse et change sa taille.', 'TensorFlow et Keras construisent le réseau de neurones : c’est le programme qui apprend, avec beaucoup de nombres réglables. LiteRT, la version légère de TensorFlow, le fait tourner dans le téléphone Android.', 'Autour, trois aides. Matplotlib trace nos graphiques. Docker est une boîte qui contient tout le nécessaire : le programme marche pareil sur chaque ordinateur. Git garde chaque version de notre travail.'],
    si: [['Pourquoi pas OpenCV ?', 'Nous n’en avons pas eu besoin. Pillow et NumPy font ici ce travail : ouvrir, redresser, réduire et calculer.']] },

  // ---------------------------------------------------------------- 4. Démarche
  { id: 'donnees', partie: 3, atelier: 'donnees', heure: 'jour', court: 'Nos photos',
    texte: html`<div class="texte"><h1>Des photos pour apprendre et tester</h1><p class="chapeau">Comme à l’école : des exercices pour apprendre, un examen blanc pour choisir, puis un examen final.</p>
      ${liste(html`<b>Entraînement</b>, 5 043 photos : le réseau apprend.`, html`<b>Validation</b>, 1 083 photos : nous comparons et nous choisissons.`, html`<b>Test interne</b>, 1 083 photos de laboratoire jamais vues.`, html`<b>Test externe</b>, 473 photos du web, d’une autre origine.`)}
      ${sens('Fuite de données', 'une même feuille dans deux groupes. L’examen devient trop facile.')}</div>`,
    notes: ['Nos photos viennent de PlantVillage, une base publique de photos de laboratoire. Nous en gardons 7 209, partagées en trois groupes.', 'Nous avons trouvé un piège : 144 feuilles étaient présentes dans plusieurs groupes. C’est comme donner la réponse avant l’examen. Nous avons refait le partage feuille par feuille.', 'Le dernier groupe vient du web : 473 photos de PlantDoc. Le modèle ne les a jamais vues.'],
    si: [['Avez-vous regardé les photos du web avant le test ?', 'Oui, pour vérifier leurs étiquettes. Mais aucun modèle n’a été noté dessus avant le test final.'],
      ['Les photos de l’animation viennent-elles du test ?', 'Non. Toutes les feuilles montrées viennent de la validation. Elles servent d’exemple.']] },
  { id: 'telephone', partie: 3, atelier: 'telephone', heure: 'jour', court: 'Le pipeline du téléphone',
    texte: html`<div class="texte"><h1>Le pipeline : de la photo à la réponse</h1><p class="chapeau">Comme une chaîne d’usine : la photo passe de poste en poste, et chaque poste fait une seule chose.</p>
      ${sens('Pipeline', 'une suite d’étapes. La sortie de l’une est l’entrée de la suivante.')}
      ${liste(html`<b>Photo</b> : prise ou choisie dans le téléphone.`, html`<b>Prétraitement</b> : redresser, puis réduire à 224 × 224 pixels.`, html`<b>Réseau</b> MobileNetV3-Large : il donne cinq scores.`, html`<b>Confiance</b> : assez haute, on répond. Trop basse, on le dit.`)}</div>`,
    notes: ['Voici le chemin complet d’une photo dans le téléphone. D’abord, on la redresse et on la réduit à 224 pixels sur 224.', 'Ensuite, le réseau la regarde et donne cinq scores, un par état. Enfin, on calcule la confiance. Si elle dépasse le seuil, on affiche la réponse. Sinon, on affiche « résultat incertain ».', 'Tout se passe dans le téléphone, sans Internet.'] },
  { id: 'entrainement', partie: 3, atelier: 'entrainement', heure: 'jour', court: 'Le pipeline d’entraînement',
    texte: html`<div class="texte"><h1>Comment le modèle a été construit</h1><p class="chapeau">Comme pour une équipe : on s’entraîne, on choisit le meilleur joueur, puis on joue un seul match officiel.</p>
      ${sens('Réseau de neurones', 'un programme fait de nombres réglables, qu’il ajuste seul en regardant des exemples.')}<h2>Trois règles d’honnêteté</h2>
      ${liste(html`Choisir <b>sans regarder le test</b>.`, html`Écrire les règles <b>avant</b> de voir les résultats.`, html`Recommencer chaque entraînement <b>cinq fois</b>, puis faire la moyenne.`)}</div>`,
    notes: ['Sur l’ordinateur, nous avons entraîné cinq réseaux. Un réseau de neurones contient beaucoup de nombres. À chaque erreur, il les ajuste un peu.', 'Nous avons suivi trois règles. Choisir avec la validation, jamais avec le test. Écrire nos règles avant de voir les résultats. Et recommencer cinq fois, parce que le hasard joue un rôle au départ.', 'Le test final n’a été ouvert qu’une seule fois.'] },

  // ---------------------------------------------------------------- 5. Approches : préparer la photo
  { id: 'taille', partie: 4, groupe: 'Préparer la photo', atelier: 'taille', heure: 'jour', court: 'Réduire la taille',
    texte: methode('Réduire la taille', 'Comme résumer une page en quelques lignes : moins de place, mais l’essentiel reste.',
      html`Remplacer des <b>pixels</b>, les petits carrés de couleur de l’image, par moins de pixels.`,
      'À donner au réseau une image toujours de la même taille : 224 × 224.',
      html`Chaque nouveau pixel mélange ses anciens voisins. Le plus proche compte le plus. C’est l’<b>interpolation bilinéaire</b>.`,
      'Le réseau attend cette taille. Et une petite image se calcule plus vite.', 'Pourquoi l’avons-nous fait ?'),
    notes: ['Une image est une grille de petits carrés de couleur : les pixels. Chaque pixel est décrit par trois nombres : rouge, vert et bleu. Ici, pour faire simple, nous en montrons un seul : sa clarté.', 'Le réseau veut toujours une image de 224 sur 224. Il faut donc réduire la photo. Pour chaque nouveau pixel, on regarde les anciens pixels autour, et on fait un mélange. Le plus proche compte le plus.', 'Ce mélange s’appelle l’interpolation bilinéaire. Dans l’animation, tous les nombres viennent d’une vraie photo.'],
    si: [['Et au bord de l’image ?', 'Il n’y a plus que trois pixels sous la fenêtre. Leurs poids sont ajustés pour que le total fasse toujours 1.']] },
  { id: 'normalisation', partie: 4, groupe: 'Préparer la photo', atelier: 'normalisation', heure: 'jour', court: 'Normaliser les couleurs',
    texte: methode('Normaliser les pixels', 'Comme passer des mètres aux kilomètres : la même route, écrite avec d’autres nombres.',
      html`Changer l’échelle des pixels : de <b>0 à 255</b>, vers <b>−1 à 1</b>.`,
      'Un réseau apprend mieux avec de petits nombres, placés autour de zéro.',
      'On divise le pixel par 127,5, puis on enlève 1. Ainsi, 255 devient 1 et 0 devient −1.',
      'MobileNetV3 a appris avec cette échelle. Il faut lui parler dans la même langue.', 'Pourquoi l’avons-nous fait ?'),
    notes: ['Chaque nombre d’un pixel va de 0 à 255. Pour un réseau, ces nombres sont grands. On change donc l’échelle.', 'On divise par 127,5, puis on enlève 1. Par exemple, 255 devient 1, et 0 devient moins 1. L’image ne change pas : seule l’écriture change.', 'Le réseau que nous utilisons a appris avec cette échelle. Avec une autre, il ne comprendrait plus bien l’image.'] },
  { id: 'augmentation', partie: 4, groupe: 'Préparer la photo', atelier: 'augmentation', heure: 'jour', court: 'Augmenter les données', longue: true,
    texte: methode('Augmenter les données', 'Comme réviser avec la même question, posée chaque fois un peu autrement.',
      html`Créer des <b>variantes</b> d’une même photo pendant l’entraînement.`,
      'À montrer plus de situations au réseau, sans prendre de nouvelles photos.',
      'Au hasard : un miroir, une petite rotation, un zoom, une autre lumière.',
      html`Pour l’essayer, sur MobileNetV3-Small. Sa note sur les photos abîmées monte un peu : <b>+0,0099</b>. Notre règle demandait +0,01 : nous ne l’avons pas gardée.`, 'Pourquoi l’avons-nous essayé ?'),
    notes: ['Avec une seule photo, on peut en fabriquer plusieurs : on la retourne, on la penche, on change la lumière. La maladie reste la même. C’est l’augmentation de données.', 'Nous l’avons testée sur MobileNetV3-Small. Sur des photos abîmées exprès, sa note, de 0 à 1, monte de 0,0099. Mais nous avions écrit une règle avant : il fallait gagner au moins 0,01.', 'C’est très proche, mais nous avons respecté notre règle. Le modèle final n’utilise donc pas l’augmentation.'] },

  // ---------------------------------------------------------------- 5. Approches : reconnaître
  { id: 'convolution', partie: 4, groupe: 'Reconnaître', atelier: 'convolution', heure: 'jour', court: 'La convolution',
    texte: methode('La convolution', 'Comme passer une petite loupe sur toute la photo, à la recherche d’un seul détail.',
      html`Une petite grille de nombres, le <b>filtre</b> (ou <b>noyau</b>), qui glisse sur toute l’image.`,
      'À faire ressortir un motif : un bord, une tache, une texture.',
      'On multiplie chaque pixel par le nombre posé dessus. On additionne tout. On avance d’un pixel.',
      html`C’est la brique de base d’un <b>CNN</b>, un réseau à convolutions. Il apprend seul ses filtres.`, 'Pourquoi l’avons-nous utilisée ?'),
    notes: ['La convolution est l’idée la plus importante. On prend une petite grille de nombres, le filtre, qu’on appelle aussi noyau. On la pose sur l’image. On multiplie, on additionne, et on obtient un seul nombre. Puis on avance d’un pixel.', 'Ici, le filtre cherche des bords verticaux. Quand il tombe sur un bord, le résultat est loin de zéro, en positif ou en négatif.', 'Ce filtre est un exemple. Dans un vrai réseau, personne ne choisit ces nombres : le réseau les apprend.'] },
  { id: 'relu', partie: 4, groupe: 'Reconnaître', atelier: 'relu', heure: 'jour', court: 'ReLU et max pooling',
    texte: methode('ReLU et max pooling', 'Comme trier des notes : on raye les mauvaises, puis on garde la meilleure de chaque groupe.',
      html`<b>ReLU</b> met les nombres négatifs à 0. Le <b>max pooling</b> garde le plus grand nombre sur quatre.`,
      'À garder les motifs trouvés, et à rendre l’image plus petite.',
      'Un négatif devient 0, un positif ne change pas. Puis chaque carré de 2 × 2 donne son maximum.',
      'Notre petit CNN fait ces deux gestes après chaque convolution. Le calcul devient plus léger.', 'Pourquoi les avons-nous utilisés ?'),
    notes: ['Après la convolution, on a une grille avec des nombres positifs et négatifs. ReLU fait une chose toute simple : si un nombre est négatif, il devient zéro.', 'Puis le max pooling regarde des carrés de deux sur deux, et garde seulement le plus grand nombre. La grille devient quatre fois plus petite, et les motifs importants restent.', 'Nous utilisons ces deux gestes dans le petit réseau que nous avons écrit nous-mêmes.'],
    si: [['MobileNetV3 utilise-t-il ReLU ?', 'En partie. Il utilise aussi une version plus douce, le h-swish. L’idée est la même : garder les nombres positifs et réduire les négatifs.'], ['Rien entre la convolution et ReLU ?', 'Si, la normalisation par lot : elle remet les nombres à une échelle régulière. L’apprentissage est plus stable.']] },
  { id: 'transfert', partie: 4, groupe: 'Reconnaître', atelier: 'transfert', heure: 'jour', court: 'Le transfert d’apprentissage',
    texte: methode('Le transfert d’apprentissage', 'Comme un pianiste qui apprend la guitare : il ne repart pas de zéro.',
      html`Partir d’un réseau qui sait déjà voir. Il a appris sur <b>ImageNet</b>, une grande base d’images générales.`,
      'À apprendre mieux, même avec peu de photos de feuilles.',
      html`D’abord, seule la dernière couche apprend. Ensuite, on ajuste tout, très doucement : c’est le <b>réglage fin</b>.`,
      html`En moyenne, sur la validation : <b>0,803</b> pour notre CNN parti de zéro, <b>0,993</b> pour MobileNetV3-Large avec transfert.`),
    notes: ['Un pianiste qui commence la guitare connaît déjà les notes. Pour un réseau, c’est pareil. Il a déjà appris à voir des bords, des couleurs et des formes sur des images générales.', 'Nous gardons ce savoir, et nous changeons la fin pour nos cinq états. Puis nous ajustons tout le réseau, très doucement. C’est le réglage fin.', 'La différence est grande. En moyenne, sur la validation, avec une note de 0 à 1, notre petit réseau parti de zéro obtient 0,803. MobileNetV3-Large, avec transfert et réglage fin, obtient 0,993.'],
    si: [['Pourquoi la courbe s’arrête-t-elle plus bas que 0,803 ?', 'Elle montre un seul entraînement : au mieux 0,783. Le nombre 0,803 est la moyenne de cinq entraînements.'], ['Quels réglages ?', 'L’optimiseur Adam, avec un pas de 0,001 pour la dernière couche, puis 0,0001 pour le réglage fin. Dix passages au plus sur les photos. On s’arrête après trois passages sans progrès.']] },
  { id: 'softmax', partie: 4, groupe: 'Reconnaître', atelier: 'softmax', heure: 'dore', court: 'Des scores à la réponse',
    texte: methode('Des scores à la réponse', 'Comme un vote : chaque état reçoit des voix, puis on regarde la part de chacun.',
      html`<b>Softmax</b> transforme cinq scores en cinq parts qui font 100 %.`,
      html`À obtenir une <b>confiance</b>, et à pouvoir dire « je ne sais pas ».`,
      html`La <b>température</b>, 1,509, calme une confiance trop haute. Sous le <b>seuil</b>, 32,4 %, l’application ne répond pas.`,
      'Un réseau donne toujours une réponse, même quand il ne sait pas. Le seuil lui permet de douter.'),
    notes: ['Le réseau sort cinq scores, difficiles à lire. Softmax les transforme en parts, comme les résultats d’un vote. Il utilise l’exponentielle : un calcul qui rend chaque nombre positif, et qui grossit les plus grands. Le total fait toujours 100 %.', 'Mais un réseau est souvent trop sûr de lui. On divise donc les scores par un nombre, la température. Ici, 1,509. Les parts deviennent plus prudentes.', 'Enfin, il y a un seuil. Si la confiance est plus basse que 32,4 %, l’application affiche « résultat incertain ».'],
    si: [['Le téléphone donne-t-il exactement les mêmes nombres ?', 'Presque. Sa version allégée arrondit un peu : 73,5 % au lieu de 74,0 % sur cette photo. La réponse est la même.']] },

  // ---------------------------------------------------------------- 5. Approches : comprendre
  { id: 'gradcam', partie: 4, groupe: 'Comprendre', atelier: 'gradcam', heure: 'dore', court: 'Grad-CAM',
    texte: methode('Grad-CAM : où regarde-t-il ?', 'Comme demander à un élève de surligner les mots qui l’ont aidé à répondre.',
      html`Une <b>carte de chaleur</b>, posée sur la photo. Plus c’est clair, plus la zone a compté.`,
      'À voir les zones qui ont le plus compté dans la réponse.',
      'Le réseau produit beaucoup de petites cartes. On donne un poids à chacune, on additionne, on garde le positif.',
      html`Pour vérifier qu’il regarde la feuille. En laboratoire, le point le plus fort est sur la feuille dans <b>92 %</b> des images. Sur le web : <b>72 %</b>.`),
    notes: ['Un réseau donne une réponse, mais il ne dit pas pourquoi. Grad-CAM nous aide : il éclaire les zones qui ont le plus compté, et il assombrit le reste.', 'Le réseau fabrique beaucoup de petites cartes. On donne un poids à chacune. Ce poids s’appelle le gradient : de combien le score change quand la carte change un peu. C’est le « Grad » de Grad-CAM. Puis on les additionne.', 'Le résultat est utile : en laboratoire, le point le plus fort est sur la feuille dans 92 % des images. Sur le web, seulement 72 %. Le modèle semble donc regarder plus souvent le décor. C’est un indice, pas une preuve.'],
    si: [['Et CAM ?', '« Class Activation Map » : la carte des zones qui activent une réponse.'], ['Sur combien d’images ?', '1 083 photos de laboratoire, celles de la validation, et 470 photos du web.']] },
  { id: 'masque', partie: 4, groupe: 'Comprendre', atelier: 'masque', heure: 'dore', court: 'Effacer le fond', longue: true,
    texte: methode('Effacer le fond, puis la feuille', 'Comme cacher la moitié d’une photo, pour savoir ce qui donnait la réponse.',
      html`Un <b>masque</b> : une image en deux couleurs, qui dit quels pixels garder.`,
      'À tester le modèle avec la feuille seule, puis avec le fond seul.',
      html`On mesure la <b>saturation</b>, la force de la couleur. À partir de 0,20 : c’est la feuille. Sinon : c’est le fond.`,
      html`Sans la feuille, le modèle garde un score de <b>0,348</b>. Le hasard donnerait <b>0,196</b>. Le fond contient donc un indice.`, 'Pourquoi l’avons-nous fait ?'),
    notes: ['Nous voulions savoir si le modèle triche avec le fond. Alors nous avons effacé le fond, puis nous avons effacé la feuille.', 'Pour séparer les deux, nous regardons la saturation, c’est-à-dire la force de la couleur. La feuille est colorée, le fond est gris. Notre masque n’est pas parfait : on devine encore la forme de la feuille, et il oublie quelques taches.', 'Sans la feuille, le modèle devrait répondre au hasard. Or il fait mieux que le hasard : 0,348 contre 0,196. Le fond des photos de laboratoire contient donc un indice. C’est un défaut de cette base de photos.'],
    si: [['Avez-vous une autre preuve ?', 'Oui. Un calcul très simple, avec seulement huit pixels pris au bord de la photo, obtient déjà 0,547. Ces pixels montrent le fond, pas la maladie. M. A. Noyan avait décrit ce défaut en 2022.']] },

  // ---------------------------------------------------------------- 5. Approches : mettre à l'épreuve
  { id: 'flou', partie: 4, groupe: 'Mettre à l’épreuve', atelier: 'flou', heure: 'nuit', court: 'Le flou gaussien',
    texte: methode('Le flou gaussien', 'Comme regarder à travers une vitre embuée : les détails fondent les uns dans les autres.',
      'Un filtre qui remplace chaque pixel par une moyenne de ses voisins.',
      html`À adoucir une image. Ici, à imiter une photo <b>mal mise au point</b>.`,
      'Le pixel du centre compte le plus, les coins comptent le moins. On multiplie, on additionne, on divise.',
      'Pour savoir si le modèle tient quand la photo est floue. De près, la mise au point est difficile.'),
    notes: ['Nous abîmons maintenant les photos exprès, pour voir si le modèle tient. Première épreuve : le flou.', 'Le flou gaussien fait une moyenne. Chaque pixel est mélangé avec ses voisins. Celui du centre compte 4, ses voisins directs comptent 2, les coins comptent 1. On additionne, puis on divise par 16.', 'La grille de 3 sur 3 est un exemple pour comprendre. « Gaussien » veut dire : beaucoup de poids au centre, de moins en moins vers les bords. Plus le rayon est grand, plus le flou mélange loin.'] },
  { id: 'bruit', partie: 4, groupe: 'Mettre à l’épreuve', atelier: 'bruit', heure: 'nuit', court: 'Le bruit gaussien',
    texte: methode('Le bruit gaussien', 'Comme la neige sur une vieille télévision : de petits points qui ne devraient pas être là.',
      'De petits nombres, tirés au hasard, ajoutés à chaque pixel.',
      html`À imiter le grain d’une photo prise <b>avec peu de lumière</b>.`,
      'Le hasard donne souvent un nombre proche de zéro, rarement un grand. On l’ajoute, et on reste entre 0 et 255.',
      'Pour trouver la limite du modèle. Avec un bruit très fort, il change de réponse.'),
    notes: ['Quand on prend une photo avec peu de lumière, on voit du grain. C’est le bruit. Pour l’imiter, on ajoute à chaque pixel un petit nombre tiré au hasard.', '« Gaussien » veut dire que les petits nombres sont fréquents, et les grands sont rares. Au niveau 20, environ deux nombres sur trois sont entre moins 20 et plus 20.', 'Sur notre photo d’exemple, le modèle résiste longtemps. Mais avec un bruit très fort, il se trompe de maladie.'] },
  { id: 'lumiere', partie: 4, groupe: 'Mettre à l’épreuve', atelier: 'lumiere', heure: 'nuit', court: 'Lumière et contraste', longue: true,
    texte: methode('Lumière et contraste', 'Comme tourner le bouton d’une lampe, ou regarder à travers une vitre sale.',
      'Deux petits calculs, essayés séparément sur chaque pixel.',
      html`À imiter l’ombre, le plein soleil ou un <b>ciel gris</b>.`,
      html`<b>Luminosité</b> : on multiplie le pixel. <b>Contraste</b> : on l’éloigne de la moyenne, ou on l’en rapproche.`,
      'Dehors, la lumière change tout le temps. Le modèle doit tenir quand même.', 'Pourquoi les avons-nous utilisés ?'),
    notes: ['Dehors, la lumière n’est jamais la même. Nous imitons cela avec deux calculs très simples.', 'La luminosité : on multiplie chaque pixel par le même nombre. Si le résultat dépasse 255, on le bloque à 255, et des détails sont perdus.', 'Le contraste : on prend la valeur moyenne de l’image. On éloigne les pixels de cette moyenne, et les différences se voient plus. On les rapproche, et l’image devient grise.'] },
  { id: 'jpeg', partie: 4, groupe: 'Mettre à l’épreuve', atelier: 'jpeg', heure: 'nuit', court: 'La compression JPEG', longue: true,
    texte: methode('La compression JPEG', 'Comme un résumé : plus il est court, plus il perd de détails.',
      'Une façon d’enregistrer une photo avec beaucoup moins de mémoire.',
      'À envoyer et à garder des photos légères. Les téléphones le font tous les jours.',
      html`La photo est coupée en carrés de 8 × 8 pixels. Les plus petits détails sont <b>arrondis à zéro</b>.`,
      'Une photo reçue par message est souvent très compressée. À la qualité 10, le modèle change de réponse.', 'Pourquoi l’avons-nous utilisée ?'),
    notes: ['Presque toutes les photos de nos téléphones sont en JPEG. Pour gagner de la place, le JPEG coupe l’image en petits carrés de huit sur huit.', 'Dans chaque carré, il sépare les grandes formes et les petits détails : c’est la transformée en cosinus discrète, la DCT. Puis il divise et il arrondit : c’est la quantification. Beaucoup de petits détails deviennent zéro : ils ne coûtent presque rien à enregistrer.', 'À très basse qualité, 10 sur 100, on voit les carrés, et le modèle change même de réponse.'] },
  { id: 'recadrage', partie: 4, groupe: 'Mettre à l’épreuve', atelier: 'recadrage', heure: 'nuit', court: 'Le recadrage', longue: true,
    texte: methode('Le recadrage', 'Comme s’approcher trop près d’un tableau : on voit un morceau, on perd l’ensemble.',
      'Garder le centre de la photo, puis l’agrandir à la taille d’avant.',
      html`À imiter une photo prise <b>de trop près</b>.`,
      'On garde 50 % de la largeur et 50 % de la hauteur : il ne reste qu’un quart des pixels.',
      html`Pour savoir si un mauvais cadrage le gêne. C’est l’épreuve la plus dure : une note de <b>0,868</b> sur 1 en moyenne, contre 0,908 pour le flou.`),
    notes: ['Dernière épreuve : on prend la photo de trop près. On garde seulement le centre, puis on l’agrandit.', 'Attention au calcul : garder la moitié de la largeur et la moitié de la hauteur, c’est garder un quart de l’image. Les trois quarts sont perdus.', 'C’est l’épreuve la plus difficile pour notre modèle : 0,868 en moyenne, sur quatre recadrages. Il ne voit plus la forme de la feuille, ni toutes les taches.'] },

  // ---------------------------------------------------------------- 6. Comparaison et choix
  { id: 'reseaux', partie: 5, atelier: 'reseaux', heure: 'dore', court: 'Les réseaux comparés',
    texte: html`<div class="texte"><h1>Cinq réseaux comparés</h1><p class="chapeau">Comme une course : les mêmes photos et le même téléphone pour tous.</p>
      ${sens('Macro-F1', 'une note de 0 à 1. On note chaque état séparément, puis on fait la moyenne des cinq.')}
      ${liste(html`<b>Un CNN maison</b> : petit, écrit par nous, entraîné depuis zéro.`, html`<b>Quatre réseaux déjà entraînés</b> : MobileNetV2, MobileNetV3-Small, MobileNetV3-Large et EfficientNet-B0.`, html`<b>Le retenu</b> : MobileNetV3-Large, avec réglage fin.`)}</div>`,
    notes: ['Nous avons comparé cinq réseaux. Un petit, écrit par nous. Et quatre réseaux connus, qui avaient déjà appris sur des images générales.', 'Pour les noter, nous utilisons le macro-F1. C’est une note entre 0 et 1. Chaque état compte autant que les autres, même s’il a moins de photos.', 'Le choix est fait sur la validation. MobileNetV3-Large, avec réglage fin, arrive à 0,993. Il reste rapide : environ 21 millisecondes sur le téléphone, pour le réseau seul.'],
    si: [['Et EfficientNet-B0 avec réglage fin ?', 'Il arrive aussi à 0,993. Mais il est presque trois fois plus lent.'], ['Pourquoi votre petit CNN est-il plus lent que MobileNetV3 ?', 'Son fichier est petit, mais il fait 621 millions d’opérations par photo, contre 214 pour MobileNetV3-Large. MobileNet coupe chaque convolution en deux étapes légères : c’est la convolution séparable.'], ['21 ou 28 millisecondes ?', '21 pour le réseau seul. 28 avec la préparation de l’image.']] },
  { id: 'raisons', partie: 5, genre: 'raisons', heure: 'dore', court: 'Les raisons de nos choix',
    texte: html`<div class="texte"><h1>Pourquoi ces choix ?</h1><p class="chapeau">Chaque décision a une raison, et cette raison est un nombre mesuré.</p>
      ${sens('Robustesse', 'la note moyenne du modèle sur six épreuves : lumière, contraste, flou, bruit, JPEG et recadrage.')}
      ${sens('Réglage fin', 'ajuster tout le réseau, très doucement, sur nos photos.')}<p class="chapeau">Un choix peut aussi être de ne pas garder une idée : c’est le cas de l’augmentation.</p></div>`,
    page: html`<ol class="raisons">
      <li><strong>+0,106 à +0,151</strong><div><h3>Le transfert, plutôt que partir de zéro</h3><p>Au test interne, les quatre réseaux déjà entraînés dépassent notre CNN.</p></div></li>
      <li><strong>0,944 → 0,982</strong><div><h3>Le réglage fin, gardé</h3><p>MobileNetV3-Small, sur la validation, sans augmentation : gelé, puis réglé en entier.</p></div></li>
      <li><strong>+0,0099</strong><div><h3>L’augmentation, non gardée</h3><p>Le gain de robustesse, sur MobileNetV3-Small. Notre règle, écrite avant l’essai, demandait au moins 0,01.</p></div></li>
      <li><strong>0,934 contre 0,888</strong><div><h3>MobileNetV3-Large, plutôt que Small</h3><p>Il résiste mieux aux photos abîmées : c’est sa robustesse moyenne.</p></div></li>
      <li><strong>21 ms contre 58 ms</strong><div><h3>MobileNetV3-Large, plutôt qu’EfficientNet-B0</h3><p>Rien ne prouve qu’EfficientNet-B0 est meilleur, et il est presque trois fois plus lent.</p></div></li></ol>`,
    notes: ['Voici nos cinq décisions, avec leurs raisons. Le transfert apporte entre 0,106 et 0,151 de plus que notre réseau parti de zéro. Le réglage fin aide encore : de 0,944 à 0,982.', 'L’augmentation gagne 0,0099, mais notre règle demandait 0,01. Nous ne l’avons pas gardée.', 'Enfin, nous choisissons MobileNetV3-Large. Il résiste mieux que le Small aux photos abîmées. Et il est presque trois fois plus rapide qu’EfficientNet : rien ne prouve que celui-ci soit meilleur.'] },

  // ---------------------------------------------------------------- 7. Résultats
  { id: 'avantapres', partie: 6, genre: 'compare', heure: 'dore', court: 'Avant et après',
    texte: html`<div class="texte"><h1>Avant et après</h1><p class="chapeau">Faites glisser la goutte : à gauche, la photo d’origine ; à droite, la photo abîmée.</p><div class="effets" role="group" aria-label="Choisir l’épreuve"></div>
      <p class="chapeau">Puis augmentez la force. Les deux réponses sont celles de notre modèle.</p><div class="niveaux" role="group" aria-label="Choisir la force"></div>
      ${sens('Confiance', 'la part que le modèle donne à sa réponse. Elle peut être haute, même si la réponse est fausse.')}</div>`,
    notes: ['Ici, vous pouvez voir l’effet de chaque épreuve sur une vraie photo. Je déplace la goutte : à gauche l’original, à droite la photo abîmée.', 'À côté, il y a la vraie réponse de notre modèle, avec sa confiance. La bonne réponse est « alternariose ».', 'Regardez avec un bruit de 30 : le modèle dit « septoriose ». Et avec un JPEG de qualité 10, il se trompe avec plus de 96 % de confiance. Une confiance haute n’est pas une preuve.'] },
  { id: 'mesures', partie: 6, atelier: 'mesures', heure: 'dore', court: 'Les mesures',
    texte: html`<div class="texte"><h1>Un résultat à deux faces</h1><p class="chapeau">Comme une voiture parfaite sur circuit, et perdue sur une piste de montagne.</p>
      ${liste(html`<b>En laboratoire : 0,992</b>. 7 erreurs sur 1 083 photos, aucune feuille saine dite malade.`, html`<b>Sur le web : 0,314</b>. 288 erreurs sur 473 photos.`, html`<b>Mieux que le hasard</b> (environ 0,20), mais pas prêt pour le terrain.`)}
      ${sens('Intervalle à 95 %', 'on recalcule la note avec beaucoup de tirages au sort de nos photos. 95 % des notes tombent dans cette zone.')}</div>`,
    notes: ['Voici le résultat le plus important. Sur des photos de laboratoire jamais vues, le modèle obtient 0,992. Il fait 7 erreurs sur 1 083 photos.', 'Sur des photos du web, il tombe à 0,314. Il fait 288 erreurs sur 473 photos.', 'C’est mieux que le hasard, mais ce n’est pas suffisant pour le terrain. Si nous avions montré seulement le premier nombre, nous aurions donné une fausse image de notre travail.'] },
  { id: 'erreurs', partie: 6, atelier: 'erreurs', heure: 'dore', court: 'Les erreurs',
    texte: html`<div class="texte"><h1>Quelles erreurs fait-il ?</h1><p class="chapeau">Comme un élève stressé qui donne toujours les deux mêmes réponses.</p>
      ${sens('Matrice de confusion', 'un tableau. Chaque ligne est la vraie réponse, chaque colonne est la réponse du modèle.')}
      ${liste(html`Sur le web, <b>86 %</b> des réponses sont « mildiou » ou « alternariose ». Ces deux maladies ne font que <b>39 %</b> des photos.`, html`<b>50 feuilles saines sur 59</b> sont dites malades.`, html`Il est sûr de lui à <b>87 %</b> en moyenne, et il a raison dans <b>39 %</b> des cas.`)}</div>`,
    notes: ['Regardons les erreurs. Sur le web, le modèle répond presque toujours « mildiou » ou « alternariose ». C’est 86 % de ses réponses, alors que ces maladies ne font que 39 % des photos.', 'Autre problème : 50 feuilles saines sur 59 sont dites malades. Pourquoi ? En laboratoire, le fond donnait un indice. Sur le web, cet indice n’existe plus. Ce n’est sans doute pas la seule cause.', 'Et il reste sûr de lui : 87 % de confiance en moyenne, pour 39 % de bonnes réponses. Notre seuil a été réglé en laboratoire. Sur le web, il n’a refusé aucune des 473 photos : il ne protège donc pas assez.'],
    si: [['Et avec un seuil plus haut ?', 'Avec un seuil de 90,9 %, le modèle répond à 58 % des photos du web, et 56 % de ces réponses restent fausses. Le seuil seul ne suffit pas.'], ['Et si on recadre la feuille ?', 'La note passe de 0,315 à 0,342. L’écart est trop petit pour conclure.']] },
  { id: 'application', partie: 6, genre: 'application', heure: 'aube', court: 'L’application',
    texte: html`<div class="texte"><h1>Dans le téléphone, sans Internet</h1><p class="chapeau">Le modèle tourne dans une application Android. Aucune photo n’est envoyée.</p>
      <div class="chiffres"><div><strong>6,1 Mo</strong><span>le modèle allégé, au lieu de 11,9</span></div><div><strong>1 580</strong><span>images comparées : les mêmes réponses que sur l’ordinateur</span></div><div><strong>28 ms</strong><span>environ, pour préparer et lire une petite image</span></div><div><strong>0,4 s</strong><span>du choix à la réponse, pour une photo de 12 millions de pixels</span></div></div>
      ${sens('FP16', 'chaque nombre du modèle est écrit sur 16 bits au lieu de 32. Aucune réponse n’a changé au test interne.')}
      <p class="chapeau">C’est une <b>aide à l’observation</b>, jamais un diagnostic.</p></div>`,
    page: null,
    notes: ['Le modèle est dans une application Android. Il pèse 6,1 mégaoctets, parce que chaque nombre est écrit sur deux fois moins de bits. Aucune réponse n’a changé au test interne.', 'Il répond en moins d’une demi-seconde, sans Internet. La photo ne quitte pas le téléphone.', 'À gauche, une réponse avec sa confiance. À droite, une image trop abîmée : l’application préfère dire « résultat incertain ». C’est une aide pour observer, jamais un diagnostic.'],
    si: [['Pourquoi l’écran affiche-t-il un seuil de 33 % ?', 'Le seuil exact est 32,4 %. L’écran l’arrondit au-dessus.']] },

  // ---------------------------------------------------------------- 8. Limites et conclusion
  { id: 'limites', partie: 7, genre: 'limites', heure: 'aube', court: 'Limites et améliorations',
    texte: html`<div class="texte"><h1>Limites et améliorations</h1><p class="chapeau">Dire ce qui manque fait aussi partie du travail. Chaque limite nous donne une piste.</p>
      ${sens('Étiquette', 'le nom de la maladie écrit avec chaque photo. Le réseau la croit toujours, même si elle est fausse.')}</div>`,
    page: html`<div class="deux"><section><h2>Ce qui limite</h2><ul><li><b>Des étiquettes non relues</b>Aucun spécialiste des plantes ne les a vérifiées.</li><li><b>Cinq états seulement</b>Devant une autre plante, le modèle choisit quand même l’un des cinq.</li><li><b>Pas encore le champ</b>Nos photos externes viennent du web, pas d’un champ marocain.</li><li><b>Un seul téléphone mesuré</b>Un Samsung Galaxy A17.</li></ul></section>
      <section><h2>Ce que nous ferions ensuite</h2><ul><li><b>Des étiquettes relues</b>Par des spécialistes des maladies des plantes.</li><li><b>Reconnaître l’inconnu</b>Apprendre au système à dire « cette image ne ressemble à rien de connu ».</li><li><b>Des photos au champ, au Maroc</b>Quelques centaines, prises avec le téléphone visé.</li><li><b>Des fonds variés</b>Pour que le modèle regarde la tache, et non le décor.</li></ul></section></div>`,
    notes: ['Notre travail a des limites, et nous préférons les dire. Aucun spécialiste n’a relu les étiquettes. Le modèle ne connaît que cinq états. Et nous n’avons pas encore de photos prises au champ, au Maroc.', 'Pour la suite, nous voulons prendre quelques centaines de photos au champ, avec le bon téléphone, et entraîner avec des fonds variés.', 'Nous voulons aussi apprendre au système à dire « je ne connais pas cette image ».'] },
  { id: 'conclusion', partie: 7, genre: 'conclusion', heure: 'aube', court: 'Conclusion',
    texte: html`<div class="texte"><h1>Ce que nous retenons</h1>
      ${liste(html`Un projet de vision <b>complet</b> : des photos jusqu’à l’application.`, html`Le transfert et le réglage fin donnent un modèle léger, rapide, presque parfait <b>en laboratoire : 0,992</b>.`, html`Le même modèle tombe à <b>0,314 sur le web</b>.`)}
      <p class="sens grand">Un modèle de vision doit être testé sur des images <b>d’une autre origine</b> que celles de son apprentissage.</p></div>`,
    notes: ['Pour conclure. Nous avons mené un projet complet : des photos, des filtres, des réseaux, des mesures, et une application.', 'En laboratoire, notre modèle est presque parfait : 0,992. Sur le web, il tombe à 0,314.', 'Notre leçon tient en une phrase : un modèle de vision doit être testé sur des images d’une autre origine. Comme cette tomate, notre projet a mûri. La prochaine étape se passera au champ.'] },
  { id: 'merci', partie: 7, genre: 'rosee', mot: 'merci', heure: 'aube', court: 'Merci, questions et sources',
    texte: html`<div class="rosee-page"><h1>Merci de votre attention</h1><p class="noms">Nous répondons à vos questions.</p><button type="button" class="bouton" data-va="sources">Sources et crédits</button></div>`,
    notes: ['Merci de votre attention. Nous sommes prêts à répondre à vos questions.'],
    si: [['Pour revenir à une diapositive ?', 'Touche S : le sommaire s’ouvre. Choisissez la diapositive.']] },
];

export const SOURCES = [
  ['Les photos', ['PlantVillage Dataset, dépôt public : photos de laboratoire.', 'D. Singh et al., PlantDoc, CoDS-COMAD, 2020 : photos du web.']],
  ['Les réseaux', ['A. Howard et al., Searching for MobileNetV3, ICCV, 2019.', 'M. Sandler et al., MobileNetV2, CVPR, 2018.', 'M. Tan, Q. V. Le, EfficientNet, ICML, 2019.']],
  ['Les méthodes et les études', ['S. P. Mohanty et al., Using Deep Learning for Image-Based Plant Disease Detection, Frontiers in Plant Science, 2016.', 'C. Guo et al., On Calibration of Modern Neural Networks, ICML, 2017.', 'R. R. Selvaraju et al., Grad-CAM, ICCV, 2017.', 'M. A. Noyan, Uncovering Bias in the PlantVillage Dataset, arXiv:2206.04374, 2022.']],
  ['Cette présentation', ['Tous les chiffres viennent de notre rapport et des mesures du projet.', 'Les photos des animations sont des photos de validation de PlantVillage. Les nombres des grilles sont leurs vrais pixels.', 'Le décor, la feuille et la tomate en 3D sont des images d’exemple, fabriquées avec Higgsfield. Elles n’ont servi à aucune mesure.', 'Police : Instrument Sans, licence OFL.']],
];
