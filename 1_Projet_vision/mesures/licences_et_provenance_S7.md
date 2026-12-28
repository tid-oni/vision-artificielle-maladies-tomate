# PFA 07 — Provenance et licences des composants tiers

| Composant | Version exacte | Licence constatée, et où | Ce que le projet en fait |
| --- | --- | --- | --- |
| PlantVillage (images) | dépôt spMohanty/PlantVillage-Dataset, commit `7f7ecc7e1eaca78107e3affe7cb5abd9427e139a` | `cc-by-sa-3.0`, en-tête de `README_HF.md` du dépôt ; au jalon S1, aucune licence n'avait été relevée sur la page du dépôt | entraînement et tests internes ; corpus non joint ; 60 images de validation restent dans les pièces de mesure du téléphone ; une soixantaine de vignettes dans les annexes et quelques-unes dans le rapport, avec la source |
| PlantDoc (images) | dépôt pratikkayal/PlantDoc-Dataset, commit `5467f6012d78d1c446145d5f582da6096f852ae8` | CC BY 4.0 déclarée par les auteurs du dépôt ; les images viennent du web, leurs droits d'origine ne sont pas documentés | évaluation seule ; images et planches Grad-CAM absentes du dépôt et des archives ; 207 images (162 de PlantDoc et 45 de PlantVillage) préparées pour deux lecteurs spécialistes, pour la lecture à l'aveugle seulement, avec la source et la licence |
| PlantDoc, boîtes englobantes | commit `4730a233a555b30ee98e0879c63ad25d82407455` | CC BY 4.0 déclarée | recadrages TE-crop ; coordonnées jointes |
| Poids ImageNet (E1 à E4) | keras.applications 3.15.1, empreintes dans `resultats/environnement_S5/poids_imagenet_sha256.txt` | code Keras : Apache 2.0 (métadonnées du paquet) ; licence propre aux poids : à confirmer | point de départ des réseaux |
| TensorFlow 2.21.0 (paquet `tensorflow-cpu`), Keras 3.15.1 | image Docker `pfa07:s5` | Apache 2.0 (métadonnées des paquets) | entraînement, export |
| LiteRT 1.4.2 | Google Maven, empreintes dans `S7/annexes/inventaire_litert_S7.txt` | Apache 2.0 (fichier `LICENSE` contenu dans l'AAR) | exécution sur le téléphone ; bibliothèque contenue dans les APK |
| Pillow 12.2.0 | image Docker | MIT-CMU (métadonnées du paquet) | prétraitement ; l'algorithme de redimensionnement est réécrit en Java |
| Fiches de l'application | Penn State Extension, UMass Extension, INRAE Ephytia | textes protégés | informations résumées avec nos mots, sources affichées |

À confirmer avant toute diffusion publique : la licence `cc-by-sa-3.0` de PlantVillage impose l'attribution et un
partage dans les mêmes conditions pour une œuvre dérivée. La question de savoir si des poids entraînés
sont une œuvre dérivée n'est pas tranchée ; les modèles restent donc réservés à l'évaluation du projet.
