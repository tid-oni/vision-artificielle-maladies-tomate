# -*- coding: utf-8 -*-
"""
Presentation Vision artificielle : bouche les petits trous (3 ou 4 cotes) du modele 3D de la tomate, copie de l'application.
Usage : <venv>/python -X utf8 reparer_tomate.py     (relit et recrit img/tomate.bin ; sans effet si rien n'est a boucher)
"""
import collections, struct
from pathlib import Path
import numpy as np
F = Path(__file__).resolve().parent / "img" / "tomate.bin"; b = F.read_bytes(); n, k = struct.unpack("<2I", b[4:12]); o = 12
P = np.frombuffer(b, "<i2", n * 3, o).reshape(n, 3); o += n * 6; N = np.frombuffer(b, "<i2", n * 3, o).reshape(n, 3); o += n * 6; U = np.frombuffer(b, "<u2", n * 2, o).reshape(n, 2); o += n * 4; I = np.frombuffer(b, "<u2", k, o).reshape(-1, 3)
_, inv = np.unique(P, axis=0, return_inverse=True); T = inv.ravel()[I]; sens = {}
for t, w in zip(I, T):
    for i in range(3): sens[(w[i], w[(i + 1) % 3])] = (t[i], t[(i + 1) % 3])
libre = {y: (x, v) for (x, y), v in sens.items() if (y, x) not in sens}                        # le bord du trou, parcouru a l'envers des triangles voisins
neufs, vus = [], set()
for d in list(libre):
    if d in vus: continue
    boucle, c = [], d
    while c in libre and c not in vus: vus.add(c); boucle.append(libre[c][1][1]); c = libre[c][0]
    if c == d and len(boucle) in (3, 4): neufs += [boucle[:3]] + ([[boucle[0], boucle[2], boucle[3]]] if len(boucle) == 4 else [])
P2, N2, U2, I2 = [P], [N], [U], [I]; m = n
for t in neufs:
    u = U[t].astype(float); loin = np.ptp(u, axis=0).max() / 65535 > .08                      # sommets de deux morceaux de texture : une seule couleur de peau
    P2.append(P[t]); N2.append(N[t]); U2.append(np.repeat(U[t[:1]], 3, 0) if loin else U[t]); I2.append(np.array([[m, m + 1, m + 2]], "<u2")); m += 3
    print("trou bouché, centre", (P[t].mean(0) / 32767).round(3), "couleur unique" if loin else "texture suivie")
if neufs: F.write_bytes(b[:4] + struct.pack("<2I", m, k + 3 * len(neufs)) + b"".join(np.concatenate(q).astype(q[0].dtype).tobytes() for q in (P2, N2, U2, I2)))
print(len(neufs), "triangles ajoutés ;", m, "sommets")
