# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Seuil de controle : la regle d'abstention de l'addendum 1.5
(section 8) appliquee aux images de validation DEGRADEES, au lieu des images
intactes. Analyse descriptive, declaree avant l'ouverture des tests (addendum 1.6) :
le seuil livre dans l'application ne change pas.

Pourquoi. Sur les images intactes, le modele retenu se trompe si rarement que la
regle n'a rien a refuser : le seuil livre accepte toute la validation. Il ne dit
donc rien d'une photographie plus difficile. Les 29 degradations de l'addendum 1.5
(section 5) sont les seules images plus difficiles que nous ayons sans toucher aux tests.

Regle : la meme (borne haute <= 2 %, risque par classe vraie <= 5 %, couverture
>= 70 %, memes replis), meme temperature que le modele livre, toutes les images
degradees a poids egal. Rien n'est choisi a la main. Les 29 copies d'une feuille ne
sont pas independantes : la borne de Clopper-Pearson n'a pas ici son sens habituel.

Etapes :
  --etape sorties   conteneur pfa07:s5 ; probabilites du fichier livre, 30 conditions
                    -> resultats/S7/exports/<modele>_<variante>_val_degradee.npz
  --etape regle     Python Windows ; seuil sur toute la validation degradee, et
                    estimation hors pli (cinq plis par groupes de feuilles)
                    -> S7/annexes/seuil_controle_S7.json, .csv, .txt
  --etape exemple   conteneur pfa07:s5 ; l'image degradee la moins sure, enregistree en JPEG pour montrer
                    l'ecran d'abstention du telephone (aucune image de validation intacte n'est refusee)
                    -> S7/annexes/exemple_incertain_S7.json, .jpg
"""
import argparse
import csv
import hashlib
import json
import os
import sys

import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
R = os.path.dirname(ICI)
A = os.path.join(R, "S7", "annexes")


def deploiement():
    d = json.load(open(os.path.join(A, "deploiement_S7.json"), encoding="utf-8"))
    if hashlib.sha256(open(os.path.join(R, d["fichier"]), "rb").read()).hexdigest() != d["sha256"]:
        raise SystemExit("REFUS : %s n'a pas l'empreinte de deploiement_S7.json" % d["fichier"])
    return d


def chemin(d, suffixe):
    return os.path.join(R, "resultats", "S7", "exports", "%s_%s_%s.npz" % (d["modele"], d["variante"], suffixe))


def sorties():
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
    import tensorflow as tf
    import donnees
    import perturbations_S7 as pert
    from cache_images import charger_index
    from exporter_litert_S7 import interprete
    d = deploiement()
    cle = {"e0": "cnn_maison", "brut": "mobilenet_v3_small", "v2": "mobilenet_v2"}[d["normalisation"]]
    it, noyaux = interprete(tf, model_path=os.path.join(R, d["fichier"]))
    e, s = it.get_input_details()[0]["index"], it.get_output_details()[0]["index"]
    val = donnees.lire_partition(R, "val_S3.csv")
    tab, index = charger_index(R)
    P = np.zeros((len(pert.CONDITIONS), len(val), 5), np.float32)
    for c, (f, niv) in enumerate(pert.CONDITIONS):
        for i in range(len(val)):
            x = pert.perturber(f, niv, tab[index[val[i][0]]].astype(np.float32), i)
            it.set_tensor(e, donnees.normaliser(x[None], cle).astype(np.float32))
            it.invoke()
            P[c, i] = it.get_tensor(s)[0]
        print("condition %2d/%d %s" % (c + 1, len(P), pert.nom_condition(f, niv)), flush=True)
    ref = np.load(chemin(d, "val"))["p"]
    ecart = float(np.abs(P[0] - ref).max())
    print("reference contre l'export : ecart maximal %.2e, noyaux %s" % (ecart, noyaux))
    if ecart > 1e-6:
        raise SystemExit("REFUS : la condition intacte ne redonne pas les sorties de l'export")
    np.savez_compressed(chemin(d, "val_degradee"), p=P, sha256=np.array(d["sha256"]),
                        conditions=np.array([pert.nom_condition(f, v) for f, v in pert.CONDITIONS]))
    return 0


def exemple():
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
    import tensorflow as tf
    from PIL import Image
    import donnees
    import perturbations_S7 as pert
    from cache_images import charger_index
    from comparer_android_S7 import calibrer
    from exporter_litert_S7 import interprete
    d = deploiement()
    cle = {"e0": "cnn_maison", "brut": "mobilenet_v3_small", "v2": "mobilenet_v2"}[d["normalisation"]]
    z = np.load(chemin(d, "val_degradee"))
    conf = np.stack([calibrer(p.astype(np.float64), float(d["temperature"])) for p in z["p"]]).max(2)
    it, _n = interprete(tf, model_path=os.path.join(R, d["fichier"]))
    val = donnees.lire_partition(R, "val_S3.csv")
    tab, index = charger_index(R)
    for c, i in zip(*np.unravel_index(np.argsort(conf, axis=None, kind="stable")[:20], conf.shape)):     # de la moins sure a la plus sure
        x = pert.perturber(*pert.CONDITIONS[c], tab[index[val[i][0]]].astype(np.float32), i)
        f = os.path.join(A, "exemple_incertain_S7.jpg")
        Image.fromarray(np.clip(np.rint(x), 0, 255).astype(np.uint8)).save(f, quality=100, subsampling=0)
        with Image.open(f) as im:                                                                        # relue comme le ferait l'application
            x = np.asarray(im.convert("RGB").resize((224, 224), Image.BILINEAR), np.float32)
        it.set_tensor(it.get_input_details()[0]["index"], donnees.normaliser(x[None], cle).astype(np.float32))
        it.invoke()
        q = calibrer(it.get_tensor(it.get_output_details()[0]["index"]).astype(np.float64), float(d["temperature"]))[0]
        if q.max() < float(d["seuil"]):
            break
    else:
        raise SystemExit("aucune image degradee sous le seuil livre")
    r = {"fichier": "S7/annexes/exemple_incertain_S7.jpg", "sha256": hashlib.sha256(open(f, "rb").read()).hexdigest(), "id_image": val[i][0], "classe_vraie": val[i][1],
         "degradation": pert.nom_condition(*pert.CONDITIONS[c]), "classe": donnees.CLASSES[int(q.argmax())], "confiance": round(float(q.max()), 6), "seuil": d["seuil"], "modele_sha256": d["sha256"],
         "images_sous_le_seuil": int((conf < float(d["seuil"])).sum()), "images": int(conf.size)}
    json.dump(r, open(os.path.join(A, "exemple_incertain_S7.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps(r, ensure_ascii=False, indent=1))
    return 0


def regle():
    import calibration_S7 as cal
    import analyse_S7 as an
    d = deploiement()
    z = np.load(chemin(d, "val_degradee"))
    if str(z["sha256"]) != d["sha256"]:
        raise SystemExit("REFUS : ces sorties ne viennent pas du fichier livre")
    T, livre, noms, Y = float(d["temperature"]), float(d["seuil"]), [str(x) for x in z["conditions"]], cal.Y
    C = np.stack([cal.calibrer(p.astype(np.float64), T) for p in z["p"]])               # conditions x images x classes
    deg = np.arange(1, len(noms))
    tous = lambda sel: (C[deg][:, sel].reshape(-1, 5), np.tile(Y[sel], len(deg)))
    tau, nom = cal.regle_tau(*tous(np.ones(len(Y), bool)))

    # hors pli : le seuil applique a une feuille est appris sur les copies degradees des autres feuilles
    pli, seuils = cal.plis(), np.zeros(len(Y))
    par_pli = []
    for f in range(pli.max() + 1):
        t, n = cal.regle_tau(*tous(pli != f))
        seuils[pli == f] = t
        par_pli.append((t, n))

    conf, ok = C.max(2), C.argmax(2) == Y[None]
    groupes = [("images intactes", [0])] + [(f, [noms.index("%s_%g" % (f, v)) for v in ns]) for f, ns in an.FAMILLES.items()] + [("toutes les degradations", list(deg))]
    lignes = []
    for g, idx in groupes:
        for quel, s in (("livre", np.full(len(Y), livre)), ("controle", np.full(len(Y), tau)), ("controle hors pli", seuils)):
            a = conf[idx] >= s[None]
            n, na, ka = a.size, int(a.sum()), int((a & ~ok[idx]).sum())
            lignes.append([g, quel, n, na, ka, "%.6f" % (na / n), "%.6f" % (ka / na) if na else "", "%.6f" % (1 - ok[idx].mean())])
    with open(os.path.join(A, "seuil_controle_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["images", "seuil", "n", "acceptees", "erreurs_acceptees", "couverture", "risque", "erreur_sans_abstention"])
        w.writerows(lignes)
    json.dump({"modele": d["modele"], "variante": d["variante"], "sha256": d["sha256"], "temperature": T, "seuil_livre": livre, "seuil_controle": round(tau, 6),
               "regle": nom, "seuils_par_pli": [round(t, 6) for t, _n in par_pli], "regles_par_pli": sorted({n for _t, n in par_pli}), "images_degradees": len(deg) * len(Y)},
              open(os.path.join(A, "seuil_controle_S7.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    L = ["PFA 07 - Jalon S7 - Seuil de controle, appris sur la validation degradee", "=" * 78,
         "Modele livre : %s, %s ; T = %.6f (inchangee)." % (d["modele"], d["variante"], T),
         "Seuil livre (regle sur les images intactes)      : %.6f" % livre,
         "Seuil de controle (meme regle, images degradees) : %.6f   (%s)" % (tau, nom),
         "Seuils de controle par pli : %s" % " ".join("%.4f" % t for t, _n in par_pli), "",
         "Analyse descriptive : l'application garde le seuil livre. Les 29 copies d'une feuille ne sont pas independantes.", "",
         "   %-26s %-18s %9s %10s %18s %22s" % ("images", "seuil", "reponses", "couverture", "erreurs / reponses", "erreur sans abstention")]
    for g, quel, n, na, ka, c, r, e in lignes:
        L.append("   %-26s %-18s %9d %9.1f %% %10d = %5.2f %% %18.2f %%" % (g, quel, na, 100 * float(c), ka, 100 * float(r or 0), 100 * float(e)))
    open(os.path.join(A, "seuil_controle_S7.txt"), "w", encoding="utf-8", newline="\n").write("\n".join(L) + "\n")
    print("\n".join(L))
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--etape", choices=("sorties", "regle", "exemple"), required=True)
    sys.exit({"sorties": sorties, "regle": regle, "exemple": exemple}[ap.parse_args().etape]())
