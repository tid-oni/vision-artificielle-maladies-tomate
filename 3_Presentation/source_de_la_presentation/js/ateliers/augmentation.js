// L'augmentation : symétrie, rotation, zoom, luminosité, avec de vrais tirages de notre code ; puis notre règle, qui ne la garde pas.
import { V } from '../valeurs.js';
import { photo } from '../images.js';
import { C, entre, doux, vif, mele, lisse, fr, gris, borne, chemin } from '../dessin.js';

const E = V.miroir.entree, [LI, CO] = V.conv.origine, COTE = 224, T = V.augmentation, A1 = T[0], N = 5;                              // les 5 × 5 pixels commencent au même endroit que l'exemple de convolution
const c = 74, Y0 = 62, GA = 34, GB = 496, AXE = 450, P = N * c, F = { x: 60, y: 124, l: 344 }, K = { x: 470, y: 26, l: 414, h: 448 };     // grilles et photos face à face ; cadre de la photo qui tourne ; carte de droite
const PIX = [4, 1], v0 = E[PIX[0]][PIX[1]], v1 = v0 * A1.luminosite, GAIN = .0099, REGLE = .01;                                       // rapport : « un peu plus robuste (+0,0099), mais notre règle demandait au moins +0,01 »
const mot = (g, s, x, y, o = 1, a = 'gauche', c_ = C.sauge, t = 25) => g.texte(s, x, y, { t, gras: true, c: c_, o, a });
const cadre = (g, x, y, l, o = 1) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= o; k.lineWidth = 3.5; k.strokeStyle = C.fleur; k.shadowColor = 'rgba(6,23,14,.55)'; k.shadowBlur = 7 * g.e; k.beginPath(); k.roundRect(x - 4, y - 4, l + 8, l + 8, 5); k.stroke(); k.restore(); };
/** La photo de départ, collée sur un carton couleur papier. */
const carton = (g, x, y, l, o = 1) => { const m = l * .055; if (o > .003) g.avec({ o }, () => { g.carte(x - m, y - m, l + 2 * m, l + m * 4.4, { fond: C.papier, r: 18 }); g.photo('deg_reference', x, y, l, l, { r: 12, ombre: false }); }); };
const axe = (g, o) => { if (o <= .003) return; g.trait(AXE, 20, AXE, 440, { c: C.eau, e: 4, o, tirets: [2, 13] }); };
const lettres = (g, o1, o2) => { mot(g, 'Avant', GA + P / 2, 42, o1, 'centre', C.sauge, 27); mot(g, 'Après', GB + P / 2, 42, o2, 'centre', C.limbe, 27); };
const colonne = (g, j, x, o = 1, e = 1) => E.forEach((l, i) => g.pixel(x, Y0 + i * c, c, { fond: gris(l[j]), v: fr(l[j]), o, e }));

/** La première colonne, celle que l'on suit des yeux. */
const suivi = (g, x, o) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= o; k.lineWidth = 4.5; k.strokeStyle = C.fleur; k.beginPath(); k.roundRect(x - 1, Y0 - 1, c + 2, P + 2, 16); k.stroke(); k.restore(); };

/** La photo tourne autour de l'axe comme une porte, vue en 3D. t : 0 à gauche, 1 à droite (retournée). */
function porte(g, t) {
  const im = photo('deg_reference'), a = Math.PI * t, D = 2700, k = g.c, r0 = AXE - GA - P, cy = Y0 + P / 2, n = 186, R = 24, pt = (d) => { const f = D / (D - d * Math.sin(a)); return [AXE - d * Math.cos(a) * f, f]; }; if (!im) return; k.save(); k.imageSmoothingEnabled = true;
  for (let i = 0; i < n; i++) { const d0 = r0 + P * i / n, d1 = r0 + P * (i + 1) / n, [x0, f0] = pt(d0), [x1, f1] = pt(d1), b = Math.min(d0 + P / n / 2 - r0, P - (d0 + P / n / 2 - r0)), q = b < R ? R - Math.sqrt(R * R - (R - b) ** 2) : 0, f = (f0 + f1) / 2, s = im.width || im.naturalWidth, u = 1 - (i + 1) / n, w = Math.abs(x1 - x0);
    if (w <= .02) continue; k.save(); k.translate(Math.min(x0, x1), 0); if (x1 > x0) { k.translate(w, 0); k.scale(-1, 1); } k.drawImage(im, u * s, q / P * s, s / n, (1 - 2 * q / P) * s, -.3, cy - (P / 2 - q) * f, w + .6, (P - 2 * q) * f); k.restore(); }
  k.restore();
}
/** Le cadre de la photo retournée, qui tourne et grossit ; ce qui dépasse est coupé, les coins vides sont noirs, comme dans notre code. */
function tournee(g, B, angle, zoom, lum = 1) {
  const im = photo('deg_reference'), k = g.c, m = B.l / 2; g.carte(B.x, B.y, B.l, B.l, { fond: C.pale, r: 24 }); if (!im) return;
  g.dans(B.x, B.y, B.l, B.l, 24, () => { if (angle > .02) { k.fillStyle = '#000000'; k.fillRect(B.x - 1, B.y - 1, B.l + 2, B.l + 2); } k.save(); k.translate(B.x + m, B.y + m); k.scale(zoom, zoom); k.rotate(-angle * Math.PI / 180); k.scale(-1, 1); k.drawImage(im, -m - .6, -m - .6, B.l + 1.2, B.l + 1.2); k.restore(); if (lum < 1) { k.fillStyle = `rgba(0,0,0,${1 - lum})`; k.fillRect(B.x, B.y, B.l, B.l); } });
}
/** Le rapporteur : de −15° à +15° (sens du calcul : + tourne vers la gauche). */
function rapporteur(g, angle, o) {
  if (o <= .003) return; const k = g.c, cx = F.x + F.l / 2, cy = F.y + F.l / 2, R = 222, dir = (a, r) => [cx - Math.sin(a * Math.PI / 180) * r, cy - Math.cos(a * Math.PI / 180) * r]; k.save(); k.globalAlpha *= o; k.lineWidth = 10; k.strokeStyle = C.pale; k.beginPath(); k.arc(cx, cy, R, (-90 - 15) * Math.PI / 180, (-90 + 15) * Math.PI / 180); k.stroke();
  k.strokeStyle = C.eau; k.beginPath(); k.arc(cx, cy, R, (-90 - angle) * Math.PI / 180, -Math.PI / 2); if (angle > .05) k.stroke(); k.restore(); [[15, '+15°'], [0, '0°'], [-15, '−15°']].forEach(([a, s]) => { const [x, y] = dir(a, R + 30); mot(g, s, x - Math.sign(a) * 8, y + 7, o, 'centre', C.sauge, 23); }); g.perle(...dir(angle, R), 11, { o });
}
/** Une glissière de −10 % à +10 %. v de −1 à 1. */
function glissiere(g, y, v, o) { if (o <= .003) return; const x = K.x + 44, l = K.l - 88, m = x + l / 2; g.trait(x, y, x + l, y, { c: C.pale, e: 12, o }); g.trait(m, y, m + v * l / 2, y, { c: C.eau, e: 12, o }); g.trait(m, y - 12, m, y + 12, { c: C.sauge, e: 3, o }); g.perle(m + v * l / 2, y, 14, { o }); mot(g, '−10 %', x - 8, y + 42, o, 'gauche', C.sauge, 23); mot(g, '0', m, y + 42, o, 'centre', C.sauge, 23); mot(g, '+10 %', x + l + 8, y + 42, o, 'droite', C.sauge, 23); }
const bloc = (g, nom, val, y, o1, o2 = o1) => { mot(g, nom, K.x + 36, y, o1, 'gauche', C.sauge, 28); mot(g, val, K.x + K.l - 36, y + 6, o2, 'droite', C.limbe, 46); };
const mouvements = (g, a, z, o1, o2) => { bloc(g, 'Rotation', fr(a, 1) + '°', 92, o1); g.texte('Au plus 15°, à gauche ou à droite.', K.x + 36, 136, { t: 23, o: o1 }); g.trait(K.x + 30, 176, K.x + K.l - 30, 176, { o: o2 }); bloc(g, 'Zoom', '× ' + fr(z, 2), 240, o2); glissiere(g, 296, (z - 1) / .1, o2); g.texte('Les coins vides deviennent noirs.', K.x + 36, 430, { t: 23, o: o2 }); };

const SX = [292, 496, 700], SY = [10, 254], SL = 186, place = (i) => ({ x: SX[i % 3], y: SY[i / 3 | 0], l: SL }), DEP = { x: 28, y: 92, l: 216 };
/** Une goutte tombe, puis s'ouvre en photo. */
function eclore(g, i, q) {
  const S = place(i), mx = S.x + SL / 2, my = S.y + SL / 2, ch = entre(q, 0, .42), ou = doux(entre(q, .36, 1)); if (ch > 0 && ch < 1) g.goutte(mx, mele(-30, my, ch * ch), 20, { o: 1 - lisse(.9, 1, ch) });
  if (ou > .002) { const k = g.c, r = ou * SL * .76; if (ou >= .995) g.photo('aug_' + T[i].graine, S.x, S.y, SL, SL, { r: 20 }); else { k.save(); k.beginPath(); k.arc(mx, my, Math.max(1, r), 0, 7); k.clip(); g.photo('aug_' + T[i].graine, S.x, S.y, SL, SL, { r: 20 }); k.restore(); } }
  mot(g, 'Rotation ' + fr(T[i].angle, 1) + '°', mx, S.y + SL + 32, lisse(.6, 1, q), 'centre', C.encre, 23);
}
/** Le tube du gain et la marque de la règle ; puis la même chose, vue de très près. */
const TU = { x: 40, y: 122, l: 820, h: 34 }, MAXI = .0108, sx = (v) => TU.x + TU.l * v / MAXI, ZO = { x: 230, y: 232, l: 440, h: 150 }, za = .00974, zb = .01012, zx = (v) => ZO.x + ZO.l * (v - za) / (zb - za);

export const augmentation = {
  titre: 'L’augmentation : une photo devient plusieurs photos', vivant: true,
  images: ['deg_reference', ...T.map((t) => 'aug_' + t.graine)],
  etapes: [
    { t: 0, phrase: 'Une photo ne montre la feuille que d’une seule façon.' },
    { t: 8, phrase: 'Symétrie, comme un miroir : la première colonne devient la dernière. Les pixels changent de place.' },
    { t: 6, phrase: 'Sur la photo entière, la feuille se retourne. La maladie reste la même.' },
    { t: 8, phrase: 'Rotation : la photo tourne un peu. Zoom : elle grandit ou rétrécit un peu, 10 % au plus.' },
    { t: 7, phrase: `Luminosité : tous les pixels sont multipliés par le même nombre. Ici ${fr(A1.luminosite, 3)} : un peu plus sombre.` },
    { t: 9, phrase: 'Une photo devient plusieurs photos. La teinte ne change jamais : la couleur des taches est un indice.' },
    { t: 9, phrase: 'MobileNetV3-Small résiste un peu mieux aux photos abîmées, mais pas assez. Notre règle, écrite avant, décide.' },
  ],
  dessiner(g, k, p) {
    if (k <= 1) {
      const l = 376, x = 262, y = 32, u = l / COTE, q = k ? doux(entre(p, .12, .34)) : 0, f = k ? 1 - lisse(.14, .32, p) : 1; carton(g, x, y, l, f); if (f > 0) mot(g, 'Une photo', 450, 458, f, 'centre', C.encre, 28); if (!k) return;
      const px = x + CO * u, py = y + LI * u; cadre(g, px, py, N * u, lisse(.02, .08, p) * f); const d = mele(u, c, q), o = lisse(.36, .46, p);
      if (q > 0) g.grille(E, mele(px, GA, q), mele(py, Y0, q), d, { texte: q > .6 ? 0 : null }); axe(g, o); lettres(g, o, lisse(.44, .54, p));
      for (let j = 0; j < N; j++) { const r = N - 1 - j, z = doux(entre(p, .44 + r * .075, .60 + r * .075)), x0 = GA + j * c, x1 = GB + r * c; if (z > .001) colonne(g, j, mele(x0, x1, z), 1, 1 + Math.sin(z * Math.PI) * .10); mot(g, String(j + 1), x0 + c / 2, 474, lisse(.34, .44, p), 'centre'); mot(g, String(j + 1), x1 + c / 2, 474, lisse(.8, 1, z), 'centre', C.limbe); if (!j) { suivi(g, x0, lisse(.40, .48, p)); suivi(g, mele(x0, x1, z), lisse(.40, .48, p)); } }
      return;
    }
    if (k === 2) {
      const f = 1 - lisse(0, .14, p), q = doux(entre(p, .02, .26)), u = P / COTE, a = lisse(.10, .26, p), t = lisse(0, 1, entre(p, .36, .82)); axe(g, 1); lettres(g, 1, mele(f, 1, lisse(.7, .9, t)));
      g.photo('deg_reference', GA, Y0, P, P, { o: a }); if (q < 1) g.grille(E, mele(GA, GA + CO * u, q), mele(Y0, Y0 + LI * u, q), mele(c, u, q), { texte: q < .35 ? 0 : null, o: 1 - lisse(.9, 1, q) }); cadre(g, GA + CO * u, Y0 + LI * u, N * u, lisse(.14, .24, p) * (1 - lisse(.30, .36, p)));
      if (f > 0) for (let j = 0; j < N; j++) { colonne(g, j, GB + (N - 1 - j) * c, f); mot(g, String(j + 1), GA + (j + .5) * c, 474, f, 'centre'); mot(g, String(j + 1), GB + (N - .5 - j) * c, 474, f, 'centre', C.limbe); if (j === N - 1) { const s = 1 - lisse(0, .03, p); suivi(g, GA, s); suivi(g, GB + (N - 1) * c, f); } }
      if (t > .9 && t < 1) g.carte(GB, Y0, P, P, { fond: C.pale, o: lisse(.94, 1, t) }); if (t > 0 && t < 1) porte(g, t); if (t >= 1) tournee(g, { x: GB, y: Y0, l: P }, 0, 1); mot(g, 'Les mêmes pixels, retournés', 450, 474, lisse(.86, .94, p), 'centre', C.encre); return;
    }
    if (k === 3) {
      const e = doux(entre(p, .02, .24)), f = 1 - lisse(0, .12, p), B = { x: mele(GB, F.x, e), y: mele(Y0, F.y, e), l: mele(P, F.l, e) }, a = A1.angle * doux(entre(p, .30, .54)), z = 1 + (A1.zoom - 1) * doux(entre(p, .62, .84)), o = lisse(.16, .26, p);
      if (f > 0) { g.photo('deg_reference', GA, Y0, P, P, { o: f }); axe(g, f); lettres(g, f, f); mot(g, 'Les mêmes pixels, retournés', 450, 474, f, 'centre', C.encre); } g.carte(K.x, K.y, K.l, K.h, { o });
      rapporteur(g, a, o); tournee(g, B, a, z); mouvements(g, a, z, lisse(.22, .30, p), lisse(.54, .62, p)); return;
    }
    if (k === 4) {
      const f = 1 - lisse(0, .10, p), q = doux(entre(p, .22, .46)), lum = 1 + (A1.luminosite - 1) * q, o = lisse(.10, .20, p), X = K.x, m = X + K.l / 2; tournee(g, F, A1.angle, A1.zoom, lum); g.photo('aug_' + A1.graine, F.x, F.y, F.l, F.l, { o: lisse(.88, .97, p), ombre: false }); rapporteur(g, A1.angle, f); g.carte(K.x, K.y, K.l, K.h); mouvements(g, A1.angle, A1.zoom, f, f);
      mot(g, 'Première variante', F.x + F.l / 2, 90, lisse(.86, .95, p), 'centre', C.limbe, 28); mot(g, 'Luminosité', X + 36, 92, o, 'gauche', C.sauge, 28); mot(g, '× ' + fr(lum, 3), X + K.l - 36, 98, o, 'droite', C.limbe, 46); glissiere(g, 152, (lum - 1) / .1, o); g.trait(X + 30, 224, X + K.l - 30, 224, { o: lisse(.46, .52, p) });
      const w = 112, y = 252, a = vif(entre(p, .50, .62)), b = vif(entre(p, .76, .88)); if (a > .2) g.pixel(X + 44, y, w, { fond: gris(v0), v: fr(v0), t: 38, e: a, o: Math.min(1, a) }); g.fleche(X + 172, y + w / 2, X + K.l - 172, y + w / 2, { p: doux(entre(p, .62, .74)), e: 5 }); if (b > .2) g.pixel(X + K.l - 44 - w, y, w, { fond: gris(v1), v: fr(Math.round(v1)), t: 38, e: b, o: Math.min(1, b) });
      g.calcul([{ s: fr(v0), gras: true, o: lisse(.60, .66, p) }, { s: ' × ' + fr(A1.luminosite, 3), o: lisse(.64, .70, p) }, { s: '  ≈  ', o: lisse(.72, .78, p) }, { s: fr(Math.round(v1)), gras: true, c: C.limbe, o: lisse(.74, .80, p) }], m, 424, { t: 33 }); return;
    }
    if (k === 5) {
      const f = 1 - lisse(0, .10, p), e = doux(entre(p, .02, .22)), S = place(0), d = lisse(.10, .24, p); if (f > 0) { g.carte(K.x, K.y + 30 * (1 - f), K.l, K.h, { o: f }); mot(g, 'Première variante', F.x + F.l / 2, 90, f, 'centre', C.limbe, 28); }
      if (f > .4) { const X = K.x; g.avec({ o: (f - .4) / .6, y: 30 * (1 - f) }, () => { mot(g, 'Luminosité', X + 36, 92, 1, 'gauche', C.sauge, 28); mot(g, '× ' + fr(A1.luminosite, 3), X + K.l - 36, 98, 1, 'droite', C.limbe, 46); glissiere(g, 152, (A1.luminosite - 1) / .1, 1); g.trait(X + 30, 224, X + K.l - 30, 224); g.pixel(X + 44, 252, 112, { fond: gris(v0), v: fr(v0), t: 38 }); g.fleche(X + 172, 308, X + K.l - 172, 308, { e: 5 }); g.pixel(X + K.l - 156, 252, 112, { fond: gris(v1), v: fr(Math.round(v1)), t: 38 }); g.calcul([{ s: fr(v0), gras: true }, ' × ' + fr(A1.luminosite, 3), '  ≈  ', { s: fr(Math.round(v1)), gras: true, c: C.limbe }], X + K.l / 2, 424, { t: 33 }); }); }
      g.avec({ o: d, x: (1 - doux(entre(p, .10, .30))) * -40 }, () => { mot(g, 'Photo de départ', DEP.x + DEP.l / 2, 58, 1, 'centre', C.encre); carton(g, DEP.x, DEP.y, DEP.l); });
      for (let i = 1; i < 6; i++) eclore(g, i, entre(p, .18 + (i - 1) * .11, .40 + (i - 1) * .11)); g.photo('aug_' + A1.graine, mele(F.x, S.x, e), mele(F.y, S.y, e), mele(F.l, SL, e), mele(F.l, SL, e), { r: mele(24, 20, e) }); mot(g, 'Rotation ' + fr(A1.angle, 1) + '°', S.x + SL / 2, S.y + SL + 32, lisse(.20, .28, p), 'centre', C.encre, 23);
      const z = lisse(.82, .90, p); g.signe(true, DEP.x + 4, 416, 30, { p: entre(p, .84, .92) }); mot(g, 'La teinte reste', DEP.x + 34, 412, z, 'gauche', C.limbe); mot(g, 'la même', DEP.x + 34, 444, z, 'gauche', C.limbe); return;
    }
    // la règle : le gain mesuré et le gain demandé, presque au même endroit
    const f = 1 - lisse(0, .12, p); if (f > 0) g.avec({ o: f }, () => { mot(g, 'Photo de départ', DEP.x + DEP.l / 2, 58, 1, 'centre', C.encre); carton(g, DEP.x, DEP.y, DEP.l); T.forEach((t, i) => { const S = place(i), n = lisse(0, 1, entre(p, 0, .12)); g.photo('aug_' + t.graine, S.x, S.y + n * 30, SL, SL, { r: 20 }); mot(g, 'Rotation ' + fr(t.angle, 1) + '°', S.x + SL / 2, S.y + SL + 32 + n * 30, 1, 'centre', C.encre, 23); }); g.signe(true, DEP.x + 4, 416, 30); mot(g, 'La teinte reste', DEP.x + 34, 412, 1, 'gauche', C.limbe); mot(g, 'la même', DEP.x + 34, 444, 1, 'gauche', C.limbe); });
    const o = lisse(.12, .22, p), v = GAIN * doux(entre(p, .26, .50)), r = lisse(.16, .26, p), z = doux(entre(p, .52, .68)); if (o <= 0) return; mot(g, 'Gain de robustesse', TU.x + 4, 84, o, 'gauche', C.encre, 28);
    g.jauge(TU.x, TU.y, TU.l, TU.h, v / MAXI, { o }); g.texte('0', TU.x + 6, TU.y + 66, { t: 25, gras: true, c: C.sauge, o }); g.trait(sx(REGLE), TU.y - 16, sx(REGLE), TU.y + TU.h + 16, { c: C.fleur, e: 5, o: r }); mot(g, 'Notre règle : au moins +0,01', TU.x + TU.l, 84, r, 'droite', C.encre, 25);
    // la loupe
    if (z > 0) { const L0 = { x: sx(za), y: TU.y - 6, l: sx(zb) - sx(za), h: TU.h + 12 }, X = mele(L0.x, ZO.x, z), Y = mele(L0.y, ZO.y, z), W = mele(L0.l, ZO.l, z), H_ = mele(L0.h, ZO.h, z), zz = (q) => X + W * (q - za) / (zb - za); g.trait(L0.x, L0.y + L0.h, X + 14, Y + 4, { c: C.eau, e: 2.5, o: z * .7 }); g.trait(L0.x + L0.l, L0.y + L0.h, X + W - 14, Y + 4, { c: C.eau, e: 2.5, o: z * .7 }); cadreEau(g, L0);
      g.loupe(X, Y, W, H_, () => { const k2 = g.c, d = k2.createLinearGradient(0, Y, 0, Y + H_); d.addColorStop(0, '#7fd093'); d.addColorStop(1, '#2f8f57'); k2.fillStyle = '#e6efe8'; k2.fillRect(X, Y, W, H_); k2.fillStyle = d; k2.fillRect(X - 10, Y, zz(GAIN) - X + 10, H_); k2.fillStyle = C.fleur; k2.fillRect(zz(REGLE) - 3 * z - 1, Y, 6 * z + 2, H_); }, { zoom: 1, r: mele(8, 26, z), teintee: .03 }); }
    const s = lisse(.64, .72, p); mot(g, '+0,0099', zx(GAIN) - 26, ZO.y + 86, s, 'droite', C.nuit, 32); mot(g, '+0,01', zx(REGLE) + 14, ZO.y + 86, s, 'gauche', C.encre, 32); mot(g, 'Mesuré', ZO.x - 22, ZO.y + 70, s, 'droite', C.limbe, 28); mot(g, 'Demandé', ZO.x + ZO.l + 22, ZO.y + 70, s, 'gauche', C.encre, 28); mot(g, 'par nos essais', ZO.x - 22, ZO.y + 102, s, 'droite', C.sauge, 23); mot(g, 'par la règle', ZO.x + ZO.l + 22, ZO.y + 102, s, 'gauche', C.sauge, 23);
    const w = doux(entre(p, .78, .90)); g.avec({ o: Math.min(1, w * 1.3), y: (1 - w) * 24 }, () => { g.carte(190, 412, 520, 66, { r: 24 }); g.signe(false, 228, 445, 34, { p: entre(p, .82, .92) }); mot(g, 'Pas gardée dans le modèle final', 262, 455, 1, 'gauche', C.encre, 28); });
  },
};
/** Le petit cadre d'eau, à l'endroit que la loupe agrandit. */
function cadreEau(g, B) { const k = g.c; k.save(); k.lineWidth = 3; k.strokeStyle = C.limbe; chemin(k, B.x, B.y, B.l, B.h, 7); k.stroke(); k.restore(); }
