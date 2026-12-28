# PFA 07 - Environnement fige d'execution (jalon S5, action 1 de l'expertise S4)
#
# Versions de reference, identiques a celles des jalons S3 et S4 :
#   Python 3.13.12, TensorFlow 2.21.0, Keras 3.15.1, numpy 2.4.4,
#   pillow 12.2.0, ImageHash 4.3.2
#
# Construction (depuis le dossier 'pfa 2026') :
#   docker build -t pfa07:s5 outils/docker
#
# Execution type (dossier du projet monte sur /projet) :
#   docker run --rm -v "%CD%:/projet" -w /projet pfa07:s5 python scripts/train_e1e4_S5.py
#
# Les poids ImageNet des quatre architectures E1-E4 sont telecharges A LA
# CONSTRUCTION et figes dans l'image : une execution ulterieure ne depend plus
# du reseau, et leurs empreintes SHA-256 sont consignees dans
# /opt/pfa07/poids_imagenet_sha256.txt.

FROM python:3.13.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    TF_CPP_MIN_LOG_LEVEL=2 \
    KERAS_HOME=/opt/keras

RUN pip install --no-cache-dir \
        tensorflow-cpu==2.21.0 \
        keras==3.15.1 \
        numpy==2.4.4 \
        pillow==12.2.0 \
        imagehash==4.3.2 \
        matplotlib==3.11.2 \
        python-docx==1.2.0 \
        pyyaml==6.0.4

RUN mkdir -p /opt/pfa07 /opt/keras && python - <<'EOF'
import hashlib, os, tensorflow as tf
for nom in ["MobileNetV3Small", "MobileNetV3Large", "EfficientNetB0", "MobileNetV2"]:
    getattr(tf.keras.applications, nom)(include_top=False, weights="imagenet",
                                        input_shape=(224, 224, 3))
lignes = []
for racine, _, fichiers in os.walk("/opt/keras/models"):
    for f in sorted(fichiers):
        p = os.path.join(racine, f)
        h = hashlib.sha256(open(p, "rb").read()).hexdigest()
        lignes.append("%s  %s  %d octets" % (h, f, os.path.getsize(p)))
open("/opt/pfa07/poids_imagenet_sha256.txt", "w").write("\n".join(lignes) + "\n")
print("\n".join(lignes))
EOF

RUN pip freeze > /opt/pfa07/pip_freeze.txt

WORKDIR /projet
