// Présentation : la navigation, le décor et les effets de Rosée, sur grand écran.
import { DIAPOS, PARTIES, ETATS, SOURCES } from './diapos.js';
import { ATELIERS } from './ateliers.js';
import { Atelier } from './atelier.js';
import { Dessin } from './dessin.js';
import { Scene } from './scene.js';
import { Goutte } from './goutte.js';
import { Nappe } from './nappe.js';
import { LUMIERES } from './heure.js';
import { MOTS } from './mots.js';
import { V } from './valeurs.js';
import { charger, adresse, photo } from './images.js';
import { suivre } from './horloge.js';
import { Ressort } from './ressorts.js';
import { html, poser, francais, icone, $, $$, borne, attendre } from './dom.js';

const racine = document.documentElement, corps = document.body, N = DIAPOS.length, q = new URLSearchParams(location.search);
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, plateau = $('#plateau'), toile = $('#toile'), bouton = $('#goutte'), voileEau = $('#nappe');
const E = { i: -1, courte: false, passe: 0, vers: 0, attend: null, depart: 0, ecran: null, tour: 0, etat: 'saine', tours: 0 };
/** Le temps prévu pour chaque diapositive, en secondes (d.duree, version de 10 minutes). Sans plan, rien ne s'affiche et rien ne change. */
const DUREES = DIAPOS.map((d) => d.duree || 0), FINS = DUREES.map((_, i) => DUREES.slice(0, i + 1).reduce((a, b) => a + b, 0)), PLAN = FINS[N - 1] > 0;
const css = (n) => getComputedStyle(racine).getPropertyValue(n).trim(), DOUX = css('--r-doux') || 'ease-out', VIF = css('--r-vif') || 'ease-out';
const PART = .74;                                       // la goutte occupe 74 % de son bouton
let scene = null, goutte = null, nappe = null;

// ---------------------------------------------------------------- construire la page

const sections = DIAPOS.map((d, i) => {
  const s = document.createElement('section'); s.className = 'diapo'; s.dataset.id = d.id; s.inert = true; s.setAttribute('aria-label', `${i + 1}. ${d.court}`); poser(s, d.texte); plateau.insertBefore(s, toile); return s;
});
const surDiapo = (id) => sections[DIAPOS.findIndex((d) => d.id === id)];
const pages = [], lecteurs = [];

function garnir() {
  for (const d of DIAPOS) if (d.genre === 'rosee') surDiapo(d.id).insertAdjacentHTML('afterbegin', `<div class="mot" aria-hidden="true">${MOTS[d.mot].texte}</div>`);
  surDiapo('titre').insertAdjacentHTML('beforeend', `<div class="logo"><img src="${adresse('logo_emsi')}" alt="EMSI"></div>`);
  const idee = surDiapo('idee'), auTelephone = surDiapo('application'), fin = surDiapo('conclusion'); idee.insertAdjacentHTML('beforeend', '<div class="ancre-feuille"><img class="plan" alt=""></div>');
  const etats = document.createElement('div'); etats.className = 'etats'; etats.setAttribute('role', 'group'); etats.setAttribute('aria-label', 'Les cinq états');
  poser(etats, ETATS.map(([cle, nom, signe]) => html`<button type="button" data-etat="${cle}" aria-pressed="false"><strong>${nom}</strong><span>${signe}</span></button>`)); idee.append(etats);
  const leg = document.createElement('p'); leg.className = 'legende'; leg.style.cssText = 'left:72rem;top:74.6rem'; leg.textContent = 'Feuille : image d’exemple.'; idee.append(leg);
  if (auTelephone) { const appli = document.createElement('div'); appli.className = 'telephones';
    poser(appli, [['a', 'ecran_reponse', 'Une réponse, avec sa confiance'], ['b', 'ecran_incertain', 'Un refus : image trop abîmée']].map(([c, im, t]) => html`<figure class="telephone ${c}"><div><img src="${adresse(im)}" alt=""></div><figcaption>${t}</figcaption></figure>`)); auTelephone.append(appli); }
  if (fin) { fin.insertAdjacentHTML('beforeend', '<div class="ancre-tomate"><img class="plan" alt=""></div><p class="legende" style="left:100rem;top:73rem">Tomate : image d’exemple.</p>'); $('.ancre-tomate img').src = adresse('stade_mure'); }
  for (const [c, im] of [['.avant-tige', 'avant_tige'], ['.avant-feuille', 'avant_feuille']]) $(c).src = adresse(im);
}

/** La page pâle d'une diapositive : une animation, un tableau de raisons, un curseur… Construite à la première visite. */
function page(i) {
  const d = DIAPOS[i]; if (!d.atelier && !d.page && d.genre !== 'compare') return null;
  if (pages[i]) return pages[i];
  const p = document.createElement('div'); p.className = 'page'; pages[i] = p; toile.append(p);
  if (d.atelier) {
    const boite = document.createElement('div'); boite.className = 'atelier'; p.append(boite); const def = ATELIERS[d.atelier];
    if (!def) { p.textContent = 'Animation à venir.'; return p; }
    const a = lecteurs[i] = new Atelier(boite, def); a.quand = () => { if (E.i === i) barre(); }; charger(def.images || []).then(() => { if (a.canvas.width > 10) a.dessiner(); });
  } else if (d.genre === 'compare') comparer(p); else poser(p, d.page);
  return p;
}
const lecteur = () => lecteurs[E.i] || null;

// ---------------------------------------------------------------- avant / après

const EPREUVES = [
  ['flou', 'Flou', 'rayon', [[.5, '0,5'], [1, '1'], [2, '2'], [3, '3']]],
  ['bruit', 'Bruit', 'force', [[5, '5'], [10, '10'], [15, '15'], [20, '20'], [30, '30']]],
  ['luminosite', 'Lumière', 'multipliée par', [[.4, '0,4'], [.6, '0,6'], [.8, '0,8'], [1.2, '1,2'], [1.4, '1,4'], [1.6, '1,6']]],
  ['contraste', 'Contraste', 'multiplié par', [[.35, '0,35'], [.5, '0,5'], [.75, '0,75'], [1.25, '1,25'], [1.5, '1,5']]],
  ['jpeg', 'JPEG', 'qualité', [[75, '75'], [50, '50'], [30, '30'], [20, '20'], [10, '10']]],
  ['recadrage', 'Recadrage', 'côté gardé', [[.9, '90 %'], [.75, '75 %'], [.6, '60 %'], [.5, '50 %']]],
];
const DEPART = { flou: 3, bruit: 4, luminosite: 0, contraste: 0, jpeg: 4, recadrage: 3 };
const C = { quoi: 'bruit', rang: 4, x: new Ressort('doux', 100, .05), prec: 0, boite: null, tenu: false };
const nomClasse = (c) => V.classes.find((k) => k.cle === c).nom, pourCent = (v) => `${(Math.min(v, v < 1 ? .999 : 1) * 100).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

function comparer(p) {
  poser(p, html`<div class="compare"><div class="curseur" role="slider" tabindex="0" aria-label="Comparer avant et après" aria-valuemin="0" aria-valuemax="100"><img alt="Photo d’origine" draggable="false" src="${adresse('deg_reference')}"><img class="apres" alt="Photo abîmée" draggable="false"><span class="coin a">Avant</span><span class="coin b">Après</span><i class="curseur-fil"></i><i class="curseur-goutte">${icone('curseur')}</i></div>
    <div class="verdicts"><div class="verdict" data-v="avant"></div><div class="verdict" data-v="apres" aria-live="polite"></div></div></div>`);
  C.boite = $('.curseur', p); const s = surDiapo('avantapres'); poser($('.effets', s), EPREUVES.map(([k, n]) => html`<button type="button" data-epreuve="${k}">${n}</button>`));
  verdict($('[data-v="avant"]', p), 'La photo d’origine', V.degradations.reference); ecrireEpreuve();
  const lieu = (e) => { const r = C.boite.getBoundingClientRect(); return borne((e.clientX - r.left) / r.width * 100, 0, 100); };
  C.boite.addEventListener('dragstart', (e) => e.preventDefault());                              // sinon le navigateur croit que l'on emporte l'image, et il arrête le geste
  C.boite.addEventListener('pointerdown', (e) => { clearTimeout(T.t); T.fait = true; barre(); C.boite.setPointerCapture(e.pointerId); C.tenu = true; C.boite.classList.add('tenu'); C.x.viser(lieu(e), { nom: 'ferme' }); suivre(C); });
  C.boite.addEventListener('pointermove', (e) => { if (C.tenu) { C.x.tenir(lieu(e)); placerCurseur(); } });
  for (const n of ['pointerup', 'pointercancel']) C.boite.addEventListener(n, () => { C.tenu = false; C.boite.classList.remove('tenu'); });
}
function placerCurseur() { C.boite.style.setProperty('--x', `${C.x.x.toFixed(2)}%`); C.boite.setAttribute('aria-valuenow', Math.round(C.x.x)); }
C.pas = (ms) => { const dt = C.prec ? Math.min(.05, (ms - C.prec) / 1000) : .016; C.prec = ms; const v = C.x.avancer(dt); placerCurseur(); if (!v) C.prec = 0; return v ? 'vite' : false; };
function glisser(vers, nom = 'doux') { if (!C.boite) return; C.x.viser(borne(vers, 0, 100), { nom }); suivre(C); }
function verdict(el, titre, r) {
  const juste = r.classe === 'alternariose'; el.classList.toggle('faux', !juste);
  if (!el.firstChild) poser(el, html`<h3></h3><strong></strong><div class="tube"><i></i></div><p></p>`);
  $('h3', el).textContent = francais(titre); $('strong', el).textContent = nomClasse(r.classe); $('.tube i', el).style.width = `${r.confiance * 100}%`;
  $('p', el).textContent = francais(`${pourCent(r.confiance)} de confiance. ${juste ? 'Bonne réponse.' : 'Mauvaise réponse : c’est une alternariose.'}`);
}
function ecrireEpreuve() {
  const [cle, nom, mesure, forces] = EPREUVES.find((e) => e[0] === C.quoi), [val, dit] = forces[C.rang], s = surDiapo('avantapres'), n = `${cle}_${val}`;
  for (const b of $$('[data-epreuve]', s)) b.setAttribute('aria-pressed', b.dataset.epreuve === cle);
  poser($('.niveaux', s), html`<span>${mesure.charAt(0).toUpperCase()}${mesure.slice(1)}</span>${forces.map(([, t], i) => html`<button type="button" data-force="${i}" aria-pressed="${i === C.rang ? 'true' : 'false'}">${t}</button>`)}`);
  $('.apres', C.boite).src = adresse(`deg_${n.replace('.', '_')}`); verdict($('[data-v="apres"]', toile), `${nom}, ${mesure} ${dit}`, V.degradations[n]);
}

/** La visite des épreuves (d.tour, version de 10 minutes) : une pression la lance, sans souris. Toucher un bouton ou la goutte l'arrête. */
const T = { t: 0, fait: false };
function visiter(k = 0) {
  const { tour } = DIAPOS[E.i]; clearTimeout(T.t); T.fait = true; [C.quoi, C.rang] = tour[k]; ecrireEpreuve(); glisser(k === tour.length - 1 ? 50 : k % 2 ? 74 : 26); barre();
  if (k < tour.length - 1) T.t = setTimeout(() => { if (DIAPOS[E.i].tour) visiter(k + 1); }, 3200);
}
const aVisiter = () => E.i >= 0 && DIAPOS[E.i].tour && !T.fait;

// ---------------------------------------------------------------- le décor : la serre recule, les feuilles proches avancent

const decor = {
  x: 0, y: 0, v: 0, cx: 0, cy: 0, cv: 0, prec: 0,
  viser(x, y) { if (calme) return; this.cx = x; this.cy = y; if (scene) scene.incliner(x, y); if (goutte) { goutte.incl.x = x; goutte.incl.y = y; } suivre(this); },
  pas(ms) {
    const dt = this.prec ? Math.min(.05, (ms - this.prec) / 1000) : .016; this.prec = ms; const k = 1 - Math.exp(-4.2 * dt), l = 1 - Math.exp(-3 * dt);
    this.x += (this.cx - this.x) * k; this.y += (this.cy - this.y) * k; this.v += (this.cv - this.v) * l; this.peindre();
    if (Math.abs(this.cx - this.x) + Math.abs(this.cy - this.y) + Math.abs(this.cv - this.v) * 4 > .002) return 'vite'; this.prec = 0; return false;
  },
  peindre() {
    const { x, y, v } = this; $('.serres').style.transform = `translate3d(${(-x * 1 - (v - .5) * 4.6).toFixed(3)}%, ${(-y * .8).toFixed(3)}%, 0)`;
    $('.avant-tige').style.transform = `translate3d(${(-x * 2.2 - v * 9).toFixed(3)}rem, ${(-y * 1.4 + Math.sin(v * 9) * 3).toFixed(3)}rem, 0) rotate(${(x * .5 - v * 5).toFixed(3)}deg)`;
    $('.avant-feuille').style.transform = `translate3d(${(-x * 3 + 4 - v * 10).toFixed(3)}rem, ${(-y * 1.8 - Math.sin(v * 11) * 3).toFixed(3)}rem, 0) rotate(${(-x * .7 + v * 7).toFixed(3)}deg)`;
    if (E.i >= 0 && DIAPOS[E.i].id === 'application') { const [a, b] = $$('.telephone > div'); a.style.transform = `rotateY(${(13 + x * 7).toFixed(2)}deg) rotateX(${(2 - y * 5).toFixed(2)}deg)`; b.style.transform = `translate3d(0, 0, 3rem) rotateY(${(-9 + x * 7).toFixed(2)}deg) rotateX(${(2 - y * 5).toFixed(2)}deg)`; }
  },
};

/** La serre de cette heure, comme elle sera derrière la diapositive : c'est ce qu'on voit au fond de la goutte qui s'ouvre. */
function vueSerre(heure, rosee) {
  const c = vueSerre.c || (vueSerre.c = document.createElement('canvas')), L = c.width = 1280, H = c.height = Math.round(1280 * innerHeight / innerWidth), g = c.getContext('2d'), im = photo(rosee ? 'limbe' : `serre_${heure}`); g.fillStyle = '#0b2618'; g.fillRect(0, 0, L, H); if (!im) return c;
  const w = L * 1.18, h = H * 1.10, e = Math.max(w / im.width, h / im.height); g.save(); if (heure === 'aube' && !rosee) { g.translate(L, 0); g.scale(-1, 1); } g.drawImage(im, L / 2 - im.width * e / 2, H / 2 - im.height * e / 2, im.width * e, im.height * e); g.restore();
  const v = g.createLinearGradient(0, 0, 0, H); for (const [t, a] of [[0, .30], [.3, .02], [.58, .06], [1, .72]]) v.addColorStop(t, `rgba(4,19,11,${a})`); g.fillStyle = v; g.fillRect(0, 0, L, H);
  const u = g.createLinearGradient(0, 0, L, 0); for (const [t, a] of [[0, .88], [.32, .76], [.54, .20], [.70, 0]]) u.addColorStop(t, `rgba(4,19,11,${a})`); g.fillStyle = u; g.fillRect(0, 0, L, H); return c;
}

function eclairer(heure) {
  racine.dataset.heure = heure; const l = LUMIERES[heure]; if (goutte) { goutte.teintes = l; goutte.reveiller(); } if (scene) { scene.teinte = l.teinte; scene.perles.teintes = l; scene.reveiller(); }
}

// ---------------------------------------------------------------- la scène 3D de chaque diapositive

function mettreEnScene(d, net, eau) {
  clearTimeout(E.tour); if (!scene) { if (d.genre === 'idee') { montrerEtat('saine', false); E.tour = setTimeout(suiteEtats, calme ? 1e8 : 2600); } return; } const s = surDiapo(d.id);
  if (d.genre === 'rosee') { scene.perles.choisir(d.mot); scene.rosee(1); placerMot(); } else { scene.rosee(0); if (net) scene.perles.op = 0; else if (eau) scene.perles.op = Math.min(scene.perles.op, .0035); }   // la goutte a déjà montré la serre : le limbe ne revient pas
  if (d.genre === 'idee') { scene.choregraphie = balancer; feuille(true); montrerEtat('saine'); E.tour = setTimeout(suiteEtats, calme ? 1e8 : 2600); } else scene.viser('feuille', { op: 0 }, { op: 7 });
  if (d.genre === 'conclusion') { scene.chargerTomate().then(() => { if (E.i >= 0 && DIAPOS[E.i].genre === 'conclusion') { const l = scene.sur($('.ancre-tomate', s), .5); scene.fixer('tomate', { ...l, mur: .04, rx: .42, ry: 0, rz: -.12, op: 0 }); scene.viser('tomate', { ...l, op: 1, mur: 1 }, { mur: .42, op: 3 }); scene.choregraphie = tournerTomate; } }).catch(() => {}); } else scene.viser('tomate', { op: 0 }, { op: 7 });
}
function placerMot() {
  const d = DIAPOS[E.i]; if (!scene || !d || d.genre !== 'rosee') return; const r = $('.mot', sections[E.i]).getBoundingClientRect(), M = MOTS[d.mot], k = scene.k, l = Math.min(r.width * .96, r.height / ((M.rapport - 2 * M.marge) / (1 - 2 * M.marge))), h = l * (M.rapport - 2 * M.marge) / (1 - 2 * M.marge);
  const t = $('.rosee-page', sections[E.i]), zone = [...t.children].map((x) => x.getBoundingClientRect()); scene.perles.texte = [Math.min(...zone.map((z) => z.left)) / k - 6, zone[0].top / k - 4, Math.max(...zone.map((z) => z.right)) / k + 6, zone[zone.length - 1].bottom / k + 4];
  scene.perles.placerMot((r.left + (r.width - l) / 2) / k, (r.top + (r.height - h) / 2) / k, l / k); scene.reveiller();
}
const angles = { rx: .12, ry: -.32, rz: -.12 };
function feuille(neuve) { const l = scene.sur($('.ancre-feuille'), .94); if (neuve) scene.fixer('feuille', { ...l, e: l.e * .8, y: l.y - .1, ...angles, ry: angles.ry - 1.2, op: 0, rosee: .7 }); scene.viser('feuille', { ...l, op: 1, rosee: .7, ry: angles.ry + E.tours * Math.PI * 2 }, { op: 3.4, ry: 3.2, e: 3.6, y: 4 }); }
function balancer(s) { const t = s.t, c = s.cibles.feuille; if (c.op < .5) return; c.rx = angles.rx + Math.sin(t * .5) * .05; c.ry = angles.ry + E.tours * Math.PI * 2 + Math.sin(t * .37) * .16; c.rz = angles.rz + Math.sin(t * .27) * .04; }
function tournerTomate(s) { const c = s.cibles.tomate; if (c.op > .5) c.ry = s.t * .34; }
function montrerEtat(cle, tour = true) {
  E.etat = cle; for (const b of $$('[data-etat]')) b.setAttribute('aria-pressed', b.dataset.etat === cle); $('.ancre-feuille img').src = adresse(`dessus_${cle}`);
  if (scene && scene.pret) { scene.maladie(cle); if (tour) { E.tours++; feuille(false); } }
}
function suiteEtats() { const n = ETATS.map((e) => e[0]), k = n.indexOf(E.etat); montrerEtat(n[(k + 1) % n.length]); E.tour = setTimeout(suiteEtats, 3400); }

// ---------------------------------------------------------------- changer de diapositive

const chapitre = (d) => `${d.partie}/${d.groupe || ''}`;
const visible = (i) => !(E.courte && DIAPOS[i].longue);
function voisine(i, sens) { for (let k = i + sens; k >= 0 && k < N; k += sens) if (visible(k)) return k; return -1; }

function blocs(s) { return $$('.texte > :not(.questions):not(.gouttes), .questions > div, .gouttes > li, .rosee-page > *, .etats > button, .telephone, .legende, .logo', s); }
function entrer(s, sens, retard) { if (calme) return; blocs(s).forEach((b, k) => b.animate([{ opacity: 0, translate: `${sens * 5}rem 0` }, { opacity: 1, translate: '0 0' }], { duration: 640, delay: retard + Math.min(k, 9) * 52, easing: DOUX, fill: 'backwards' })); }
function sortir(s, sens) { if (calme) return Promise.resolve(); return s.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: `${sens * -4}rem 0` }], { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished.catch(() => {}); }

/** Pose la diapositive i. `net` : sans aucun mouvement. `eau` : la goutte couvre l'écran, l'ancienne disparaît dessous. */
function installer(i, { net = false, eau = false, pose = null } = {}) {
  const avant = E.i, d = DIAPOS[i], s = sections[i], v = sections[avant], sens = i >= avant ? 1 : -1; E.i = i; if (avant >= 0 && lecteurs[avant]) lecteurs[avant].voir(false);
  for (const x of sections) if (x !== s && x !== v) x.classList.remove('la', 'part');
  if (v && v !== s) { v.inert = true; v.classList.remove('la'); if (net || eau || calme) v.classList.remove('part'); else { v.classList.add('part'); sortir(v, sens).then(() => { v.classList.remove('part'); v.getAnimations().forEach((a) => a.cancel()); }); } }
  s.classList.remove('part'); s.getAnimations().forEach((a) => a.cancel()); s.classList.add('la'); s.inert = false; if (!net) entrer(s, sens, eau ? 120 : 130);
  corps.dataset.decor = d.genre === 'rosee' ? 'rosee' : 'serre'; racine.classList.toggle('net', net || eau); eclairer(d.heure); if (net || eau) requestAnimationFrame(() => requestAnimationFrame(() => racine.classList.remove('net')));
  const p = page(i); for (const x of pages) if (x) x.classList.toggle('la', x === p); if (net) toile.style.transition = 'none'; toile.classList.toggle('ouverte', Boolean(p)); if (net) { void toile.offsetWidth; toile.style.transition = ''; }
  const a = lecteur(); if (a) { if (sens > 0 || net) a.revenir(); a.voir(true); if (pose) a.montrer(...pose); }
  clearTimeout(T.t); if (d.tour && sens > 0) { T.fait = false; [C.quoi, C.rang] = d.tour[0]; ecrireEpreuve(); }
  if (d.genre === 'compare') { if (net) { C.x.tenir(50); placerCurseur(); } else { C.x.tenir(100); placerCurseur(); setTimeout(() => { if (E.i === i && !C.tenu) glisser(50); }, 620); } }
  decor.cv = i / (N - 1); if (net || calme) { decor.v = decor.cv; decor.peindre(); } else suivre(decor);
  mettreEnScene(d, net, eau); barre(); ecrireNotes(); preparerSuite(i);
  try { history.replaceState(null, '', `#${i + 1}`); } catch { /* le numéro dans l'adresse n'est qu'un confort */ }
  if (PLAN && !i) E.depart = 0; if (!E.depart && i > 0) E.depart = Date.now() - FINS[i - 1] * 1000; allure();
}
/** Les images et les pages des deux suivantes, quand rien ne presse. */
function preparerSuite(i) { clearTimeout(preparerSuite.t); preparerSuite.t = setTimeout(() => { for (const k of [i + 1, i + 2, i - 1]) if (DIAPOS[k]) { const f = ATELIERS[DIAPOS[k].atelier]; if (f) charger(f.images || []); if (k === i + 1) page(k); } charger(['serre_aube', 'serre_jour', 'serre_dore', 'serre_nuit']); }, 700); }

const lieuGoutte = () => { const r = bouton.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 * PART }; };
async function aller(i, options = {}) {
  if (i < 0 || i >= N) return; if (E.passe) { E.attend = i === E.vers ? null : i; return; } if (i === E.i) return;
  const d = DIAPOS[E.i], n = DIAPOS[i], eau = !options.net && !calme && !document.hidden && d && i > E.i && chapitre(d) !== chapitre(n) && nappe && nappe.pret;
  if (!eau) { installer(i, options); return; }
  E.passe = 1; E.vers = i; clearTimeout(E.tour);
  if (d.genre === 'rosee' && scene && scene.perles.pret && scene.perles.op > .5) {                    // toute la rosée se rassemble dans la goutte
    const l = lieuGoutte(), k = scene.k; scene.perles.voile = [.50, .20]; for (const b of blocs(sections[E.i])) b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
    await Promise.race([scene.perles.rassembler(l.x / k, l.y / k, l.r / k * .9), attendre(1150)]);
  }
  await new Promise((fini) => {
    nappe.teintes = { uCoeur: [.078, .251, .165], uNuit: [.024, .09, .055] }; const de = lieuGoutte();
    if (!nappe.partir(1, de, { x: innerWidth / 2, y: innerHeight / 2 }, fini)) { fini(); return; }
    nappe.habiller(goutte && goutte.immobile(), PART); if (nappe.montrer(vueSerre(n.heure))) { nappe.couvrir(1280, vueSerre.c.height); nappe.voit = true; } nappe.pas(performance.now()); voileEau.classList.remove('part'); voileEau.classList.add('vue'); corps.classList.add('ouvre');
    suivre({ pas: (ms) => (nappe.pas(ms) ? 'vite' : false) }); setTimeout(fini, 1500);                // si l'écran s'est endormi, on arrive quand même
  });
  for (const b of blocs(sections[E.i])) b.getAnimations().forEach((a) => a.cancel());
  installer(i, { ...options, eau: true }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  voileEau.classList.add('part'); voileEau.classList.remove('vue'); corps.classList.remove('ouvre'); if (goutte) goutte.heurter(.5);
  setTimeout(() => { if (!E.passe) { nappe.ranger(); voileEau.classList.remove('part'); } }, 420);
  E.passe = 0; if (E.attend !== null) { const k = E.attend; E.attend = null; aller(k); }
}
/** La touche suite : d'abord l'animation, ensuite la diapositive. Une simple télécommande suffit. */
function suite() {
  if (E.passe) return;                                                                            // la goutte s'ouvre : une pression de trop ne saute pas de diapositive
  const a = lecteur(); if (a && !a.commence) { a.lecture(); return; } if (aVisiter()) { visiter(); return; }
  const k = voisine(E.i, 1); if (k < 0) { if (goutte) goutte.heurter(.7); return; } aller(k);
}
function retour() { const k = voisine(E.passe ? E.vers : E.i, -1); if (k >= 0) aller(k); }

// ---------------------------------------------------------------- la barre, les tiroirs, les notes

const dansBarre = (n) => $(`#barre [data-va="${n}"]`);
function garnirBarre() { poser(dansBarre('retour'), html`${icone('retour')}Précédent`); poser(dansBarre('sommaire'), html`${icone('sommaire')}<span></span>`); poser(dansBarre('notes'), html`${icone('notes')}Notes`); pleinEcran(); }
function pleinEcran() { const o = Boolean(document.fullscreenElement); poser(dansBarre('plein'), html`${icone(o ? 'reduire' : 'plein')}${o ? 'Réduire' : 'Plein écran'}`); }
function barre() {
  const d = DIAPOS[E.i], a = lecteur(), lance = (a && !a.commence) || aVisiter(), nom = lance ? 'lecture' : 'suite'; const vues = DIAPOS.map((_, i) => i).filter(visible), rang = vues.indexOf(E.i), [no, de] = rang < 0 ? [E.i + 1, N] : [rang + 1, vues.length]; poser($('span', dansBarre('sommaire')), html`<b>${no}</b> / ${de}`); dansBarre('sommaire').setAttribute('aria-label', `Sommaire. Diapositive ${no} sur ${de} : ${d.court}`);
  dansBarre('retour').disabled = voisine(E.i, -1) < 0; $('#avance').style.transform = `scaleX(${((E.i + 1) / N).toFixed(4)})`;
  if (bouton.dataset.icone !== nom) { bouton.dataset.icone = nom; poser($('span', bouton), icone(nom)); $('span', bouton).animate([{ scale: .6, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 420, easing: VIF }); marquerIcone(nom); }
  bouton.setAttribute('aria-label', lance ? 'Lancer l’animation' : 'Diapositive suivante');
}
/** L'icône de la goutte, dessinée une fois pour l'effet d'ouverture. */
function marquerIcone() {
  if (!nappe) return; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = bouton.offsetWidth || 190, t = parseFloat(css('font-size')) * 4.4 / (r * PART) * 256; g.translate(128 - t / 2, 128 - t / 2); g.scale(t / 24, t / 24); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round';
  for (const x of $$('path', bouton)) { const p2 = new Path2D(x.getAttribute('d')); if (x.classList.contains('plein')) g.fill(p2); g.stroke(p2); } nappe.marquer(c);
}

const montre = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`, ecoule = () => (E.depart ? Math.max(0, (Date.now() - E.depart) / 1000) : 0), chrono = () => montre(ecoule());
/** Le temps en clair : « 45 secondes », « 1 min 40 ». */
const enClair = (s) => (s < 60 ? `${Math.round(s)} secondes` : `${Math.floor(s / 60)} min${Math.round(s % 60) ? ` ${String(Math.round(s % 60)).padStart(2, '0')}` : ''}`);
const enRetard = () => PLAN && E.i > 0 && E.i < N - 1 && ecoule() > FINS[E.i] + 4;
/** Un repère discret pour la personne qui parle : la ligne d'eau de la barre est verte à l'heure, jaune en retard. */
function allure() { if (PLAN) $('#barre').classList.toggle('en-retard', enRetard()); }
const lireTemps = (d, i) => (PLAN ? html`<p class="temps">${enClair(d.duree)}. ${i < N - 1 ? `Passez à la suite vers ${enClair(FINS[i])}.` : `Fin prévue : ${enClair(FINS[i])}.`}</p>` : '');
/** Sous les notes : des réponses courtes, prêtes si le jury pose la question. */
const siOnDemande = (d) => (d.si ? html`<div class="si"><h3>Si on vous demande</h3>${d.si.map(([q, r]) => html`<p><b>${q}</b> ${r}</p>`)}</div>` : '');
function ecrireNotes() {
  const d = DIAPOS[E.i], n = DIAPOS[voisine(E.i, 1)], corpsNotes = html`<h2>${E.i + 1}. ${d.court}</h2>${lireTemps(d, E.i)}${d.notes.map((t) => html`<p>${t}</p>`)}${siOnDemande(d)}<p class="petit">${d.atelier || d.tour ? 'Une première pression lance l’animation, la suivante change de diapositive. ' : ''}${n ? `Ensuite : ${/^(ReLU|Grad)/.test(n.court) ? n.court : n.court.charAt(0).toLowerCase() + n.court.slice(1)}.` : 'C’est la dernière diapositive.'}</p>`;
  poser($('#notes'), corpsNotes); $('#notes').scrollTop = 0;
  if (E.ecran && !E.ecran.closed) { const w = E.ecran.document.getElementById('texte'); if (w) { poser(w, corpsNotes); w.scrollTop = 0; } dater(); }
}
function notes(oui = $('#notes').hidden) { $('#notes').hidden = !oui; corps.classList.toggle('avec-notes', oui); dansBarre('notes').setAttribute('aria-pressed', oui); if (oui && !calme) $('#notes').animate([{ opacity: 0, translate: '-3rem 0' }, { opacity: 1, translate: '0 0' }], { duration: 380, easing: DOUX }); }
/** Dans la fenêtre des notes : le temps passé, et l'heure à laquelle il faut passer à la suite. */
function dater() { const D = E.ecran.document, c = D.getElementById('chrono'), p = D.getElementById('prevu'); if (!c) return; c.textContent = chrono(); if (PLAN) { c.style.color = enRetard() ? '#f6c945' : ''; p.textContent = E.i < N - 1 ? `Passez à la suite vers ${montre(FINS[E.i])}` : `Fin prévue : ${montre(FINS[N - 1])}`; } }
/** Les notes dans une seconde fenêtre, à garder sur l'écran de l'ordinateur pendant que la salle voit les diapositives. */
function orateur() {
  if (E.ecran && !E.ecran.closed) { E.ecran.focus(); return; } const w = window.open('', 'notes_orales', 'width=980,height=760'); if (!w) { annoncer('Le navigateur a bloqué la fenêtre des notes. Autorisez-la, puis appuyez encore sur P.'); return; }
  E.ecran = w; const D = w.document; D.title = 'Notes orales'; D.head.innerHTML = `<style>${$$('style')[0].textContent.match(/@font-face \{[^}]*\}/g).join('\n')} body{margin:0;background:#06170e;color:#f1f8f3;font:400 27px/1.5 "Instrument Sans",system-ui,sans-serif;display:grid;grid-template-rows:auto 1fr;height:100vh} header{display:flex;justify-content:space-between;align-items:center;padding:18px 34px;background:#0d2a1b;font-size:24px} #chrono{font-weight:700;font-size:40px;font-variant-numeric:tabular-nums} button{font:700 20px "Instrument Sans",sans-serif;padding:12px 22px;border:0;border-radius:26px;background:#f4faf5;color:#0c2216;cursor:pointer} #texte{overflow:auto;padding:26px 34px 40px} h2{font-size:34px;margin:0 0 14px;letter-spacing:-.02em} p{margin:0 0 18px} .petit{font-size:21px;color:#b9d3c2} .si{margin:26px 0;padding:18px 24px 6px;border-radius:24px;background:#0d2a1b;font-size:23px} .si h3{margin:0 0 10px;font-size:23px;color:#f6c945} .si p{margin:0 0 12px}</style>`;
  D.body.innerHTML = '<header><span id="chrono">00:00</span><span id="prevu">Flèche droite : suite. Flèche gauche : retour.</span><button type="button">Remettre à zéro</button></header><main id="texte"></main>'; D.querySelector('button').addEventListener('click', (e) => { E.depart = Date.now(); allure(); dater(); e.currentTarget.blur(); });
  w.addEventListener('keydown', clavier); ecrireNotes(); clearInterval(orateur.t); orateur.t = setInterval(() => { if (w.closed) clearInterval(orateur.t); else dater(); }, 500);
}

let ouvreur = null;
function ouvrirTiroir(quoi) {
  const t = $('#tiroir'), tete = (h) => html`<header><h2>${h}</h2>${quoi === 'sommaire' ? html`${DIAPOS.some((d) => d.longue) ? html`<button type="button" class="interrupteur" role="switch" aria-checked="${E.courte ? 'true' : 'false'}" data-courte>Version courte<i></i></button>` : ''}<button type="button" class="bouton-clair" data-va="aide">${icone('clavier')}Touches</button>` : quoi === 'aide' ? html`<button type="button" class="bouton-clair" data-va="sommaire">${icone('sommaire')}Sommaire</button>` : ''}<button type="button" class="rond" data-ferme aria-label="Fermer">${icone('fermer')}</button></header>`;
  if (quoi === 'sommaire') poser(t, html`${tete('Sommaire')}<ol class="parties">${PARTIES.map((nom, p) => { const l = DIAPOS.map((d, i) => [d, i]).filter(([d]) => d.partie === p), g = [...new Set(l.map(([d]) => d.groupe || ''))]; return html`<li>${g.map((nomGroupe, k) => html`<div>${k ? '' : html`<h3>${nom}</h3>`}${nomGroupe ? html`<h4>${nomGroupe}</h4>` : ''}${l.filter(([d]) => (d.groupe || '') === nomGroupe).map(([d, i]) => html`<button type="button" data-diapo="${i}"><i>${i + 1}</i>${d.court}</button>`)}</div>`)}</li>`; })}</ol>`);
  if (quoi === 'sources') poser(t, html`${tete('Sources et crédits')}<div class="colonnes">${SOURCES.map(([h, l]) => html`<section><h3>${h}</h3><ul>${l.map((x) => html`<li>${x}</li>`)}</ul></section>`)}</div>`);
  if (quoi === 'aide') poser(t, html`${tete('Les touches')}<div class="colonnes"><div class="touches">${[['→  ou  Page ↓', 'Lancer l’animation, puis diapositive suivante'], ['←  ou  Page ↑', 'Diapositive précédente'], ['Espace', 'Lecture ou pause de l’animation'], ['↓  et  ↑', 'Étape suivante, étape précédente'], ['R', 'Rejouer l’animation']].map(([k, x]) => html`<kbd>${k}</kbd><span>${x}</span>`)}</div><div class="touches">${[['F', 'Plein écran'], ['N', 'Notes orales sur l’écran'], ['P', 'Notes dans une autre fenêtre, avec un chronomètre'], ['S', 'Sommaire'], ['Début  et  Fin', 'Première et dernière diapositive']].map(([k, x]) => html`<kbd>${k}</kbd><span>${x}</span>`)}</div></div>`);
  for (const b of $$('[data-diapo]', t)) { const d = DIAPOS[+b.dataset.diapo]; if (+b.dataset.diapo === E.i) b.setAttribute('aria-current', 'page'); if (d.longue) b.dataset.longue = ''; }
  t.setAttribute('aria-label', quoi === 'sommaire' ? 'Sommaire' : quoi === 'aide' ? 'Aide' : 'Sources et crédits'); t.dataset.quoi = quoi; if (!corps.classList.contains('tiroir-ouvert')) ouvreur = document.activeElement; t.inert = false; corps.classList.add('tiroir-ouvert'); dansBarre('sommaire').setAttribute('aria-expanded', quoi === 'sommaire'); t.scrollTop = 0; ($('[aria-current]', t) || $('[data-ferme]', t)).focus({ preventScroll: true });
}
function fermerTiroir() { if (!corps.classList.contains('tiroir-ouvert')) return false; corps.classList.remove('tiroir-ouvert'); $('#tiroir').inert = true; dansBarre('sommaire').setAttribute('aria-expanded', 'false'); if (ouvreur && ouvreur !== corps && ouvreur.focus) ouvreur.focus({ preventScroll: true }); if (document.activeElement) document.activeElement.blur(); return true; }
function annoncer(t) { const a = $('#annonce'); a.textContent = francais(t); a.classList.add('vu'); clearTimeout(annoncer.t); annoncer.t = setTimeout(() => a.classList.remove('vu'), 4200); }
function grandEcran() { if (document.fullscreenElement) document.exitFullscreen(); else if (racine.requestFullscreen) racine.requestFullscreen().catch(() => annoncer('Le plein écran est refusé ici. Essayez la touche F11.')); else annoncer('Le plein écran est refusé ici. Essayez la touche F11.'); }

const VA = { suite, retour, sommaire: () => { if ($('#tiroir').dataset.quoi === 'sommaire' && fermerTiroir()) return; ouvrirTiroir('sommaire'); }, notes: () => notes(), plein: grandEcran, sources: () => ouvrirTiroir('sources'), aide: () => ouvrirTiroir('aide') };

// ---------------------------------------------------------------- les entrées : souris, clavier, télécommande, doigt

function clavier(e) {
  if (!window.__pret || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.key, a = lecteur(), cible = e.target && e.target.closest ? e.target.closest('button, [role="slider"]') : null, ouvert = corps.classList.contains('tiroir-ouvert');
  if (ouvert) { if (t === 'Escape' || t === 's' || t === 'S') { e.preventDefault(); fermerTiroir(); } else if (t === 'Tab') garderDedans(e); else if (/^Arrow/.test(t)) { const l = $$('[data-diapo]', $('#tiroir')), k = l.indexOf(document.activeElement); if (l.length) { e.preventDefault(); l[borne(k + (t === 'ArrowDown' || t === 'ArrowRight' ? 1 : -1), 0, l.length - 1)].focus(); } } else if ((t === 'Enter' || t === ' ') && e.view !== window) { e.preventDefault(); const b = document.activeElement; if (b && b.closest('#tiroir')) b.click(); } return; }
  if ((t === ' ' || t === 'Enter') && cible && cible.tagName === 'BUTTON') return;
  const compare = DIAPOS[E.i].genre === 'compare', fait = {
    ArrowRight: suite, PageDown: suite, Enter: suite, ArrowLeft: retour, PageUp: retour, Backspace: retour, Home: () => aller(0), End: () => aller(N - 1),
    ' ': () => { if (a) a.bascule(); else suite(); }, ArrowDown: () => { if (compare) glisser(C.x.cible + 10, 'ferme'); else if (a) a.suivante(); }, ArrowUp: () => { if (compare) glisser(C.x.cible - 10, 'ferme'); else if (a) a.precedente(); },
    r: () => a && a.rejouer(), f: grandEcran, n: () => notes(), p: orateur, s: () => ouvrirTiroir('sommaire'), '?': () => ouvrirTiroir('aide'), h: () => ouvrirTiroir('aide'), Escape: () => { if (!$('#notes').hidden) notes(false); },
  }[t.length === 1 ? t.toLowerCase() : t];
  if (!fait) return; e.preventDefault(); if (e.repeat && !/^Arrow(Up|Down)$/.test(t)) return; fait();
}
function garderDedans(e) { const l = $$('button', $('#tiroir')), k = l.indexOf(document.activeElement); if (!l.length) return; if (e.shiftKey && k <= 0) { e.preventDefault(); l[l.length - 1].focus(); } else if (!e.shiftKey && k === l.length - 1) { e.preventDefault(); l[0].focus(); } }

function brancher() {
  addEventListener('keydown', clavier); addEventListener('resize', () => { if (scene) scene.dimensionner(); if (goutte) goutte.dimensionner(); marquerIcone(); const d = DIAPOS[E.i]; if (!d || !scene) return; placerMot(); if (d.genre === 'idee') feuille(false); if (d.genre === 'conclusion') scene.viser('tomate', scene.sur($('.ancre-tomate'), .5)); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, [data-ferme]'); if (!b) return;
    if (b.dataset.ferme !== undefined) { fermerTiroir(); return; }
    if (b.dataset.va) { b.blur(); VA[b.dataset.va](); } else if (b.dataset.diapo) { fermerTiroir(); aller(+b.dataset.diapo); } else if (b.dataset.etat) { clearTimeout(E.tour); if (b.dataset.etat !== E.etat) montrerEtat(b.dataset.etat); b.blur(); }
    else if (b.dataset.epreuve) { clearTimeout(T.t); T.fait = true; barre(); C.quoi = b.dataset.epreuve; C.rang = DEPART[C.quoi]; ecrireEpreuve(); b.blur(); } else if (b.dataset.force) { clearTimeout(T.t); T.fait = true; barre(); C.rang = +b.dataset.force; ecrireEpreuve(); }
    else if (b.dataset.courte !== undefined) { E.courte = !E.courte; b.setAttribute('aria-checked', E.courte); racine.classList.toggle('courte', E.courte); barre(); annoncer(E.courte ? `Version courte : ${DIAPOS.filter((d) => !d.longue).length} diapositives.` : `Version complète : ${N} diapositives.`); }
  });
  let repos = 0; addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') decor.viser(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); racine.classList.remove('sans-souris'); clearTimeout(repos); repos = setTimeout(() => { if (document.fullscreenElement) racine.classList.add('sans-souris'); }, 2800); }, { passive: true });
  const dansEau = (f) => (e) => { if (!scene || E.i < 0 || DIAPOS[E.i].genre !== 'rosee' || E.passe) return; f(e.clientX / scene.k, e.clientY / scene.k, e); };
  addEventListener('pointerdown', dansEau((x, y, e) => { if (!e.target.closest('button')) scene.perles.toucher(x, y); })); addEventListener('pointermove', dansEau((x, y) => scene.perles.glisser(x, y)), { passive: true }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (scene) scene.perles.lacher(); });
  let dep = null; plateau.addEventListener('touchstart', (e) => { dep = e.target.closest('.curseur, button') ? null : e.changedTouches[0].clientX; }, { passive: true }); plateau.addEventListener('touchend', (e) => { if (dep === null) return; const dx = e.changedTouches[0].clientX - dep; if (Math.abs(dx) > innerWidth * .09) (dx < 0 ? suite : retour)(); }, { passive: true });
  document.addEventListener('fullscreenchange', pleinEcran); addEventListener('hashchange', () => { const k = parseInt(location.hash.slice(1), 10) - 1; if (k >= 0 && k < N && k !== E.i) aller(k, { net: true }); });
}

function impression() { poser($('#impression'), html`<h1>Notes orales</h1><p>Reconnaissance des maladies de la feuille de tomate par vision artificielle. Abdelali SAHIA et Hibatallah BAETOUTY.</p>${DIAPOS.map((d, i) => html`<article><h2>${i + 1}. ${d.court}</h2>${lireTemps(d, i)}${d.notes.map((t) => html`<p>${t}</p>`)}${siOnDemande(d)}</article>`)}`); }

// ---------------------------------------------------------------- la répétition

/** Ce qui est long la première fois (la carte graphique prépare ses programmes de dessin) se fait ici, derrière la goutte qui se remplit, et non au milieu de l'exposé. */
async function repeter(max = 4500) {
  const fin = performance.now() + max, niveau = $('#attente .niveau'), image = () => new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 400); }), rang = (id) => DIAPOS.findIndex((d) => d.id === id);
  const premier = DIAPOS.findIndex((d) => d.atelier), visites = [...new Set([rang('titre'), premier, ...['raisons', 'avantapres', 'application', 'conclusion', 'idee'].map(rang)])].filter((i) => i >= 0), dessins = DIAPOS.filter((d) => ATELIERS[d.atelier]).map((d) => ATELIERS[d.atelier]), total = visites.length + dessins.length; let fait = 0;
  const avancer = () => { niveau.style.transform = `translateY(${(100 - ++fait / total * 100).toFixed(1)}%)`; return performance.now() < fin; };
  const c = document.createElement('canvas'); c.width = 1080; c.height = 600; const g = new Dessin(c);
  for (const d of dessins) { await charger(d.images || []); try { d.etapes.forEach((_, k) => { g.ouvrir(0); d.dessiner(g, k, k ? .6 : 1, 0); }); g.c.getImageData(0, 0, 1, 1); } catch { /* une répétition ratée n'empêche rien */ } if (!avancer()) return; }
  const couvrir = async () => {                                                                       // la goutte qui s'ouvre, puis qui s'efface, par-dessus la diapositive du moment
    if (!nappe || !nappe.pret) return; nappe.teintes = { uCoeur: [.078, .251, .165], uNuit: [.024, .09, .055] }; nappe.partir(1, lieuGoutte(), { x: innerWidth / 2, y: innerHeight / 2 }, () => {}); if (nappe.montrer(vueSerre('aube'))) nappe.couvrir(1280, vueSerre.c.height); nappe.voit = true;
    corps.classList.add('ouvre'); voileEau.classList.remove('part'); voileEau.classList.add('vue'); for (let k = 0; k < 3; k++) { nappe.pas(performance.now()); await image(); } voileEau.classList.add('part'); voileEau.classList.remove('vue'); corps.classList.remove('ouvre'); await image(); await image(); voileEau.classList.remove('part'); nappe.ranger();
  };
  if (scene) await Promise.race([scene.chargerTomate().catch(() => {}), attendre(1500)]);
  for (const i of visites) { installer(i, { net: true }); await image(); await image(); await image(); if (!i || i === premier) await couvrir(); if (!avancer()) return; }
}
/** Après la répétition, on revient à l'état du début. */
function effacer() {
  for (const s of sections) { s.classList.remove('la', 'part'); s.inert = true; } for (const p of pages) if (p) p.classList.remove('la'); lecteurs.forEach((a) => { if (a) { a.voir(false); a.revenir(); } });
  clearTimeout(preparerSuite.t); clearTimeout(E.tour); E.i = -1; E.depart = 0; E.tours = 0; E.etat = 'saine'; decor.v = decor.cv = 0; if (scene) { scene.fixer('feuille', { op: 0 }); scene.fixer('tomate', { op: 0 }); }
}

// ---------------------------------------------------------------- le départ

(async () => {
  garnir(); garnirBarre(); brancher(); impression(); const debut = borne((parseInt(location.hash.slice(1), 10) || 1) - 1, 0, N - 1), sans = q.has('sans3d');
  await Promise.all([document.fonts.load('400 24px "Instrument Sans"'), document.fonts.load('700 24px "Instrument Sans"')]).catch(() => {});
  try { if (sans) throw new Error('demandé'); scene = new Scene($('#scene'), { calme }); scene.perles.voulue = DIAPOS[debut].genre === 'rosee'; await Promise.race([scene.preparer(), attendre(9000).then(() => { throw new Error('trop long'); })]); } catch (e) { scene = null; racine.classList.add('sans-3d'); console.info('Présentation sans 3D :', e.message); }
  try { if (sans) throw new Error('demandé'); goutte = new Goutte(bouton, { calme }); await goutte.preparer(); nappe = new Nappe(voileEau); if (nappe.preparer()) { nappe.repeter(); nappe.ranger(); } } catch (e) { goutte = null; racine.classList.add('sans-goutte'); console.info('Goutte sans relief :', e.message); }
  if (!q.has('vite')) await repeter().catch((e) => console.info('Répétition interrompue :', e.message)); effacer(); if (scene) scene.perles.voulue = DIAPOS[debut].genre === 'rosee'; installer(debut, { net: debut > 0 }); marquerIcone();
  corps.classList.add('pret'); window.__pret = true; if (PLAN) setInterval(allure, 1000);
})();

/** Pour les essais : une diapositive et une étape exactes. */
window.__diapo = { E, N, DIAPOS, lecteurs, aller, suite, retour, montrer: (i, etape, p) => installer(i, { net: true, pose: etape === undefined ? null : [etape, p ?? 1] }), get scene() { return scene; }, get goutte() { return goutte; }, get nappe() { return nappe; } };
