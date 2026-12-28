// Écrire du HTML sans risque (comme dans l'application). Tout ce qui n'est pas déjà du HTML est échappé.
class Brut { constructor(t) { this.t = t; } toString() { return this.t; } }
const SIGNES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const mot = (v) => (v instanceof Brut ? v.t : Array.isArray(v) ? v.map(mot).join('') : v === null || v === undefined || v === false || v === true ? '' : String(v).replace(/[&<>"']/g, (c) => SIGNES[c]));

export const html = (s, ...v) => new Brut(s.reduce((a, x, i) => a + mot(v[i - 1]) + x));
/** En français, une espace insécable précède « : ; ? ! » : un signe ne commence jamais une ligne. « 4 × 4 » reste entier. */
export const francais = (t) => t.replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) × (?=\d)/g, '$1\u00a0×\u00a0').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u202f').replace(/(\d) (?=(?:images|photos|pixels|ms|Mo|erreurs|classes|réseaux|cartes|epoques|°)\b)/g, '$1\u00a0');
export function poser(el, contenu) {
  el.innerHTML = mot(contenu); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) n.data = francais(n.data);
  return el;
}
export const $ = (sel, dans = document) => dans.querySelector(sel);
export const $$ = (sel, dans = document) => [...dans.querySelectorAll(sel)];
export const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lisse = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mele = (a, b, t) => a + (b - a) * t;
export const attendre = (ms) => new Promise((r) => { setTimeout(r, ms); });

// ---------------------------------------------------------------- icônes, tracées comme dans l'application
const I = {
  suite: '<path d="m9.5 5 6.5 7-6.5 7"/>', retour: '<path d="M14.5 5 8 12l6.5 7"/>', fermer: '<path d="m6 6 12 12M18 6 6 18"/>', coche: '<path d="m5 12.5 4.8 4.8L19.5 7"/>',
  lecture: '<path class="plein" d="M8 5.200v13.600a.8.8 0 0 0 1.200.7l10.600-6.800a.8.8 0 0 0 0-1.400L9.200 4.500a.8.8 0 0 0-1.200.7z"/>', pause: '<path d="M8.500 5.500v13M15.500 5.500v13" stroke-width="3.200"/>',
  etape: '<path class="plein" d="M5.500 6v12l8.500-6z"/><path d="M18 6v12"/>', rejouer: '<path d="M5 12a7.300 7.300 0 1 0 2.400-5.400"/><path d="M8.200 2.800 7 6.900l4.200.9"/>',
  clavier: '<path d="M3.500 6.500h17v11h-17z"/><path d="M7 10h.1M10.300 10h.1M13.700 10h.1M17 10h.1M7 14h.1M17 14h.1" stroke-width="2.400"/><path d="M10 14h4"/>',
  sommaire: '<path d="M8.500 6.500h11M8.500 12h11M8.500 17.500h11"/><path d="M4.500 6.500h.1M4.500 12h.1M4.500 17.500h.1" stroke-width="2.800"/>', notes: '<path d="M5 4.500h14v11l-4.500 4.500H5z"/><path d="M14.500 20v-4.500H19M8.500 9h7M8.500 12.500h4.500"/>',
  plein: '<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/>', reduire: '<path d="M8 4v4H4M16 4v4h4M8 20v-4H4M16 20v-4h4"/>', aide: '<circle cx="12" cy="12" r="8.500"/><path d="M9.600 9.500c.2-1.500 1.200-2.300 2.500-2.300 1.400 0 2.500.9 2.500 2.200 0 1.900-2.400 2-2.400 3.900M12.100 16.700v.1"/>',
  orateur: '<rect x="3.500" y="5" width="17" height="11.500" rx="2"/><path d="M9 20h6M12 16.500V20"/>', alerte: '<path d="M12 4.200 21 20H3z"/><path d="M12 10.500v4M12 17.200v.1"/>', info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11.300v5M12 8v.1"/>',
  tourner: '<path d="M4 9.500C6 6.800 9 5.500 12 5.500c5 0 8.500 3 8.500 6.500s-3.500 6.500-8.500 6.500c-1.600 0-3-.3-4.300-.8"/><path d="M8.500 10.500 3.700 10l.8-4.700"/>', oeil: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  curseur: '<path d="M9 7 4.500 12 9 17M15 7l4.500 5-4.500 5"/>',
};
export const icone = (nom) => new Brut(`<svg viewBox="0 0 24 24" aria-hidden="true">${I[nom] || ''}</svg>`);
