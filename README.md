# Reconnaissance des maladies de la feuille de tomate par vision artificielle

Projet du module Vision artificielle, 5IAD, EMSI, année 2026-2027.
Réalisé par **Abdelali SAHIA** et **Hibatallah BAETOUTY**. Encadré par Pr. Houda ORCHI.

On prend une photo d'une feuille de tomate. Le programme propose un état parmi cinq : alternariose, cladosporiose, mildiou, septoriose ou feuille saine. C'est une aide à l'observation, jamais un diagnostic.

| | À ouvrir |
| --- | --- |
| **1. Le projet de vision** | [`1_Projet_vision`](1_Projet_vision) : le code source et les mesures |
| **2. Le rapport** | [`Rapport_Vision_artificielle.pdf`](2_Rapport/Rapport_Vision_artificielle.pdf) |
| **3. La présentation** | [Version de 10 minutes](https://tid-oni.github.io/vision-artificielle-maladies-tomate/3_Presentation/Presentation_Vision_artificielle_10min.html), ou [version complète](https://tid-oni.github.io/vision-artificielle-maladies-tomate/3_Presentation/Presentation_Vision_artificielle.html) |

---

## 1. Le projet de vision

| Dossier | Contenu |
| --- | --- |
| [`code`](1_Projet_vision/code) | Le code Python : données, entraînement, épreuves, réglages et évaluation |
| [`application_android`](1_Projet_vision/application_android) | Le code Java de l'application du téléphone |
| [`mesures`](1_Projet_vision/mesures) | Les tableaux de mesures du projet |

### Notre démarche

| Étape | Ce que nous faisons | Fichiers principaux |
| --- | --- | --- |
| 1. Données | Retirer les doublons, garder les photos d'une même feuille dans la même part, réduire à 224 × 224 | `dedup.py`, `groupes_identite.py`, `check_leakage_S3.py`, `donnees.py` |
| 2. Entraînement | Un petit CNN écrit par nous, puis quatre réseaux déjà entraînés (transfert et réglage fin), cinq essais chacun | `train_e0.py`, `train_e1e4_S5.py`, `train_reglage_fin_S7.py` |
| 3. Choix | Comparer sur la validation, puis abîmer les photos : flou, bruit, lumière, contraste, JPEG, recadrage | `analyse_S7.py`, `perturbations_S7.py`, `gradcam_S7.py` |
| 4. Réglages | Corriger la confiance, fixer le seuil, alléger le fichier pour le téléphone | `calibration_S7.py`, `seuil_controle_S7.py`, `exporter_litert_S7.py` |
| 5. Test final | Une seule évaluation, quand plus rien ne change | `evaluation_finale_S7.py`, `analyse_finale_S7.py` |

Outils : Python, Pillow, NumPy, TensorFlow et Keras, LiteRT, Android (Java), Matplotlib et Docker.

### Résultats

Réseau retenu : MobileNetV3-Large avec réglage fin. Le macro-F1 est une note de 0 à 1 ; chaque état compte autant que les autres.

| Test final | Photos de laboratoire (PlantVillage) | Photos du web (PlantDoc) |
| --- | --- | --- |
| Macro-F1, avec son intervalle à 95 % | **0,992** [0,985 ; 0,998] | **0,314** [0,272 ; 0,355] |
| Erreurs | 7 sur 1 083 | 288 sur 473 |

| Réseau (validation, moyenne de cinq essais) | Macro-F1 |
| --- | --- |
| CNN écrit par nous, parti de zéro | 0,803 |
| MobileNetV2 | 0,910 |
| MobileNetV3-Small, puis avec réglage fin | 0,908, puis 0,982 |
| EfficientNet-B0 | 0,937 |
| MobileNetV3-Large, puis avec réglage fin | 0,950, puis **0,993** |

Le modèle est presque parfait en laboratoire, mais il se trompe souvent sur des photos d'une autre origine. C'est notre principale conclusion : un modèle de vision doit être testé sur des images différentes de celles de son apprentissage.

### Refaire les calculs

- L'environnement est décrit dans [`Dockerfile`](1_Projet_vision/code/Dockerfile) et [`versions_installees.txt`](1_Projet_vision/code/versions_installees.txt).
- Les photos ne sont pas dans ce dépôt. Elles viennent de [PlantVillage](https://github.com/spMohanty/PlantVillage-Dataset) et de [PlantDoc](https://github.com/pratikkayal/PlantDoc-Dataset).
- Les scripts gardent les chemins de notre dossier de travail (`data/`, `cache/`, `resultats/`). Il faut recréer ces dossiers à côté de `code/`.
- Le modèle entraîné n'est pas publié, car la licence des photos ne dit pas clairement si nous en avons le droit.

---

## 2. Le rapport

Le rapport complet : [`Rapport_Vision_artificielle.pdf`](2_Rapport/Rapport_Vision_artificielle.pdf). Sa source LaTeX et ses figures sont dans le même dossier.

---

## 3. La présentation

| Version | Contenu | Ouvrir |
| --- | --- | --- |
| **10 minutes** | L'essentiel en 14 diapositives : la démarche, les approches, puis les résultats | **[Ouvrir](https://tid-oni.github.io/vision-artificielle-maladies-tomate/3_Presentation/Presentation_Vision_artificielle_10min.html)** |
| **Complète** | 34 diapositives : chaque outil et chaque méthode en détail | **[Ouvrir](https://tid-oni.github.io/vision-artificielle-maladies-tomate/3_Presentation/Presentation_Vision_artificielle.html)** |

À ouvrir avec Chrome ou Edge, sur un ordinateur. Les animations se lancent avec la touche `→`.

Touches : `→` suite, `←` retour, `F` plein écran, `N` notes orales, `S` sommaire.

Pour l'utiliser sans Internet, télécharger le fichier avec le bouton « Download raw file » : [version de 10 minutes](3_Presentation/Presentation_Vision_artificielle_10min.html) ou [version complète](3_Presentation/Presentation_Vision_artificielle.html). Tout tient dans un seul fichier.

---

## Sources et licences

- Photos montrées dans le rapport et la présentation : PlantVillage Dataset, licence CC BY-SA 3.0.
- Photos du web, utilisées seulement pour le test : PlantDoc, D. Singh et al., 2020, licence CC BY 4.0.
- Décor, feuille et tomate en 3D de la présentation : images d'exemple, fabriquées avec Higgsfield. Elles n'ont servi à aucune mesure.
- Police : Instrument Sans, licence OFL.
