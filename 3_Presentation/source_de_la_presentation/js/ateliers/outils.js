// Nos cinq outils et le rôle de chacun : le chef d'orchestre, le tableur géant, la trousse à photos, l'atelier d'apprentissage, le modèle dans la poche.
import { V } from '../valeurs.js';
import { C, entre, doux, vif, lisse, parcours, mele, borne, teinte, gris, fr, pc, chemin } from '../dessin.js';

const NOMS = ['Python', 'NumPy', 'Pillow', 'TensorFlow et Keras', 'LiteRT et Android'], ROLES = ['le chef d’orchestre', 'le tableur géant', 'la trousse à photos', 'l’atelier où l’on apprend', 'le modèle dans la poche'];
const CHAPITRE = [-1, 0, 0, 1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5], FORET = '#0d2c1c', ECRAN = 1376 / 760;
const A = V.photos.alternariose, CLASSES = V.classes, E = V.lumiere.entree, S = V.lumiere.sombre, FOIS = V.lumiere.niveaux[0], GELE = V.courbes.gele;
const mot = (g, s, x, y, o = 1, a = 'gauche') => g.texte(s, x, y, { t: 25, gras: true, c: C.sauge, o, a });
const petit = (g, s, x, y, o = 1, a = 'gauche', c = C.sauge) => g.texte(s, x, y, { t: 23, c, o, a });
/** La scène d'avant s'efface au début d'une étape. */
const partir = (g, p, f, d = .075) => { if (p < d) g.avec({ o: 1 - lisse(0, d, p), y: -16 * doux(p / d) }, f); };
/** Une scène arrive en montant un peu. */
const venir = (g, p, a, b, f, y = 22) => { const q = doux(entre(p, a, b)); g.avec({ o: Math.min(1, q * 1.3), y: (1 - q) * y }, f); };
const cadre = (g, x, y, l, h, r, c, e, o = 1) => { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= borne(o); k.lineWidth = e; k.strokeStyle = c; chemin(k, x, y, l, h, r); k.stroke(); k.restore(); };

// ---------------------------------------------------------------- les petits dessins

/** Le signe de chaque outil, tracé dans un carré de côté 2s : baguette, tableau, photo, couches, téléphone. */
function icone(g, i, x, y, s, c = C.blanc, o = 1) {
  if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= borne(o); k.translate(x, y); k.strokeStyle = k.fillStyle = c; k.lineWidth = s * .17; const tr = (...m) => { k.beginPath(); m.forEach((q, n) => k[n ? 'lineTo' : 'moveTo'](q[0] * s, q[1] * s)); k.stroke(); }, rd = (a, b, l, h, r) => { k.beginPath(); k.roundRect(a * s, b * s, l * s, h * s, r * s); };
  if (i === 0) { tr([-.62, .62], [.62, -.50]); k.beginPath(); k.arc(-.62 * s, .62 * s, s * .19, 0, 7); k.fill(); k.beginPath(); k.arc(-.1 * s, .1 * s, s * .82, -1.95, -1.15); k.stroke(); k.beginPath(); k.arc(-.1 * s, .1 * s, s * .82, -.35, .45); k.stroke(); }
  if (i === 1) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { k.globalAlpha = borne(o) * (a === b ? 1 : .62); rd(-.72 + b * .51, -.72 + a * .51, .42, .42, .10); k.fill(); }
  if (i === 2) { rd(-.76, -.62, 1.52, 1.24, .22); k.stroke(); tr([-.60, .40], [-.16, -.12], [.18, .22], [.36, .04], [.60, .32]); k.beginPath(); k.arc(.36 * s, -.26 * s, s * .13, 0, 7); k.fill(); }
  if (i === 3) for (const [a, q] of [[.34, .45], [0, .72], [-.34, 1]]) { k.globalAlpha = borne(o) * q; k.beginPath(); k.moveTo(0, (a - .40) * s); k.lineTo(.78 * s, a * s); k.lineTo(0, (a + .40) * s); k.lineTo(-.78 * s, a * s); k.closePath(); k.fill(); }
  if (i === 4) { rd(-.46, -.80, .92, 1.60, .20); k.stroke(); tr([-.12, .54], [.12, .54]); tr([-.20, -.10], [-.03, .10], [.24, -.26]); }
  k.restore();
}
/** Une goutte qui porte le signe d'un outil. */
const outil = (g, i, x, y, r, { o = 1, e = 1, fond = C.eau } = {}) => { g.goutte(x, y, r, { o, e, fond }); if (e > .05) icone(g, i, x + r * .04, y + r * .18, r * .54 * e, C.blanc, o); };
/** Une petite feuille au bord de la tige. */
function foliole(g, x, y, l, an, e = 1) {
  if (e <= .02) return; const k = g.c; k.save(); k.translate(x, y); k.rotate(an); k.scale(e, e); const d = k.createLinearGradient(0, -l * .3, l, l * .3); d.addColorStop(0, C.limbe); d.addColorStop(1, '#6fbf82'); k.fillStyle = d; k.beginPath(); k.moveTo(0, 0); k.bezierCurveTo(l * .25, -l * .42, l * .74, -l * .34, l, 0); k.bezierCurveTo(l * .70, l * .30, l * .25, l * .32, 0, 0); k.fill();
  k.strokeStyle = 'rgba(255,255,255,.55)'; k.lineWidth = 1.4; k.beginPath(); k.moveTo(l * .06, 0); k.lineTo(l * .84, 0); k.stroke(); k.restore();
}
/** Un chemin aux angles ronds, en points réguliers. */
function tige(pts, r = 26, pas = 6) {
  const s = []; const seg = (a, b) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / pas)); for (let i = 0; i < n; i++) s.push([mele(a[0], b[0], i / n), mele(a[1], b[1], i / n)]); }; let d = pts[0];
  for (let i = 1; i < pts.length - 1; i++) { const [p, q, n] = [pts[i - 1], pts[i], pts[i + 1]], v = (m) => { const L = Math.hypot(m[0] - q[0], m[1] - q[1]); return [q[0] + (m[0] - q[0]) / L * r, q[1] + (m[1] - q[1]) / L * r]; }, a = v(p), b = v(n); seg(d, a); for (let j = 0; j < 7; j++) { const t = j / 7; s.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * q[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * q[1] + t * t * b[1]]); } d = b; }
  seg(d, pts.at(-1)); s.push(pts.at(-1)); return s;
}
/** Le téléphone, avec une vraie capture de notre application. allume : la part de l'écran déjà éclairée, de haut en bas. */
const hauteur = (l) => (l - l * .07) * ECRAN + l * .105;
function telephone(g, x, y, l, { o = 1, allume = 1 } = {}) {
  if (o <= .003) return; const k = g.c, m = l * .035, h = hauteur(l), w = l - 2 * m, H = w * ECRAN, Y = y + l * .070; k.save(); k.globalAlpha *= borne(o); k.shadowColor = 'rgba(16,38,26,.34)'; k.shadowBlur = 26 * g.e; k.shadowOffsetY = 11 * g.e; k.fillStyle = '#0a1f14'; chemin(k, x, y, l, h, l * .125); k.fill(); k.shadowColor = 'transparent'; k.lineWidth = 1.6; k.strokeStyle = 'rgba(185,236,195,.42)'; chemin(k, x + 1.4, y + 1.4, l - 2.8, h - 2.8, l * .12); k.stroke();
  k.fillStyle = '#2b4a39'; k.beginPath(); k.arc(x + l / 2, y + l * .037, l * .013, 0, 7); k.fill(); k.restore();
  g.dans(x + m, Y, w, H, l * .085, () => { k.fillStyle = '#12382a'; k.fillRect(x + m, Y, w, H); k.save(); k.beginPath(); k.rect(x + m, Y, w, H * allume); k.clip(); g.photo('ecran_reponse', x + m, Y, w, H, { o, r: 0, ombre: false }); k.restore(); if (allume > .003 && allume < .997) { const n = Y + H * allume, d = k.createLinearGradient(0, n - 34, 0, n); d.addColorStop(0, 'rgba(47,143,87,0)'); d.addColorStop(1, 'rgba(47,143,87,.75)'); k.fillStyle = d; k.fillRect(x + m, n - 34, w, 34); } });
}
/** Du code : une police à largeur fixe. m : morceaux [texte, couleur]. */
function code(g, m, x, y, t = 23, o = 1) { if (o <= .003) return; const k = g.c; k.save(); k.globalAlpha *= borne(o); k.font = `400 ${t}px Consolas, "Cascadia Mono", "DejaVu Sans Mono", monospace`; k.letterSpacing = '0px'; k.textAlign = 'left'; for (const [s, c] of m) { k.fillStyle = c; k.fillText(s, x, y); x += k.measureText(s).width; } k.restore(); }
/** Un point qui brille : la baguette, la lumière qui avance. */
const lueurRonde = (g, x, y, r, c, o) => { if (o <= .003) return; const k = g.c, d = k.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, c); d.addColorStop(1, 'rgba(255,255,255,0)'); k.save(); k.globalAlpha *= borne(o); k.fillStyle = d; k.fillRect(x - r, y - r, 2 * r, 2 * r); k.restore(); };

// ---------------------------------------------------------------- la navigation, toujours là

const T = 22.5, PH = 36, places = (g) => { const l = NOMS.map((n) => g.largeur(n, T, true) + 45), e = (880 - l.reduce((a, b) => a + b, 0)) / 4; let x = 10; return l.map((w) => { const r = { x, y: 8, l: w }; x += w + e; return r; }); };
function pastille(g, i, x, y, l, act, fait, o = 1) {
  const k = g.c; k.save(); k.globalAlpha *= borne(o); k.fillStyle = act > .002 ? teinte('#dde8e0', C.encre, act) : teinte('#dde8e0', '#c6ead0', fait); k.beginPath(); k.roundRect(x, y, l, PH, PH / 2); k.fill(); k.restore();
  if (fait < .5 || act > .5) g.perle(x + 18, y + PH / 2, 5.5 * (1 - fait), { o, fond: act > .5 ? '#7fd093' : '#8aa595' }); g.signe(true, x + 17, y + PH / 2 + 1, 16, { p: fait, o }); g.texte(NOMS[i], x + 32, y + PH / 2 + T * .345, { t: T, gras: true, c: act > .5 ? C.blanc : C.encre, o });
}
/** v : 0, les noms sont en haut ; 1, ils sont sur la tige, aux places données par ou(i). */
function navigation(g, k, p, v = 0, ou = null) {
  const c = CHAPITRE[k], neuf = c !== CHAPITRE[Math.max(0, k - 1)], e = neuf && k ? lisse(0, .08, p) : 1, P = places(g);
  if (k && v < 1) g.trait(P[0].x + 20, 26, P[4].x + 60, 26, { c: 'rgba(47,143,87,.45)', e: 3, o: 1 - v });
  P.forEach((b, i) => { const act = i === c ? e : i === c - 1 ? 1 - e : 0, fait = i < c - 1 ? 1 : i === c - 1 ? e : 0, [X, Y] = v > 0 ? ou(i) : [0, 0], w = typeof v === 'function' ? v(i) : v; pastille(g, i, mele(b.x, X, w), mele(b.y, Y, w), b.l, act, fait); });
}

// ---------------------------------------------------------------- 0 et 13 : tous sur la même tige

const GRAND = { s: 326, y: 66, pas: 89, r: 25, x: 368, bas: 482, photo: [20, 128, 232], tel: [662, 46, 216], nom: 33, role: 31 };
const nomSur = (D) => (i) => [D.x, D.y + i * D.pas - D.nom];
/** pousse : la tige ; d(i) : la goutte i ; o : les textes et les photos. */
function ensemble(g, D, { pousse = 1, gouttes = () => 1, o = 1, roles = 1, titres = 1, ecart = 0, tel = null, seule = false } = {}) {
  const fy = D.photo[1], fl = D.photo[2], fx = D.photo[0] - 280 * ecart, tl = D.tel[2], ty = D.tel[1], tx = D.tel[0] + 260 * ecart, th = hauteur(tl), pts = tige([[fx + fl / 2, fy + 6], [fx + fl / 2, 22], [D.s, 22], [D.s, D.bas], [tx + tl / 2, D.bas], [tx + tl / 2, ty + th - 6]], 30);
  g.avec({ o: Math.min(1, pousse * 5) }, () => { g.courbe(pts, { p: pousse, c: '#8cc79a', e: 9 }); g.courbe(pts, { p: pousse, c: C.limbe, e: 5 }); });
  [[.05, 3.6, 40], [.13, .5, 34], [.33, .30, 32], [.50, 2.75, 40], [.70, .5, 34], [.93, -.45, 40]].forEach(([u, an, l]) => { const [x, y] = pts[Math.round(u * (pts.length - 1))]; foliole(g, x, y, l, an, vif(entre(pousse, u, u + .12))); });
  if (seule) return; g.photo('photo_ecran', fx, fy, fl, fl, { o }); if (titres) { mot(g, 'Une photo entre', fx + fl / 2, fy + fl + 38, o * titres, 'centre'); } telephone(g, ...(tel || [tx, ty, tl]), { o: tel ? 1 : o }); if (titres) mot(g, 'Une réponse sort', tx + tl / 2, 34, o * titres, 'centre');
  for (let i = 0; i < 5; i++) { const y = D.y + i * D.pas; outil(g, i, D.s, y + D.r * .3, D.r, { e: gouttes(i), o: Math.min(1, gouttes(i) * 1.5) }); g.texte(ROLES[i], D.x + 4, y + D.role, { t: 24, c: C.sauge, o: roles * o }); }
}
function s0(g) { ensemble(g, GRAND); }

// ---------------------------------------------------------------- 1 et 2 : Python, le chef d'orchestre

const MUSIC = [[2, 'Pillow', 'ouvre la photo', 'D’abord'], [1, 'NumPy', 'la change en nombres', 'Ensuite'], [3, 'TensorFlow', 'donne la réponse', 'Enfin']], MX = [155, 450, 745], PIED = [664, 448];
const mel = (t) => teinte('#f4bd24', '#7cc08d', lisse(.75, 1, t));
function s1(g, p) {
  const e = doux(entre(p, 0, .20)), part = 1 - lisse(0, .07, p), D = GRAND, ec = entre(p, 0, .14) ** 2;
  if (ec < 1) ensemble(g, D, { gouttes: () => 0, pousse: 0, ecart: ec, roles: part, titres: part }); if (part > 0) g.avec({ o: part }, () => ensemble(g, D, { gouttes: () => 0, seule: true }));
  venir(g, p, .10, .24, () => { g.carte(170, 346, 560, 130, { fond: FORET, r: 30 }); g.texte('Python', 312, 402, { t: 34, gras: true, c: C.blanc }); g.texte('dit qui travaille, et quand', 312, 440, { t: 25, c: '#cfe9d5' }); });
  const t = entre(p, .28, .90), n = Math.min(2, Math.floor(t * 3)), q = borne(t * 3 - n), vise = t <= 0 ? 0 : t >= 1 ? 1 : n === 0 ? mele(0, 0, 0) : mele(n - 1, n, doux(entre(q, 0, .32))), cible = t <= 0 ? mele(1, 0, doux(entre(p, .20, .28))) : t >= 1 ? mele(2, 1, doux(entre(p, .90, .96))) : vise;
  MX.forEach((x, j) => { const [i, nom, dit, quand] = MUSIC[j], y0 = D.y + i * D.pas + D.r * .3, tour = entre(t * 3, j, j + 1), actif = tour > .22 && (tour < 1), joue = vif(entre(tour, .28, .75)), vu = lisse(.12, .24, p);
    if (tour > 0) g.courbe(tige(j === 1 ? [[450, 346], [450, 314], [450, 284]] : [[450, 346], [450, 316], [x, 316], [x, 284]], 22), { p: doux(entre(tour, .05, .40)), c: tour < 1 ? mel(tour) : '#7cc08d', e: 5 });
    g.carte(x - 141, 84, 282, 196, { o: vu }); cadre(g, x - 141, 84, 282, 196, 24, C.fleur, 4, actif ? lisse(.22, .40, tour) : 0); if (tour >= 1) cadre(g, x - 141, 84, 282, 196, 24, '#8fd0a0', 3);
    if (tour > .28 && tour < 1) { const r = entre(tour, .28, .90); const k = g.c; k.save(); k.globalAlpha *= (1 - r) * .7; k.lineWidth = 3; k.strokeStyle = C.eau; for (const a of [0, .3]) { k.beginPath(); k.arc(x, 154, 40 + Math.max(0, r - a) * 44, 0, 7); k.stroke(); } k.restore(); }
    outil(g, i, mele(D.s, x, e), mele(y0, 160, e) - Math.sin(borne(entre(tour, .28, .70)) * Math.PI) * 9, mele(D.r, 33, e)); g.texte(nom, x, 228, { t: 27, gras: true, a: 'centre', o: vu }); petit(g, dit, x, 260, vu, 'centre');
    g.etiquette(quand, x, 84, { t: 23, fond: tour >= 1 ? '#c6ead0' : tour > .22 ? C.fleur : '#dde8e0', c: C.encre, o: vu });
    if (tour >= .95) g.signe(true, x + 112, 112, 24, { p: entre(tour, .95, 1) }); });
  { const x = mele(D.s, 242, e), y = mele(D.y + D.r * .3, 418, e); outil(g, 0, x, y, mele(D.r, 38, e)); } if (e < 1) outil(g, 4, D.s, D.y + 4 * D.pas + D.r * .3, D.r, { o: part });
  const vu = lisse(.16, .24, p); if (vu > 0) { const an = -Math.PI / 2 + (borne(cible, 0, 2) - 1) * .72, bat = t > 0 && t < 1 ? Math.sin(entre(q, .32, .7) * Math.PI * 4) * .13 : 0, a = an + bat, X = PIED[0] + Math.cos(a) * 74, Y = PIED[1] + Math.sin(a) * 74; g.avec({ o: vu }, () => { lueurRonde(g, X, Y, 26, 'rgba(244,189,36,.65)', 1); g.trait(PIED[0], PIED[1], X, Y, { c: '#f6f1e2', e: 5 }); g.perle(PIED[0], PIED[1], 9, { fond: '#7fd093' }); g.perle(X, Y, 6, { fond: C.fleur }); }); }
}
const W = C.blanc, VE = '#9fe0b0', JA = '#f8d978', LIGNES = [[['photo', W], [' = ', VE], ['ouvrir', JA], ['("feuille.jpg")', VE]], [['mini', W], [' = ', VE], ['reduire', JA], ['(photo, 224, 224)', VE]], [['scores', W], [' = ', VE], ['reseau', JA], ['(mini)', VE]], [['afficher', JA], ['(meilleur(scores))', VE]]];
const DIT = ['La photo est ouverte', 'Réduite à 224 × 224', 'Analysée : cinq scores', 'Réponse trouvée'];
function s2(g, p) {
  partir(g, p, () => s1(g, 1)); const t = entre(p, .14, .90) * 4, n = Math.min(3, Math.floor(t)), q = (i) => entre(t, i, i + 1), pos = n ? n - 1 + doux(entre(t - n, 0, .28)) : 0, lx = 14, ly = 78, lh = 70;
  venir(g, p, .07, .16, () => {
    g.carte(lx, ly, 472, 398, { fond: FORET, r: 28 }); g.etiquette('code simplifié', lx + 26, ly + 40, { t: 23, fond: '#1f4a33', c: '#cfe9d5', gras: false, a: 'gauche' }); const k = g.c, y = ly + 82 + pos * lh, vu = lisse(0, .12, t);
    if (vu) { k.save(); k.globalAlpha *= vu; const d = k.createLinearGradient(lx, 0, lx + 472, 0); d.addColorStop(0, 'rgba(159,224,176,.34)'); d.addColorStop(1, 'rgba(159,224,176,.06)'); k.fillStyle = d; chemin(k, lx + 12, y, 448, 58, 16); k.fill(); k.restore(); lueurRonde(g, lx + 14, y + 29, 34, 'rgba(244,189,36,.55)', vu); }
    LIGNES.forEach((m, i) => { const Y = ly + 82 + i * lh + 37, f = q(i) >= 1; if (f) g.signe(true, lx + 34, Y - 7, 18, { c: '#9fe0b0' }); else g.texte(i + 1, lx + 34, Y, { t: 23, a: 'centre', gras: true, c: q(i) > 0 ? C.fleur : '#7fa58d' }); code(g, m, lx + 58, Y, 23, .62 + .38 * lisse(0, .2, q(i))); });
  });
  if (t <= 0) return; const cx = 694, a = q(0), b = doux(entre(q(1), .15, .75)), c = q(2), d = q(3), l = mele(332, 206, b), y = 78, n1 = 'photo_alternariose';
  if (b > 0) cadre(g, cx - 166, y, 332, 332, 24, 'rgba(16,38,26,.22)', 2, Math.sin(Math.min(1, q(1) * 1.05) * Math.PI) * .9);
  g.avec({ e: vif(entre(a, .05, .55)), cx, cy: 244, o: Math.min(1, a * 5) }, () => { g.photo(n1, cx - l / 2, y, l, l, { o: 1 }); if (b > .5) g.photo('deg_reference', cx - l / 2, y, l, l, { o: lisse(.5, 1, b), ombre: false }); });
  if (c > 0 && c < 1) { const s = entre(c, .04, .62), z = 62, u = parcours(s, 9, .5), [r1, c1, r0, c0] = [Math.floor(u.i / 3), u.i % 3, Math.floor(Math.max(0, u.i - 1) / 3), Math.max(0, u.i - 1) % 3], X = cx - l / 2 + 10 + mele(c0, c1, u.g) * z, Y = y + 10 + mele(r0, r1, u.g) * z; g.loupe(X, Y, z, z, () => g.photo('deg_reference', cx - l / 2, y, l, l, { ombre: false }), { o: Math.min(lisse(0, .08, c), 1 - lisse(.62, .75, c)), zoom: 1.3 }); }
  const st = t >= 4 ? 3 : n; g.texte(DIT[st], cx, mele(446, 322, b), { t: 25, gras: true, a: 'centre', c: C.sauge, o: Math.min(1, entre(t - st, 0, .15) * (t >= 4 ? 9 : 1)) * (st === 3 ? 0 : 1) * (d > 0 ? 0 : 1) });
  if (c > 0 && d < .5) CLASSES.forEach((m, i) => { const o = lisse(.1 + i * .05, .3 + i * .05, c) * (1 - lisse(0, .22, d)), Y = 352 + i * 29; petit(g, m.nom, 676, Y, o, 'droite', C.encre); g.jauge(690, Y - 14, 180, 14, A.p[i] * doux(entre(c, .35, .85)), { o }); });
  if (d > .15) venir(g, d, .15, .6, () => { g.carte(514, 314, 360, 162, { fond: C.blanc }); g.signe(true, 552, 394, 40, { p: entre(d, .45, .8) }); mot(g, 'Réponse', 592, 356); g.texte('Alternariose', 592, 400, { t: 38, gras: true, c: C.limbe }); g.texte(`confiance ${pc(A.confiance, 1)}`, 592, 440, { t: 25, c: C.sauge }); }, 30);
}

// ---------------------------------------------------------------- 3 à 5 : NumPy, le tableur géant

const F3 = { x: 530, y: 152, c: 64 }, GA = { x: 50, y: 116, c: 57 }, DR = { x: 565, y: 116, c: 57 }, VISITE = [[0, 0], [1, 3], [2, 2]];
/** pixels : false pour le décor seul (il s'efface pendant que les pixels se déplacent). */
function s3(g, p, pixels = true) {
  partir(g, p, () => s2(g, 1)); const [i0, j0] = V.lumiere.origine, l = 330, x = 14, y = 100, u = l / 224, fx = x + j0 * u, fy = y + i0 * u, w = 5 * u, q = doux(entre(p, .22, .55)), c = mele(u, F3.c, q), X = mele(fx, F3.x, q), Y = mele(fy, F3.y, q), h = entre(p, .52, .64);
  venir(g, p, .07, .18, () => { g.photo('deg_reference', x, y, l, l); mot(g, 'Notre photo', x + 4, y - 14); petit(g, '224 lignes et 224 colonnes', x + 4, y + l + 34); cadre(g, fx - 4, fy - 4, w + 8, w + 8, 5, C.fleur, 3.5); });
  if (q <= 0) return; g.trait(fx + w + 4, fy - 4, X, Y, { c: C.fleur, e: 2.5, o: q * .8 }); g.trait(fx + w + 4, fy + w + 4, X, Y + 5 * c, { c: C.fleur, e: 2.5, o: q * .8 });
  const k = g.c; g.carte(F3.x - 48, 62, 5 * F3.c + 60, 422, { o: h, r: 22 });
  g.avec({ o: h }, () => { k.fillStyle = '#e6efe8'; k.beginPath(); k.roundRect(F3.x - 36, F3.y - 34, 5 * F3.c + 38, 32, 8); k.fill(); k.beginPath(); k.roundRect(F3.x - 36, F3.y - 34, 33, 5 * F3.c + 36, 8); k.fill(); for (let i = 0; i < 5; i++) { g.texte('ABCDE'[i], F3.x + (i + .5) * F3.c, F3.y - 10, { t: 23, gras: true, a: 'centre', c: C.sauge }); g.texte(i + 1, F3.x - 19, F3.y + (i + .5) * F3.c + 8, { t: 23, gras: true, a: 'centre', c: C.sauge }); } });
  if (pixels) g.grille(E, X, Y, c, { texte: q > .6 ? 0 : null, t: q > .6 ? c * .38 : null });
  const s = entre(p, .62, .90); if (s > 0) { const { i, g: gl } = parcours(s, 3, .4), [a, b] = VISITE[Math.max(0, i - 1)], [r, m] = VISITE[i], cx = F3.x + mele(b, m, gl) * F3.c, cy = F3.y + mele(a, r, gl) * F3.c; cadre(g, cx + 2, cy + 2, F3.c - 4, F3.c - 4, 13, C.fleur, 5, Math.min(1, s * 12)); g.calcul([{ s: `Case ${'ABCDE'[m]}${r + 1}`, c: C.sauge }, '  :  ', { s: fr(E[r][m]), gras: true, c: C.limbe }], F3.x - 28, 102, { t: 27, a: 'gauche', o: Math.min(1, s * 8) }); }
}
/** La multiplication d'un pixel, écrite avec son arrondi. */
const produit = (v) => { const x = Math.round(v * FOIS * 10) / 10, r = Math.round(x); return [`${fr(v)} × ${fr(FOIS, 1)} = `, ...(x === r ? [] : [`${fr(x, 1)} ≈ `]), { s: fr(r), gras: true, c: C.limbe }]; };
function s4(g, p) {
  partir(g, p, () => s3(g, 1, false), .10); const m = doux(entre(p, .02, .18)), N = 8, t = entre(p, .26, .90), { i, reste } = parcours(t, N, .35), fait = t <= 0 ? 0 : t >= 1 ? N : i + (reste > .35 ? 1 : 0), vu = lisse(.12, .22, p), tout = doux(entre(p, .46, .56)), eau_ = Math.min(doux(entre(p, .34, .44)), 1 - doux(entre(p, .60, .70)));
  const lire = (a, b) => [E[a][b], S[a][b]], gl = (D, c, part) => { for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const n = part(a, b), [v, w] = lire(a, b), z = Math.round(mele(v, w, n)); g.pixel(D.x + b * c, D.y + a * c, c, { fond: gris(z), v: fr(z), t: c * .38 }); } };
  const cg = mele(F3.c, GA.c, m), pg = { x: mele(F3.x, GA.x, m), y: mele(F3.y, GA.y, m) }, pd = { x: mele(F3.x, DR.x, m), y: mele(F3.y, DR.y, m) }; gl(pg, cg, (a, b) => { const r = a * 5 + b; return r < fait - 1 || t >= 1 && r < N ? 1 : r === fait - 1 ? doux(entre(reste, .35, .8)) : 0; });
  gl(pd, cg, () => tout); if (eau_ > 0) g.avec({ y: -(p < .5 ? 1 - eau_ : 0) * 40 }, () => g.loupe(DR.x - 8, DR.y - 8, 5 * DR.c + 16, 5 * DR.c + 16, () => gl(DR, DR.c, () => tout), { o: Math.min(1, eau_ * 1.4), r: 24, zoom: 1.02 }));
  mot(g, `Un par un : ${fait} sur 25`, GA.x + 142, 94, vu, 'centre'); mot(g, `Tous ensemble : ${tout > .5 ? 25 : 0} sur 25`, DR.x + 142, 94, vu, 'centre');
  if (t > 0) { const r = Math.min(N - 1, i), a = Math.floor(r / 5), b = r % 5; cadre(g, GA.x + b * GA.c + 2, GA.y + a * GA.c + 2, GA.c - 4, GA.c - 4, 12, C.fleur, 5); }
  const e = vif(entre(p, .14, .26)); g.fleche(400, 262, 350, 262, { p: doux(entre(p, .22, .30)), e: 4 }); g.fleche(500, 262, 550, 262, { p: doux(entre(p, .28, .36)), e: 4 }); g.goutte(450, 262, 46, { e, o: Math.min(1, e * 2) }); g.texte(`× ${fr(FOIS, 1)}`, 450, 281, { t: 29, gras: true, a: 'centre', c: C.blanc, o: entre(p, .18, .24) });
  [GA.x - 36, DR.x - 36].forEach((x, j) => { g.carte(x, 416, 357, 70, { o: vu, r: 20 }); if (j) { g.texte('photo × ' + fr(FOIS, 1), x + 24, 460, { t: 26, gras: true, o: vu, c: C.limbe }); petit(g, 'une instruction', x + 333, 460, vu, 'droite'); } else if (t > 0) g.calcul(produit(E[Math.floor(Math.min(N - 1, i) / 5)][Math.min(N - 1, i) % 5]), x + 178, 460, { t: 27 }); });
}
function s5(g, p) {
  partir(g, p, () => s4(g, 1)); const l = 400, x = 14, y = 76, q = entre(p, .20, .62); venir(g, p, .07, .18, () => { g.passer('deg_reference', 'deg_luminosite_0_4', x, y, l, l, q); });
  const X = 460; venir(g, p, .08, .20, () => { mot(g, 'Une photo en couleurs', X, 108); });
  [['224', 'lignes'], ['224', 'colonnes'], ['3', 'couleurs : rouge, vert, bleu']].forEach(([n, s], i) => venir(g, p, .14 + i * .07, .26 + i * .07, () => { const Y = 158 + i * 46; if (i) g.texte('×', X + 2, Y, { t: 28, c: C.sauge }); g.texte(n, X + 92, Y, { t: 32, gras: true, a: 'droite' }); g.texte(s, X + 108, Y, { t: 25, c: C.sauge }); }));
  const f = entre(p, .40, .52); g.trait(X, 276, X + 412, 276, { o: f }); venir(g, p, .40, .54, () => { g.texte(fr(224 * 224 * 3), X, 346, { t: 66, gras: true, c: C.limbe }); g.texte('nombres dans une seule photo', X, 384, { t: 25, c: C.sauge }); });
  venir(g, p, .62, .76, () => { g.carte(X - 6, 412, 426, 64, { r: 20 }); g.signe(true, X + 26, 446, 24, { p: entre(p, .70, .80) }); g.texte('tous multipliés d’un seul coup', X + 52, 453, { t: 25, gras: true }); });
}

// ---------------------------------------------------------------- 6 et 7 : Pillow, la trousse à photos

const OUTILS = ['Ouvrir', 'Réduire', 'Tourner', 'Flouter', 'Recadrer'], CX = OUTILS.map((_, i) => 14 + 174.4 * i + 87.2), TOURNE = V.augmentation[1];
/** Les cinq outils de la trousse : ouvrir, réduire, tourner, flouter, recadrer. */
function outilPhoto(g, i, x, y, s, c) {
  const k = g.c; k.save(); k.translate(x, y); k.strokeStyle = k.fillStyle = c; k.lineWidth = s * .15; const tr = (...m) => { k.beginPath(); m.forEach((q, n) => k[n ? 'lineTo' : 'moveTo'](q[0] * s, q[1] * s)); k.stroke(); };
  if (i === 0) { tr([-.72, .55], [-.72, -.55], [-.22, -.55], [-.04, -.32], [.60, -.32], [.60, -.08]); tr([-.72, .55], [-.46, -.08], [.86, -.08], [.60, .55], [-.72, .55]); }
  if (i === 1) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { tr([a * .78, b * .78], [a * .24, b * .24]); tr([a * .62, b * .24], [a * .24, b * .24], [a * .24, b * .62]); }
  if (i === 2) { k.beginPath(); k.arc(0, 0, s * .66, -2.6, 2.1); k.stroke(); tr([-.90, -.66], [-.56, -.34], [-.24, -.70]); }
  if (i === 3) { k.beginPath(); k.moveTo(0, -.88 * s); k.bezierCurveTo(.12 * s, -.55 * s, .62 * s, -.16 * s, .62 * s, .24 * s); k.arc(0, .24 * s, .62 * s, 0, Math.PI); k.bezierCurveTo(-.62 * s, -.16 * s, -.12 * s, -.55 * s, 0, -.88 * s); k.stroke(); k.beginPath(); k.arc(0, .24 * s, .30 * s, .3, 1.5); k.stroke(); }
  if (i === 4) { tr([-.46, -.86], [-.46, .46], [.86, .46]); tr([-.86, -.46], [.46, -.46], [.46, .86]); }
  k.restore();
}
/** La trousse. y, h : son bac ; ouvre : le couvercle ; sort(i) : l'outil i ; vif_ : l'outil en cours. */
function trousse(g, y, h, ouvre, sort, actif = () => 0, couvercle = 1) {
  const k = g.c; if (ouvre > 0 && couvercle > 0) { const H = 198 * ouvre; g.avec({ o: couvercle }, () => { k.save(); k.shadowColor = 'rgba(16,38,26,.18)'; k.shadowBlur = 16 * g.e; k.fillStyle = '#1b5236'; chemin(k, 40, y - H, 820, H + 40, 30); k.fill(); k.restore(); cadre(g, 54, y - H + 14 * ouvre, 792, H + 20, 20, 'rgba(185,236,195,.35)', 2.5); }); }
  g.carte(14, y, 872, h, { fond: FORET, r: 34 }); cadre(g, 23, y + 9, 854, h - 18, 27, 'rgba(185,236,195,.22)', 2); const f = 1 - lisse(0, .35, ouvre); if (f > 0) { const Y = y + h * .30; g.avec({ o: f }, () => { k.fillStyle = C.fleur; k.beginPath(); k.roundRect(414, Y, 72, 44, 12); k.fill(); k.fillStyle = FORET; k.beginPath(); k.arc(450, Y + 22, 7, 0, 7); k.fill(); }); }
  OUTILS.forEach((n, i) => { const q = sort(i); if (q <= 0) return; const a = actif(i), r = Math.min(39, h * .23), Y = y + h * .37; g.avec({ e: q, cx: CX[i], cy: Y, o: Math.min(1, q * 1.4) }, () => { k.fillStyle = a > 0 ? teinte('#2a6646', C.fleur, a) : '#2a6646'; k.beginPath(); k.arc(CX[i], Y, r, 0, 7); k.fill(); outilPhoto(g, i, CX[i], Y, r * .56, a > .5 ? C.encre : C.blanc); }); g.texte(n, CX[i], y + h * .83, { t: 26, gras: true, a: 'centre', c: C.blanc, o: Math.min(1, q) }); });
}
function s6(g, p) {
  partir(g, p, () => s5(g, 1)); const a = doux(entre(p, .07, .20)), o = doux(entre(p, .20, .38)), y = 276; if (a <= 0) return;
  g.avec({ o: Math.min(1, a * 1.4), y: (1 - a) * 60 - (1 - o) * 60 }, () => { trousse(g, y, 200, o, (i) => vif(entre(p, .38 + i * .08, .56 + i * .08))); if (o > 0) g.avec({ y: (1 - o) * 110, o: o }, () => g.dans(54, 50, 792, y - 48, 10, () => { g.photo('photo_alternariose', 150, 100, 158, 158, { r: 18 }); g.texte('Pillow', 344, 174, { t: 38, gras: true, c: C.blanc }); g.texte('une trousse pour s’occuper des photos', 344, 212, { t: 25, c: '#cfe9d5' }); })); });
}
function s7(g, p) {
  const m = doux(entre(p, 0, .12)), y = mele(276, 244, m), h = mele(200, 142, m), t = (i) => entre(p, .12 + i * .145, .12 + i * .145 + .16), l = 160, Y = 66, part = 1 - lisse(0, .08, p);
  trousse(g, y, h, 1, () => 1, (i) => Math.min(lisse(0, .2, t(i)), 1 - lisse(.8, 1, t(i))), part); if (part > 0) g.avec({ o: part }, () => { g.texte('Pillow', 344, 174, { t: 38, gras: true, c: C.blanc }); g.texte('une trousse pour s’occuper des photos', 344, 212, { t: 25, c: '#cfe9d5' }); });
  CX.forEach((cx, i) => { const q = t(i), x = cx - l / 2, k = g.c, e = doux(entre(q, .05, .40)), f = doux(entre(q, .40, .90)); if (i === 0) { const b = doux(entre(p, 0, .16)), L = mele(158, l, b); g.photo('photo_alternariose', mele(150, x, b), mele(100, Y, b), L, L, { r: 18 }); return; } if (q <= 0) return;
    g.avec({ o: Math.min(1, e * 1.4), y: (1 - e) * 70 }, () => {
      if (i === 1) { cadre(g, x + 1, Y + 1, l - 2, l - 2, 18, 'rgba(16,38,26,.24)', 2, f); const L = mele(l, 104, f); g.photo('deg_reference', cx - L / 2, Y + (l - L) * .28, L, L, { r: 16 }); g.texte('224 × 224', cx, Y + l - 12, { t: 23, gras: true, a: 'centre', c: C.sauge, o: lisse(.7, 1, f) }); }
      if (i === 2) { if (f < 1) { g.carte(x, Y, l, l, { fond: '#000000', r: 18 }); g.dans(x, Y, l, l, 18, () => g.avec({ r: -TOURNE.angle * Math.PI / 180 * f, e: mele(1, TOURNE.zoom, f), cx, cy: Y + l / 2 }, () => g.photo('deg_reference', x, Y, l, l, { r: 0, ombre: false }))); } if (f > .9) g.photo('aug_2', x, Y, l, l, { r: 18, o: lisse(.9, 1, f), ombre: f >= 1 }); }
      if (i === 3) g.passer('deg_reference', 'deg_flou_2', x, Y, l, l, f, { r: 18 });
      if (i === 4) { const d = .2 * f; g.photo('deg_reference', x, Y, l, l, { r: 18, vue: [d, d, 1 - 2 * d, 1 - 2 * d] }); if (f >= 1) g.photo('deg_recadrage_0_6', x, Y, l, l, { r: 18, ombre: false }); if (f < 1 && e > .5) cadre(g, x + l * .2 * (1 - f), Y + l * .2 * (1 - f), l * (.6 + .4 * f), l * (.6 + .4 * f), 12, C.fleur, 4, 1 - f); }
    }); });
  [[0, 1, 'Pour chaque photo', 'du projet', .36], [2, 2, 'Pour créer', 'des variantes', .56], [3, 4, 'Pour tester le modèle', 'sur des photos abîmées', .84]].forEach(([a, b, s, u, d]) => venir(g, p, d, d + .10, () => { const x0 = CX[a] - 78, x1 = CX[b] + 78, x = (x0 + x1) / 2; g.trait(x0, 402, x1, 402, { c: '#8cc79a', e: 4 }); g.texte(s, x, 440, { t: 25, gras: true, a: 'centre' }); petit(g, u, x, 472, 1, 'centre'); }));
}

// ---------------------------------------------------------------- 8 à 10 : TensorFlow et Keras, l'atelier

const COUCHES = [['112', 132, 172], ['56', 106, 342], ['28', 82, 486], ['7', 60, 606]], CY = 196;
function s8(g, p) {
  partir(g, p, () => s7(g, 1)); const t = entre(p, .56, .90), onde = mele(20, 720, t), brille = (x) => (t <= 0 ? 0 : t >= 1 ? .0 : Math.max(0, 1 - Math.abs(onde - x) / 70)), assemble = lisse(.10, .16, p) * (1 - lisse(.52, .58, p)), calcule = lisse(.54, .60, p);
  venir(g, p, .07, .16, () => { g.photo('deg_reference', 14, CY - 62, 124, 124, { r: 20 }); }); g.trait(140, CY, 172, CY, { c: '#8cc79a', e: 5, o: lisse(.12, .2, p) });
  COUCHES.forEach(([n, l, x], j) => { const a = .14 + j * .09, q = entre(p, a, a + .13), e = vif(q), b = brille(x + l / 2); if (q <= 0) return; if (j < 3) g.trait(x + l + 12, CY, COUCHES[j + 1][2], CY, { c: '#8cc79a', e: 5, o: lisse(a + .13, a + .20, p) }); else g.trait(x + l + 12, CY, 704, CY, { c: '#8cc79a', e: 5, o: lisse(.50, .56, p) });
    g.avec({ y: (1 - e) * -130, o: Math.min(1, q * 3) }, () => { for (let i = 2; i >= 0; i--) g.photo(`carte_${n}_${i}`, x + i * 9, CY - l / 2 + 9 - i * 9, l, l, { r: 14 }); if (b > 0) { cadre(g, x - 3, CY - l / 2 + 6, l + 6, l + 6, 16, '#7fd093', 6, b); lueurRonde(g, x + l / 2, CY, l, 'rgba(210,255,215,.75)', b); } });
    if (q > .4 && q < 1) cadre(g, x - 6 - q * 10, CY - l / 2 - 2 - q * 10, l + 26 + q * 20, l + 22 + q * 20, 22, C.fleur, 4, 1 - q); });
  if (t > 0 && t < 1) g.perle(onde, CY, 13);
  venir(g, p, .48, .58, () => CLASSES.forEach((c, i) => { const y = 132 + i * 33, f = i === 0 && t >= 1; const r = i === 0 ? mele(8, 11, lisse(.88, .94, p)) : 8; g.perle(720, y - 8, r, { fond: i === 0 && p > .88 ? C.eau : '#9db5a6' }); g.texte(c.nom, 738, y, { t: 23, gras: i === 0 && p > .88, c: i === 0 && p > .88 ? C.limbe : C.sauge }); }));
  venir(g, p, .14, .24, () => { mot(g, 'Une pile de couches', 172, 92); petit(g, 'Les images sont de vraies cartes de notre réseau.', 14, 330); });
  [[14, 'Keras', 'assemble les couches', assemble, .12], [456, 'TensorFlow', 'fait tous les calculs', calcule, .50]].forEach(([x, n, s, act, d], j) => venir(g, p, d, d + .10, () => { g.carte(x, 362, 430, 120); cadre(g, x, 362, 430, 120, 24, j ? '#7fd093' : C.fleur, 4, act * (1 - lisse(.90, .96, p))); const cx = x + 62, cy = 422, k = g.c;
    if (!j) for (let i = 0; i < 3; i++) { const q = 1 - Math.abs(Math.sin(entre(p, .14 + i * .1, .26 + i * .1) * Math.PI)) * .5; k.fillStyle = [C.limbe, C.eau, '#7fd093'][i]; k.beginPath(); k.roundRect(cx - 30 + i * 4, cy + 14 - i * 22 - (1 - q) * 12, 60 - i * 8, 18, 6); k.fill(); }
    else g.avec({ r: entre(p, .54, .90) * Math.PI * 2, cx, cy }, () => { k.save(); k.strokeStyle = C.eau; k.lineWidth = 9; k.beginPath(); k.arc(cx, cy, 20, 0, 7); k.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.beginPath(); k.moveTo(cx + Math.cos(a) * 25, cy + Math.sin(a) * 25); k.lineTo(cx + Math.cos(a) * 31, cy + Math.sin(a) * 31); k.stroke(); } k.restore(); });
    g.texte(n, x + 118, 414, { t: 30, gras: true }); g.texte(s, x + 118, 448, { t: 25, c: C.sauge }); }));
}
const POSTES = [[14, 66], [344, 66], [344, 290], [14, 290]], LP = 290, HP = 194, TOURS = [[.12, .50], [.50, .70], [.70, .88]], ERREUR = [.88, .58, .32, .12];
function s9(g, p) {
  partir(g, p, () => s8(g, 1)); let n = 0; while (n < 2 && p >= TOURS[n][1]) n++; const x = entre(p, ...TOURS[n]) * 4, s = Math.min(3, Math.floor(x)), q = borne(x - s), fini = p >= .88, debut = p < .12, err = mele(ERREUR[n], ERREUR[n + 1], doux(entre(x, 3.1, 4))), vu = (d) => doux(entre(p, .07 + d * .01, .14 + d * .01));
  const milieu = ([a, b]) => [a + LP / 2, b + HP / 2], k = g.c, FL = [[304, 163, 344, 163], [489, 260, 489, 290], [344, 387, 304, 387], [159, 290, 159, 260]];
  POSTES.forEach(([X, Y], i) => g.avec({ o: vu(i), y: (1 - vu(i)) * 24 }, () => {
    const act = !debut && !fini && i === s ? Math.min(lisse(0, .2, q), 1) : 0; g.carte(X, Y, LP, HP); cadre(g, X, Y, LP, HP, 24, C.fleur, 4.5, act); g.texte(i + 1, X + 30, Y + HP - 19, { t: 25, gras: true, c: C.limbe, a: 'centre' }); g.texte(['Une photo entre', 'Le réseau répond', 'On mesure l’erreur', 'On corrige un peu'][i], X + 48, Y + HP - 19, { t: 25, gras: true });
    const cx = X + LP / 2, cy = Y + 74; if (i === 0) { const e = act && q < .6 ? 1 - Math.sin(entre(q, 0, .6) * Math.PI) * .10 : 1; g.avec({ e, cx, cy: cy + 2 }, () => g.photo('deg_reference', cx - 59, cy - 58, 118, 118, { r: 18 })); }
    if (i === 1) { const vus = debut ? 0 : n + (s > 1 || (s === 1 && q > .5) || fini ? 1 : 0), bon = vus >= 3, C3 = [[-104, 3], [-58, 4], [-12, 2]]; C3.forEach(([a, m], c) => { for (let u = 0; u < m; u++) { const y1 = cy + (u - (m - 1) / 2) * 27; if (C3[c + 1]) for (let w = 0; w < C3[c + 1][1]; w++) g.trait(cx + a, y1, cx + C3[c + 1][0], cy + (w - (C3[c + 1][1] - 1) / 2) * 27, { c: '#a9d3b3', e: 1.8 }); } }); C3.forEach(([a, m], c) => { for (let u = 0; u < m; u++) g.perle(cx + a, cy + (u - (m - 1) / 2) * 27, 8 + (act ? Math.max(0, 1 - Math.abs(q * 3.4 - c - .3)) * 3 : 0)); });
      if (vus) { g.signe(bon, cx + 74, cy - 28, 32); g.texte(bon ? 'juste' : 'faux', cx + 74, cy + 28, { t: 26, gras: true, a: 'centre', c: bon ? C.limbe : C.brique }); } else g.texte('?', cx + 74, cy + 18, { t: 52, gras: true, a: 'centre', c: '#9db5a6' }); }
    if (i === 2) { const fin = mele(ERREUR[2], ERREUR[3], doux(entre(p, .88, .95))), m = debut ? 0 : n === 0 && s < 2 ? 0 : s >= 2 || fini ? ERREUR[fini ? 3 : n] : ERREUR[n - 1], a = s === 2 && !fini ? doux(entre(q, .1, .6)) : 1, v = s === 2 && !fini ? mele(n ? ERREUR[n - 1] : 0, m, a) : m; for (let u = 0; u <= 10; u++) g.trait(cx - 112 + u * 22.4, cy + 26, cx - 112 + u * 22.4, cy + (u % 5 ? 36 : 44), { c: 'rgba(16,38,26,.35)', e: 2.5 }); g.jauge(cx - 112, cy - 16, 224, 34, fini ? fin : v, { c: C.tomate }); g.texte(fini ? 'petite' : m === 0 ? '' : v > .7 ? 'grande' : v > .4 ? 'moyenne' : 'petite', cx, cy - 30, { t: 24, gras: true, a: 'centre', c: C.brique }); }
    if (i === 3) for (let u = 0; u < 3; u++) { const av = debut ? 0 : n + (s === 3 ? doux(entre(q, .1, .8)) : 0) + (fini ? 0 : 0), a = [-2.3, -.7, -1.7][u] + [.42, -.36, .5][u] * (fini ? 3 : av), X0 = cx + (u - 1) * 82, k2 = g.c; k2.save(); k2.fillStyle = '#e6efe8'; k2.strokeStyle = '#8cc79a'; k2.lineWidth = 5; k2.beginPath(); k2.arc(X0, cy + 2, 32, 0, 7); k2.fill(); k2.stroke(); k2.restore(); g.trait(X0 + Math.cos(a) * 6, cy + 2 + Math.sin(a) * 6, X0 + Math.cos(a) * 24, cy + 2 + Math.sin(a) * 24, { c: C.encre, e: 6 }); }
  }));
  FL.forEach(([a, b, c, d], i) => { const ux = Math.sign(c - a), uy = Math.sign(d - b), m = 5; g.fleche(a + ux * m, b + uy * m, c - ux * m, d - uy * m, { p: vu(4), e: 5, c: !debut && !fini && i === s && q > .7 ? C.fleur : C.limbe }); });
  if (!debut && !fini && q > .74) { const [a, b, c, d] = FL[s], e = doux(entre(q, .74, 1)); g.perle(mele(a, c, e), mele(b, d, e), 12); }
  g.avec({ o: vu(4) }, () => { mot(g, 'Erreur', 770, 92, 1, 'centre'); g.verre(702, 110, 136, 326, err, { c: C.tomate }); const N = 110 + 326 * (1 - ERREUR[0]); g.trait(702 + 150, N, 702 + 164, N, { c: C.brique, e: 4 }); g.fleche(859, N + 4, 859, 110 + 326 * (1 - err) - 2, { c: C.brique, e: 4, p: n || x > 3.2 ? 1 : 0 }); mot(g, fini || p > .7 ? 'Elle baisse' : 'Tour ' + (n + 1), 770, 474, 1, 'centre'); });
}
const GX = (i) => 112 + i * 82, GY = (v) => 398 - (v - .90) / .08 * 238, MAX = GELE.indexOf(Math.max(...GELE));
function s10(g, p) {
  partir(g, p, () => s9(g, 1)); const t = entre(p, .20, .76), pts = GELE.map((v, i) => [GX(i), GY(v)]), n = t * 9; venir(g, p, .07, .17, () => { g.carte(14, 62, 872, 424); mot(g, 'Score sur la validation', 40, 102); petit(g, 'macro-F1, maximum 1', 862, 102, 1, 'droite'); for (let i = 0; i <= 4; i++) { const v = .90 + i * .02; g.trait(92, GY(v), 862, GY(v), { o: .8 }); g.texte(fr(v, 2), 84, GY(v) + 8, { t: 23, c: C.sauge, a: 'droite' }); } GELE.forEach((_, i) => g.texte(i + 1, GX(i), 430, { t: 23, c: C.sauge, a: 'centre' })); petit(g, 'Nombre de passages sur les photos d’entraînement', 477, 466, 1, 'centre'); });
  if (t <= 0) return; const k = g.c; k.save(); k.beginPath(); const xm = GX(n); k.rect(92, 100, xm - 92, 300); k.clip(); const d = k.createLinearGradient(0, 130, 0, 398); d.addColorStop(0, 'rgba(47,143,87,.28)'); d.addColorStop(1, 'rgba(47,143,87,.02)'); k.fillStyle = d; k.beginPath(); k.moveTo(pts[0][0], 398); pts.forEach((a) => k.lineTo(...a)); k.lineTo(pts[9][0], 398); k.fill(); k.restore(); g.courbe(pts, { p: t });
  pts.forEach(([x, y], i) => { const q = vif(entre(n, i - .2, i + .5)); g.perle(x, y, 9 * (i === MAX && t >= 1 ? mele(1, 1.45, vif(entre(p, .76, .88))) : 1) * q); }); g.texte(fr(GELE[0], 3), GX(0) + 24, GY(GELE[0]) + 17, { t: 27, gras: true, o: entre(p, .22, .28) });
  venir(g, p, .76, .88, () => { const x = GX(MAX), y = GY(GELE[MAX]); g.texte(fr(GELE[MAX], 3), x, y - 24, { t: 32, gras: true, a: 'centre', c: C.limbe }); g.etiquette('le meilleur, gardé', x + 26, y + 56, { t: 23, fond: '#c6ead0', c: C.encre, a: 'droite' }); petit(g, 'L’axe commence à 0,90.', 862, 386, 1, 'droite'); }, 14);
}

// ---------------------------------------------------------------- 11 et 12 : LiteRT et Android, le modèle dans la poche

const MO = [11.9, 6.1], HV = 296, B = 412, h2 = HV * MO[1] / MO[0];
function s11(g, p) {
  partir(g, p, () => s10(g, 1)); const q = lisse(.34, .80, p), a = doux(entre(p, .07, .20)), b = doux(entre(p, .12, .24)), c = doux(entre(p, .16, .30));
  g.avec({ o: a, y: (1 - a) * 30 }, () => { mot(g, 'Le modèle entraîné', 134, 98, 1, 'centre'); g.verre(34, B - HV, 200, HV, 1, { o: .20 }); g.verre(34, B - HV, 200, HV, 1 - q); g.texte(fr(MO[0], 1) + ' Mo', 134, 462, { t: 42, gras: true, a: 'centre' }); });
  const Y = 372; if (c > 0) { g.trait(236, Y, 236 + 428 * c, Y, { c: '#cfe3d5', e: 18 }); const f = entre(p, .32, .40), f2 = entre(p, .80, .86); if (f > 0) g.trait(236 + 428 * f2, Y, 236 + 428 * f, Y, { c: C.eau, e: 10, o: 1 - (f2 >= 1 ? 1 : 0) }); if (p > .36 && p < .82) for (let i = 0; i < 5; i++) { const u = (entre(p, .36, .82) * 5 + i / 5) % 1; g.perle(236 + 428 * u, Y, u < .5 ? 11 : 7, { o: Math.min(1, u * 8, (1 - u) * 8), fond: '#7fd093' }); } }
  g.avec({ o: b, y: (1 - b) * 30 }, () => { mot(g, 'Pour le téléphone', 766, B - h2 - 18, 1, 'centre'); g.verre(666, B - h2, 200, h2, q); }); g.texte(fr(MO[1], 1) + ' Mo', 766, 462, { t: 42, gras: true, a: 'centre', c: C.limbe, o: entre(p, .70, .80) });
  venir(g, p, .20, .32, () => { g.carte(278, 84, 344, 248); g.texte('Format FP16', 450, 126, { t: 29, gras: true, a: 'centre' }); const w = doux(entre(p, .36, .56)), k = g.c; for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) { const garde = i < 8, o = garde ? 1 : 1 - w, X = 450 - mele(16, 8, w) * 8.6 + i * 17.2; if (o <= .01) continue; k.save(); k.globalAlpha *= o; k.fillStyle = garde ? C.eau : '#9db5a6'; k.beginPath(); k.roundRect(X + 1.6, 150 + r * 27 + (1 - o) * 14, 14, 20, 4.5); k.fill(); k.restore(); } petit(g, 'Chaque nombre prend', 450, 268, 1, 'centre'); petit(g, 'deux fois moins de place.', 450, 300, 1, 'centre'); });
  venir(g, p, .82, .92, () => { g.texte('Aucune réponse changée', 466, 438, { t: 25, gras: true, a: 'centre', c: C.limbe }); g.signe(true, 302, 431, 24, { p: entre(p, .86, .93) }); petit(g, 'sur 1 083 photos du test interne', 450, 472, 1, 'centre'); }, 14);
}
const PX = 332, PY = 60, PL = 236;
function s12(g, p, tel = true) {
  partir(g, p, () => s11(g, 1)); const a = doux(entre(p, .04, .22)), v = entre(p, .20, .36), al = lisse(.44, .64, p); if (a > 0 && tel) g.avec({ y: (1 - a) * 450 }, () => telephone(g, PX, PY, PL, { allume: al }));
  if (p > .07 && v < 1) { const e = doux(v), n = doux(entre(p, .07, .16)); g.goutte(mele(766, 450, e), mele(330, 290, e) - Math.sin(e * Math.PI) * 60, 52, { e: n * mele(1, .72, e), v: n > .75 ? fr(MO[1], 1) + ' Mo' : null, t: 26 * mele(1, .66, e) * n, o: Math.min(1, n * 2) * (1 - lisse(.86, 1, v)) }); } if (v >= .9 && p < .50) { const r = entre(p, .345, .50), k = g.c; k.save(); k.globalAlpha = 1 - r; k.strokeStyle = '#7fd093'; k.lineWidth = 4; k.beginPath(); k.arc(450, 290, 20 + r * 74, 0, 7); k.stroke(); k.restore(); }
  const carte = (x, y, d, f) => venir(g, p, d, d + .12, () => { g.carte(x, y, 296, 196); f(x + 24, y); }), k = g.c;
  carte(14, 72, .16, (x, y) => { outil(g, 3, x + 24, y + 58, 23); g.texte('LiteRT', x + 62, y + 66, { t: 30, gras: true }); g.lignes('ouvre le petit fichier et calcule la réponse', x, y + 122, 250, { t: 25, c: C.sauge }); });
  carte(14, 286, .36, (x, y) => { outil(g, 4, x + 24, y + 58, 23); g.texte('Android', x + 62, y + 66, { t: 30, gras: true }); g.lignes('fait l’application que l’on touche du doigt', x, y + 122, 250, { t: 25, c: C.sauge }); });
  carte(590, 72, .48, (x, y) => { const q = entre(p, .56, .70), cx = x + 212, cy = y + 60; k.save(); k.lineWidth = 9; k.strokeStyle = '#dde8e0'; k.beginPath(); k.arc(cx, cy, 30, 0, 7); k.stroke(); k.strokeStyle = C.eau; k.beginPath(); k.arc(cx, cy, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q); if (q > 0) k.stroke(); k.restore(); g.trait(cx, cy, cx + Math.sin(q * Math.PI * 2) * 17, cy - Math.cos(q * Math.PI * 2) * 17, { c: C.encre, e: 5 }); petit(g, 'environ', x, y + 42); g.texte('28 ms', x, y + 90, { t: 46, gras: true, c: C.limbe }); petit(g, 'par petite image', x, y + 134); petit(g, 'sur un Galaxy A17', x, y + 164); });
  carte(590, 286, .66, (x, y) => { const cx = x + 40, cy = y + 76; k.save(); k.strokeStyle = C.sauge; k.lineWidth = 7; for (const r of [16, 31, 46]) { k.beginPath(); k.arc(cx, cy, r, -Math.PI * .75, -Math.PI * .25); k.stroke(); } k.fillStyle = C.sauge; k.beginPath(); k.arc(cx, cy, 5, 0, 7); k.fill(); k.restore(); const b = doux(entre(p, .78, .88)); if (b > 0) { g.trait(cx - 34, y + 26, cx - 34 + 68 * b, y + 26 + 60 * b, { c: C.blanc, e: 15 }); g.trait(cx - 34, y + 26, cx - 34 + 68 * b, y + 26 + 60 * b, { c: C.tomate, e: 7 }); } g.texte('Sans Internet', x, y + 130, { t: 30, gras: true }); petit(g, 'aucune photo envoyée', x, y + 164); });
}
function s13(g, p) {
  partir(g, p, () => s12(g, 1, false)); const D = GRAND, m = doux(entre(p, .02, .22)), r = entre(p, .06, .46); ensemble(g, D, { tel: [PX, PY, PL].map((v, i) => mele(v, D.tel[i], m)), pousse: r, gouttes: (i) => vif(entre(p, .18 + i * .05, .34 + i * .05)), o: entre(p, .06, .18), roles: entre(p, .34, .46), titres: entre(p, .50, .62) });
}

// ---------------------------------------------------------------- 14 : les trois aides, chacune avec son geste

const AIDES = [['Matplotlib', 'trace nos graphiques'], ['Docker', 'la même boîte partout'], ['Git', 'garde chaque version']], COL3 = [10, 308, 606], FIN = V.courbes.gele;
/** Un ordinateur : un écran sombre et son pied. */
function ordinateur(g, x, y, l) { const k = g.c, h = l * .66; k.save(); k.fillStyle = '#c3d8ca'; chemin(k, x + l * .40, y + h - 2, l * .20, 14, 2); k.fill(); chemin(k, x + l * .24, y + h + 10, l * .52, 8, 4); k.fill(); k.fillStyle = FORET; chemin(k, x, y, l, h, 13); k.fill(); k.restore(); }
/** La boîte de Docker : le programme et ses outils, rangés ensemble. */
function boite(g, x, y, t, o = 1) { if (o <= .003) return; const k = g.c, h = t * .62; k.save(); k.globalAlpha *= borne(o); k.fillStyle = '#e4f4e7'; chemin(k, x - t / 2, y - h / 2, t, h, t * .13); k.fill(); k.lineWidth = Math.max(2.5, t * .035); k.strokeStyle = C.eau; k.stroke(); k.restore(); ['#2f8f57', C.fleur, '#7fd093'].forEach((f, i) => g.perle(x + (i - 1) * t * .27, y, t * .10, { fond: f, o })); }
function s14(g, p) {
  partir(g, p, () => ensemble(g, GRAND)); AIDES.forEach(([n, s], i) => venir(g, p, .05 + i * .05, .19 + i * .05, () => { g.carte(COL3[i], 66, 284, 420, { r: 28 }); g.texte(n, COL3[i] + 26, 116, { t: 31, gras: true }); petit(g, s, COL3[i] + 26, 149); }));
  // Matplotlib : une vraie courbe d'entraînement se trace, point par point
  { const x0 = COL3[0] + 34, y0 = 432, l = 222, h = 226, a = doux(entre(p, .18, .28)), q = doux(entre(p, .28, .62)), bas = Math.min(...FIN), haut = Math.max(...FIN), pts = FIN.map((v, i) => [x0 + 16 + i / (FIN.length - 1) * (l - 34), y0 - 26 - (v - bas) / (haut - bas) * (h - 62)]), n = q * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(n)), t = n - i; g.trait(x0, y0, x0, y0 - h * a, { c: C.encre, e: 3, o: a }); g.trait(x0, y0, x0 + l * a, y0, { c: C.encre, e: 3, o: a });
    pts.forEach(([x, y], j) => { g.trait(x, y0, x, y0 + 6, { c: C.encre, o: a }); if (q > 0 && n >= j - .02) g.perle(x, y, 6); }); if (q > 0) { g.courbe(pts, { p: q, c: C.eau, e: 5 }); g.perle(mele(pts[i][0], pts[i + 1][0], t), mele(pts[i][1], pts[i + 1][1], t), 10); } petit(g, 'le score', x0 + 10, y0 - h + 6, a); petit(g, 'les passages', x0 + l, y0 + 32, a, 'droite'); }
  // Docker : la même boîte est copiée sur deux ordinateurs
  { const m = COL3[1] + 142, o = lisse(.22, .32, p), z = vif(entre(p, .30, .42)), P = [COL3[1] + 22, COL3[1] + 152]; g.avec({ o }, () => P.forEach((x) => ordinateur(g, x, 334, 110))); P.forEach((x, i) => { const v = doux(entre(p, .46 + i * .07, .66 + i * .07)); if (v > 0) boite(g, mele(m, x + 55, v), mele(226, 370, v) - Math.sin(v * Math.PI) * 26, mele(122, 74, v), Math.min(1, v * 6)); g.signe(true, x + 55, 446, 32, { p: entre(p, .68 + i * .07, .78 + i * .07) }); }); if (z > .02) g.avec({ e: z, cx: m, cy: 226 }, () => boite(g, m, 226, 122)); }
  // Git : la tige pousse, une version après l'autre ; on peut revenir
  { const x = COL3[2] + 62, Y = [418, 320, 222], q = entre(p, .30, .66), h = doux(entre(p, .28, .68)); g.trait(x, 456, x, mele(456, 196, h), { c: '#8cc79a', e: 9, o: Math.min(1, h * 6) }); g.trait(x, 456, x, mele(456, 196, h), { c: C.limbe, e: 5, o: Math.min(1, h * 6) }); Y.forEach((y, i) => { const v = entre(q, i * .33, i * .33 + .30), e = vif(v); if (v <= 0) return; foliole(g, x, y + 34, 34, i % 2 ? Math.PI + .5 : -.5, e); g.avec({ e, cx: x, cy: y }, () => g.perle(x, y, 13, { fond: i === 2 ? C.fleur : C.eau })); g.texte('version ' + (i + 1), x + 28, y + 9, { t: 26, gras: i === 2, o: lisse(.3, .8, v) }); });
    const r = doux(entre(p, .76, .92)); g.fleche(x + 154, 216, x + 154, 318, { p: r, e: 4, courbe: -.42 }); petit(g, 'on peut', x + 134, 354, lisse(.86, .95, p)); petit(g, 'revenir', x + 134, 381, lisse(.86, .95, p)); }
}

const SCENES = [s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14];
export const outils = {
  titre: 'Nos cinq outils et le rôle de chacun', vivant: true,
  images: ['photo_alternariose', 'photo_ecran', 'ecran_reponse', 'deg_reference', 'deg_luminosite_0_4', 'deg_flou_2', 'deg_recadrage_0_6', 'aug_2', ...COUCHES.flatMap(([n]) => [0, 1, 2].map((i) => `carte_${n}_${i}`))],
  etapes: [
    { t: 0, phrase: 'Cinq outils sur une même tige : une photo entre, une réponse sort. Chacun a son rôle.' },
    { t: 8, phrase: 'Python est le langage du projet. Comme un chef d’orchestre, il dit qui travaille, et quand.' },
    { t: 9, phrase: 'Un programme se lit ligne par ligne. À chaque ligne, la photo avance d’une étape.' },
    { t: 7, phrase: 'NumPy est un tableur géant : pour lui, notre photo est un tableau de nombres.' },
    { t: 8, phrase: 'Un par un, c’est long. NumPy change tous les nombres avec une seule instruction.' },
    { t: 7, phrase: 'Multiplier par 0,4 rend la photo plus sombre. Chaque photo du projet devient un tel tableau.' },
    { t: 6, phrase: 'Pillow est une trousse à outils pour les photos : elle contient tout pour les préparer.' },
    { t: 9, phrase: 'Dans notre projet, Pillow prépare chaque photo, crée des variantes et abîme des images pour les tests.' },
    { t: 8, phrase: 'Un réseau est une pile de couches, comme des étages de calcul. Keras les assemble, TensorFlow calcule.' },
    { t: 9, phrase: 'Schéma : à chaque tour, les nombres du réseau sont un peu corrigés, et l’erreur baisse.' },
    { t: 7, phrase: 'Un vrai entraînement de MobileNetV3-Large : le score monte. Ici, seule la dernière couche apprend.' },
    { t: 8, phrase: 'LiteRT range le modèle dans un petit fichier, assez léger pour un téléphone.' },
    { t: 9, phrase: 'Sur Android, tout se passe dans le téléphone. L’écran est une vraie capture, avec une autre feuille.' },
    { t: 6, phrase: 'Cinq outils, un seul chemin : de la photo jusqu’à la réponse dans la poche.' },
    { t: 9, phrase: 'Autour, trois aides : Matplotlib dessine, Docker range tout dans une boîte, Git garde chaque version.' },
  ],
  dessiner(g, k, p) {
    SCENES[k](g, p); if (!k) return navigation(g, 0, 1, 1, nomSur(GRAND)); if (k === 1) return navigation(g, 1, p, 1 - doux(entre(p, 0, .20)), nomSur(GRAND)); if (k === 13) return navigation(g, 13, p, doux(entre(p, .10, .36)), nomSur(GRAND)); if (k === 14) return navigation(g, 14, p, 1 - doux(entre(p, 0, .20)), nomSur(GRAND)); navigation(g, k, p);
  },
};
