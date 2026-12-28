// Version de 10 minutes : l'essentiel. La présentation suit les cinq étapes de notre démarche, et les résultats arrivent à la fin.
// duree : le temps prévu pour la diapositive, en secondes, changement compris. notes : ce que l'on dit, à environ 130 mots par minute.
import { html } from '../dom.js';
export { ETATS, SOURCES } from '../diapos.js';

export const PARTIES = ['Titre', 'Idée et démarche', 'Étape 1 : données', 'Étape 2 : entraînement', 'Étape 3 : choix', 'Étape 4 : réglages', 'Étape 5 : test final', 'Conclusion'];

const QUESTIONS = ['C’est quoi ?', 'À quoi ça sert ?', 'Comment ça marche ?', 'Pourquoi l’avons-nous utilisé ?'];
const questions = (...r) => html`<dl class="questions">${QUESTIONS.map((q, i) => html`<div><dt>${(i === 3 && r[4]) || q}</dt><dd>${r[i]}</dd></div>`)}</dl>`;
const liste = (...l) => html`<ul class="gouttes">${l.map((x) => html`<li>${x}</li>`)}</ul>`;
const sens = (mot, texte) => html`<p class="sens"><b>${mot}</b> : ${texte}</p>`;
/** Où nous en sommes : les cinq fruits de la démarche, et le nom de l'étape. */
const fil = (n) => html`<p class="fil" style="--n:${n}" aria-label="${PARTIES[n + 1]}">${[1, 2, 3, 4, 5].map((i) => html`<i class="${i < n ? 'fait' : i === n ? 'ici' : ''}"></i>`)}<b>${PARTIES[n + 1]}</b></p>`;

export const DIAPOS = [
  { id: 'titre', partie: 0, genre: 'rosee', mot: 'vision', heure: 'aube', court: 'Titre et membres', duree: 12,
    texte: html`<div class="rosee-page"><h1>Reconnaissance des maladies de la feuille de tomate par vision artificielle</h1><p class="noms">Abdelali SAHIA et Hibatallah BAETOUTY</p><p class="module">Module Vision artificielle, 5IAD. Encadré par Pr. Houda ORCHI. Année 2026-2027.</p></div>`,
    notes: ['Bonjour. Nous sommes Abdelali Sahia et Hibatallah Baetouty.', 'Notre projet : reconnaître les maladies de la feuille de tomate avec la vision artificielle.'] },

  { id: 'idee', partie: 1, genre: 'idee', heure: 'aube', court: 'Idée, problème et objectifs', duree: 38,
    texte: html`<div class="texte"><h1>Une photo, une réponse</h1><p class="chapeau">Une tomate malade le montre sur ses feuilles. Notre programme regarde la photo et propose un état parmi cinq.</p>
      ${sens('Le problème', 'dans l’étude de Mohanty (2016), un modèle réussit 99 % des photos de laboratoire. Sur des photos d’une autre origine, il tombe à environ 31 %.')}<h2>Nos trois objectifs</h2>
      ${liste(html`<b>Reconnaître</b> les cinq états.`, html`<b>Mesurer</b> ce que vaut le modèle ailleurs.`, html`<b>Comprendre</b> ses erreurs.`)}</div>`,
    notes: ['Une tomate malade le montre sur ses feuilles : des taches, des anneaux, du jaune. Notre idée : on prend une photo, et le programme propose un état parmi cinq.', 'Le problème : beaucoup de modèles sont presque parfaits en laboratoire, mais ils se perdent ailleurs. Dans une étude connue, celle de Mohanty, le même modèle passe de 99 % à environ 31 %.', 'Nous avons donc trois objectifs : reconnaître, mesurer honnêtement, et comprendre les erreurs.'],
    si: [['La feuille en 3D est-elle une vraie photo ?', 'Non. C’est une image d’exemple. Elle n’a servi à aucune mesure.']] },

  { id: 'demarche', partie: 1, atelier: 'demarche', heure: 'jour', court: 'Notre démarche et nos outils', duree: 50,
    texte: html`<div class="texte"><h1>Notre démarche</h1><p class="chapeau">Comme une tomate qui mûrit : chaque étape prépare la suivante.</p>
      ${sens('Notre règle', 'le test final ne sert jamais à choisir. Nous l’avons fait une seule fois.')}<h2>Nos outils</h2>
      ${liste(html`<b>Pillow et NumPy</b> : préparer les photos.`, html`<b>TensorFlow et Keras</b> : entraîner les réseaux.`, html`<b>LiteRT et Android</b> : utiliser le modèle dans le téléphone.`, html`<b>Python</b> : relier tous ces outils.`)}</div>`,
    notes: ['Voici notre démarche, en cinq étapes. Un : les données. Toutes les photos d’une même feuille restent ensemble. Deux : l’entraînement. Un réseau de neurones est un programme qui apprend avec des exemples. Nous en entraînons cinq, cinq fois chacun.', 'Trois : le choix. Nous comparons les réseaux sur des photos mises de côté, la validation, jamais sur le test. Quatre : les réglages. Savoir douter, et alléger le fichier. Cinq : le test final, une seule fois.', 'À la fin, le modèle entre dans le téléphone. Une photo entre, une réponse sort. Nos outils principaux sont Python, Pillow, NumPy et TensorFlow. Suivons maintenant ces cinq étapes.'],
    si: [['Pourquoi garder ensemble les photos d’une même feuille ?', 'Sinon, le modèle retrouve au test une feuille déjà vue. L’examen devient trop facile : c’est une fuite de données. Nous avions trouvé 144 feuilles dans ce cas.'], ['Pourquoi pas OpenCV ?', 'Nous n’en avons pas eu besoin. Pillow et NumPy font ici ce travail.']] },

  { id: 'preparer', partie: 2, atelier: 'preparer', heure: 'jour', court: 'Préparer la photo', duree: 50,
    texte: html`<div class="texte">${fil(1)}<h1>Préparer la photo</h1><p class="chapeau">Comme résumer une page : moins de place, mais l’essentiel reste.</p>
      ${questions(html`L’<b>interpolation bilinéaire</b> réduit la photo. La <b>normalisation</b> change l’échelle des nombres.`, 'À obtenir des photos de la même taille : 224 × 224 pixels.', 'Chaque nouveau pixel mélange ses voisins. Puis on divise par 127,5 et on enlève 1.', 'Le réseau a appris avec cette taille et cette échelle.', 'Pourquoi l’avons-nous fait ?')}</div>`,
    notes: ['Première étape : les données. Nous avons 7 209 photos de laboratoire, de la base PlantVillage. Et nous gardons à part 473 photos du web, de la base PlantDoc, seulement pour le test final.', 'Le réseau veut toujours des photos de 224 sur 224 pixels. Un pixel est un petit point, avec des nombres de 0 à 255. Pour réduire la photo, chaque nouveau pixel mélange ses anciens voisins : c’est l’interpolation bilinéaire. Ici, on obtient 114.', 'Ensuite, la normalisation : on divise par 127,5, et on enlève 1. Alors 114 devient moins 0,11. Le réseau travaille mieux avec ces petits nombres.'],
    si: [['D’où viennent les photos du web ?', 'De PlantDoc, une base d’images publiée en 2020. Nous avons relu ces 473 photos. Elles ne servent qu’au test final.'], ['Et les couleurs ?', 'Une photo a trois grilles : rouge, vert et bleu. On fait le même calcul dans chacune.'], ['Comment les photos sont-elles partagées ?', '5 043 pour l’entraînement, 1 083 pour la validation, 1 083 pour le test.']] },

  { id: 'convolution', partie: 3, atelier: 'convolue', heure: 'jour', court: 'La convolution', duree: 52,
    texte: html`<div class="texte">${fil(2)}<h1>La convolution</h1><p class="chapeau">Comme passer une petite loupe sur toute la photo, à la recherche d’un seul détail.</p>
      ${questions(html`Un <b>filtre</b> : une petite grille de nombres, qui glisse sur l’image.`, 'À faire ressortir un motif : un bord, une tache.', 'On multiplie, on additionne, puis on avance d’un pixel.', html`C’est la base d’un <b>CNN</b>, un réseau qui apprend seul ses filtres.`, 'Pourquoi l’avons-nous utilisée ?')}</div>`,
    notes: ['Deuxième étape : l’entraînement. Comment un réseau voit-il une image ? Avec la convolution. C’est comme passer une petite loupe sur toute la photo.', 'Le filtre est une petite grille de nombres. On la pose sur les pixels, on multiplie, on additionne. Ici, on trouve moins 9 : c’est presque zéro, donc pas de bord. Puis on avance d’un pixel, et on recommence. Loin de zéro, il y a un bord.', 'Sur toute la photo, les bords et les nervures apparaissent. Ce filtre est un exemple. Dans un vrai réseau, personne ne choisit ces nombres : il les apprend seul.'],
    si: [['Ce filtre voit-il tous les bords ?', 'Non. Il compare la gauche et la droite : il voit surtout les bords verticaux. Un réseau apprend beaucoup de filtres différents.']] },

  { id: 'transfert', partie: 3, atelier: 'transfere', heure: 'jour', court: 'Le transfert d’apprentissage', duree: 43,
    texte: html`<div class="texte">${fil(2)}<h1>Le transfert d’apprentissage</h1><p class="chapeau">Comme un pianiste qui apprend la guitare : il ne repart pas de zéro.</p>
      ${questions(html`Partir d’un réseau qui sait déjà voir. Il a appris sur <b>ImageNet</b>, une grande base d’images.`, 'À apprendre mieux, même avec peu de photos.', html`La dernière couche apprend d’abord. Puis tout s’ajuste, doucement : c’est le <b>réglage fin</b>.`, html`En validation : <b>0,803</b> pour notre petit CNN parti de zéro, <b>0,993</b> pour MobileNetV3-Large avec transfert.`)}</div>`,
    notes: ['Un pianiste apprend la guitare plus vite, car il connaît déjà la musique. Notre réseau fait pareil : il a déjà appris à voir sur ImageNet, une grande base d’images.', 'D’abord, seule la dernière couche, l’étage qui donne la réponse, apprend nos cinq états. Ensuite, tout le réseau s’ajuste, très doucement. C’est le réglage fin.', 'La note va de 0 à 1. En validation, MobileNetV3-Large, avec le transfert, monte à 0,993. Notre petit réseau, parti de zéro, reste à 0,803 en moyenne.'],
    si: [['Le transfert explique-t-il tout l’écart ?', 'Pas tout. Ce sont deux réseaux différents, et le nôtre est beaucoup plus petit.'], ['0,783 ou 0,803 ?', 'La courbe montre un seul entraînement : au mieux 0,783. Le nombre 0,803 est la moyenne de cinq entraînements.']] },

  { id: 'reseaux', partie: 4, atelier: 'compare', heure: 'dore', court: 'Comparer, puis choisir', duree: 42,
    texte: html`<div class="texte">${fil(3)}<h1>Comparer, puis choisir</h1><p class="chapeau">Comme une course : les mêmes photos et le même téléphone pour tous.</p>
      ${sens('Macro-F1', 'une note de 0 à 1. Chaque état compte autant que les autres.')}
      ${liste(html`<b>Cinq réseaux</b> : notre petit CNN, et quatre réseaux déjà entraînés.`, html`<b>Le retenu</b> : MobileNetV3-Large, avec réglage fin.`, html`<b>Pourquoi lui ?</b> Il est juste, rapide, et résiste mieux que la version Small aux photos abîmées.`)}</div>`,
    notes: ['Troisième étape : le choix. Nous avons comparé cinq réseaux, sur les mêmes photos et le même téléphone. En haut, le réseau est plus juste. À gauche, il est plus rapide.', 'Notre petit réseau est en bas. Les quatre réseaux déjà entraînés sont au-dessus. Et avec le réglage fin, les perles montent encore.', 'Nous gardons MobileNetV3-Large : 0,993 en validation, environ 21 millisecondes, et un fichier assez petit pour un téléphone. Il résiste aussi mieux que la version Small aux photos abîmées.'],
    si: [['Pourquoi pas le Small, plus rapide ?', 'Sa note est un peu plus basse : 0,982. Et sur les photos abîmées, il obtient 0,888 en moyenne, contre 0,934 pour le Large.'], ['0,993 ou 0,992 ?', '0,993 est la moyenne de cinq entraînements, en validation. 0,992 est la note du modèle du téléphone, au test final.'], ['Et EfficientNet-B0 avec réglage fin ?', 'Il arrive aussi à 0,993. Mais il est presque trois fois plus lent.'], ['Les conditions sont-elles toutes les mêmes ?', 'Une différence : dans ce graphique, les quatre réseaux gelés ont appris avec des photos un peu modifiées. C’est l’augmentation. Le réglage fin est sans augmentation. À conditions égales, MobileNetV3-Small passe de 0,944 à 0,982 grâce au réglage fin.']] },

  { id: 'gradcam', partie: 4, atelier: 'regarde', heure: 'dore', court: 'Grad-CAM : où regarde-t-il ?', duree: 46,
    texte: html`<div class="texte">${fil(3)}<h1>Grad-CAM :<br>où regarde-t-il ?</h1><p class="chapeau">Comme demander à un élève de surligner les mots qui l’ont aidé.</p>
      ${questions(html`Une <b>carte de chaleur</b> : plus c’est clair, plus la zone a compté.`, 'À voir ce qui a compté dans la réponse.', 'On donne un poids à 960 petites cartes, on additionne, on garde le positif.', html`Pour vérifier qu’il regarde la feuille : <b>92 %</b> des images en laboratoire. Sur le web, mesuré à part : <b>72 %</b>.`)}</div>`,
    notes: ['Avant de lui faire confiance, une question : où regarde-t-il ? Grad-CAM répond. C’est comme demander à un élève de surligner les mots qui l’ont aidé.', 'À la fin, le réseau a 960 petites cartes. On donne un poids à chacune, on multiplie, on additionne, et on garde le positif. La lumière montre alors les zones qui ont compté.', 'En laboratoire, le point le plus fort est sur la feuille dans 92 % des images. Sur le web, seulement 72 %. Le modèle semble donc regarder plus souvent le décor. Ces photos du web n’ont servi à aucun choix.'],
    si: [['Est-ce une preuve ?', 'Non, c’est un indice. La carte montre ce qui a compté, pas pourquoi.']] },

  { id: 'flou', partie: 4, atelier: 'floute', heure: 'nuit', court: 'Le flou gaussien', duree: 46,
    texte: html`<div class="texte">${fil(3)}<h1>Le flou gaussien</h1><p class="chapeau">Comme regarder à travers une vitre embuée : les détails fondent.</p>
      ${questions('Un filtre qui mélange chaque pixel avec ses voisins.', html`À imiter une photo <b>mal mise au point</b>.`, 'Le centre compte plus que les coins. On multiplie, on additionne, on divise.', 'Pour savoir si le modèle tient quand la photo est floue.')}</div>`,
    notes: ['Dehors, une photo est rarement parfaite. Nous abîmons donc des photos exprès. Première épreuve : le flou gaussien.', 'Chaque pixel devient une moyenne de ses voisins. Le centre compte 4, les côtés comptent 2, les coins comptent 1. On multiplie, on additionne, et on divise par 16. Ici, on trouve 113. Puis on avance d’un pixel.', 'À la fin, les petits détails disparaissent. Pour cette feuille, un petit flou ne gêne pas le modèle. Avec un flou fort, sa confiance tombe à 53 %, mais sa réponse reste juste.'],
    si: [['Pourquoi « gaussien » ?', 'Beaucoup de poids au centre, de moins en moins vers les bords : c’est la courbe en cloche de Gauss. Notre grille de 3 sur 3 est un exemple.']] },

  { id: 'avantapres', partie: 4, genre: 'compare', heure: 'nuit', court: 'Six épreuves, avant et après', duree: 46,
    tour: [['flou', 3], ['luminosite', 0], ['contraste', 0], ['jpeg', 4], ['recadrage', 3], ['bruit', 4]],
    texte: html`<div class="texte">${fil(3)}<h1>Six épreuves, avant et après</h1><p class="chapeau">À gauche, la photo d’origine. À droite, la photo abîmée.</p><div class="effets" role="group" aria-label="Choisir l’épreuve"></div>
      <div class="niveaux" role="group" aria-label="Choisir la force"></div>${sens('Confiance', 'la part que le modèle donne à sa réponse. Elle peut être haute, même si la réponse est fausse.')}</div>`,
    notes: ['Voici nos six épreuves, sur une vraie photo : le flou, la lumière, le contraste, le JPEG, le recadrage et le bruit. Le JPEG allège le fichier. Le bruit, ce sont des grains sur l’image.', 'Ici, le modèle garde la bonne réponse dans quatre épreuves sur six. Avec un JPEG très compressé, ou un bruit très fort, il se trompe. Et avec le JPEG, il est sûr à plus de 96 % : la confiance n’est donc pas une preuve.', 'En moyenne, sur les photos de validation abîmées, notre modèle obtient 0,934, et la version Small 0,888. C’est une raison de notre choix.'] },

  { id: 'application', partie: 5, genre: 'application', heure: 'aube', court: 'Dans le téléphone', duree: 36,
    texte: html`<div class="texte">${fil(4)}<h1>Savoir dire<br>« je ne sais pas »</h1><p class="chapeau">Comme un bon élève : quand il doute trop, il le dit.</p>
      ${sens('Softmax', 'un calcul qui change les cinq scores du réseau en cinq parts. Le total fait 100 %. La plus grande part est la confiance.')}
      <div class="chiffres"><div><strong>32,4 %</strong><span>le seuil. En dessous : « résultat incertain »</span></div><div><strong>6,1 Mo</strong><span>le modèle allégé, au lieu de 11,9 Mo</span></div></div>
      <p class="chapeau">Tout marche sans Internet. C’est une <b>aide à l’observation</b>, jamais un diagnostic.</p></div>`,
    notes: ['Quatrième étape : les réglages. Un réseau donne toujours une réponse, même quand il doute. Nous calculons donc sa confiance.', 'Au-dessus de 32,4 %, l’application répond. En dessous, elle affiche « résultat incertain ». Ce seuil a une limite : nous la verrons avec les résultats.', 'Nous avons aussi allégé le fichier : 6,1 mégaoctets, au lieu de 11,9. Aucune réponse n’a changé au test de laboratoire. Le modèle marche dans le téléphone, sans Internet. C’est une aide pour observer, jamais un diagnostic.'],
    si: [['Pourquoi l’écran affiche-t-il un seuil de 33 % ?', 'Le seuil exact est 32,4 %. L’écran l’arrondit au-dessus.'], ['Est-ce rapide ?', 'Oui. Environ 0,4 seconde entre le choix de la photo et la réponse, pour une photo de 12 millions de pixels.']] },

  { id: 'mesures', partie: 6, atelier: 'mesure', heure: 'aube', court: 'Les résultats', duree: 54,
    texte: html`<div class="texte">${fil(5)}<h1>Un résultat à deux faces</h1><p class="chapeau">Comme une voiture parfaite sur circuit, et perdue sur une piste de montagne.</p>
      ${liste(html`<b>En laboratoire : 0,992.</b> 7 erreurs sur 1 083 photos.`, html`<b>Sur le web : 0,314.</b> 288 erreurs sur 473 photos.`, html`<b>Mieux que le hasard</b>, environ 0,20, mais pas prêt pour le terrain.`)}
      ${sens('Changement de domaine', 'les photos ne ressemblent plus à celles de l’apprentissage. Les fonds sont chargés, les lumières varient.')}</div>`,
    notes: ['Dernière étape : le test final. En laboratoire, sur des photos jamais vues, le modèle obtient 0,992. Sur des photos du web, d’une autre origine, il tombe à 0,314. C’est mieux que le hasard, mais ce n’est pas prêt pour le terrain.', 'Comptons les erreurs : 7 sur 1 083 en laboratoire, 288 sur 473 sur le web. Là, 86 fois sur 100, il répond « mildiou » ou « alternariose ».', 'Une cause possible : en laboratoire, le fond donnait un indice, qui ne sert plus sur le web. Ce n’est sans doute pas la seule. Et notre seuil n’a refusé aucune de ces photos : il ne suffit pas. Montrer ces deux nombres, c’est être honnête.'],
    si: [['Que veut dire 0,314 ?', 'C’est la moyenne des notes des cinq états. Chaque état compte autant. Le hasard donnerait environ 0,20.'], ['Le seuil protège-t-il sur le web ?', 'Non. Il a été réglé en laboratoire, et il n’a refusé aucune des 473 photos.'], ['Comment savez-vous que le fond donnait un indice ?', 'Nous avons effacé la feuille sur les photos de validation. Avec le fond seul, le modèle obtient encore 0,348. Le hasard donnerait 0,196. Mais ce n’est pas la seule cause : sur le web, recadrer la photo sur la feuille ne fait monter la note que de 0,315 à 0,342.'], ['Pourquoi 185 deux fois ?', 'C’est un hasard. 185 réponses sont justes. Et 185 photos montrent vraiment une alternariose ou un mildiou.']] },

  { id: 'conclusion', partie: 7, genre: 'conclusion', heure: 'aube', court: 'Limites et conclusion', duree: 48,
    texte: html`<div class="texte"><h1>Ce que nous retenons</h1>
      ${liste(html`<b>Réussi</b> : un projet complet, des pixels jusqu’au téléphone.`, html`<b>Limite</b> : bon en laboratoire, encore perdu ailleurs.`, html`<b>Limite</b> : aucun spécialiste n’a relu les étiquettes des photos.`, html`<b>La suite</b> : des photos prises au champ, au Maroc, avec des fonds variés.`)}
      <p class="sens grand">Un modèle de vision doit être testé sur des images <b>d’une autre origine</b> que celles de son apprentissage.</p></div>`,
    notes: ['Pour conclure. Nous avons mené un projet de vision complet, des pixels jusqu’au téléphone. En laboratoire, le modèle est presque parfait. Ailleurs, il se perd encore.', 'Il a aussi d’autres limites. Aucun spécialiste n’a relu les étiquettes, c’est-à-dire le nom de la maladie écrit avec chaque photo. La suite : prendre des photos au champ, au Maroc, avec des fonds variés.', 'Notre leçon tient en une phrase : un modèle de vision doit être testé sur des images d’une autre origine. Comme cette tomate, notre projet a mûri. La prochaine étape se passera au champ.'] },

  { id: 'merci', partie: 7, genre: 'rosee', mot: 'merci', heure: 'aube', court: 'Merci, questions et sources', duree: 5,
    texte: html`<div class="rosee-page"><h1>Merci de votre attention</h1><p class="noms">Nous répondons à vos questions.</p><button type="button" class="bouton" data-va="sources">Sources et crédits</button></div>`,
    notes: ['Merci de votre attention. Nous sommes prêts à répondre à vos questions.'],
    si: [['Pour revenir à une diapositive ?', 'Touche S : le sommaire s’ouvre. Choisissez la diapositive.']] },
];
