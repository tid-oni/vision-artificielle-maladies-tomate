// Présentation : toutes les images sont dans la page (window.__IMG). Rien n'est lu sur le disque ni sur Internet.
const T = window.__IMG || {};
const pretes = new Map(), attentes = new Map();

export const adresse = (nom) => T[nom] || '';
/** Les octets d'un fichier embarqué. */
export function octets(nom) { const s = atob(T[nom].slice(T[nom].indexOf(',') + 1)), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; }
/** Charge et décode des images pour les dessins. */
export function charger(noms) {
  return Promise.all(noms.map((n) => {
    if (pretes.has(n)) return pretes.get(n);
    if (!attentes.has(n)) { const i = new Image(); i.src = T[n]; attentes.set(n, i.decode().then(() => { pretes.set(n, i); return i; }).catch(() => null)); }
    return attentes.get(n);
  }));
}
/** L'image décodée, ou null si elle n'est pas encore là. */
export const photo = (nom) => pretes.get(nom) || null;
export const noms = () => Object.keys(T).filter((n) => T[n].startsWith('data:image'));
