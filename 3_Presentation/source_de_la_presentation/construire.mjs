// Assemble la présentation en un seul fichier HTML, sans rien installer.
//   node construire.mjs --complete            -> ../Presentation_Vision_artificielle.html, la version complète
//   node construire.mjs --dix                 -> ../Presentation_Vision_artificielle_10min.html, la version de 10 minutes (js/dix)
//   (avec --sortie x.html : le même travail, dans un autre fichier)
//   node construire.mjs --banc flou --sortie x.html   -> une page d'essai avec une seule animation
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, resolve, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url)), arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const banc = arg('--banc'), dix = process.argv.includes('--dix'), sortie = resolve(arg('--sortie') || join(ICI, '..', dix ? 'Presentation_Vision_artificielle_10min.html' : 'Presentation_Vision_artificielle.html'));
if (!arg('--sortie') && !dix && !process.argv.includes('--complete')) { console.error('Rien n’est écrit. Ajoutez --dix (version de 10 minutes), --complete (version complète) ou --sortie x.html (essai).'); process.exit(2); }
const TYPES = { webp: 'image/webp', bin: 'application/octet-stream', ttf: 'font/ttf' };

/** Chaque module devient une fonction ; ses exports, un objet. */
export function assembler(entree, remplacer = (f) => f) {
  const faits = new Map(), ordre = [];
  const visiter = (f) => {
    if (faits.has(f)) { if (faits.get(f) === null) throw new Error('import en rond : ' + f); return faits.get(f); }
    faits.set(f, null); let s = readFileSync(f, 'utf8'); const nom = 'M_' + basename(f, '.js').replace(/\W/g, '_') + '_' + ordre.length + '_' + faits.size, exports = [];
    s = s.replace(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)';?[ \t]*(\/\/.*)?$/gm, (_, liste, chemin) => { const m = visiter(remplacer(resolve(dirname(f), chemin), f)); return `const {${liste.replace(/\s+as\s+/g, ': ')}} = ${m};`; });
    s = s.replace(/^import\s*\*\s*as\s+(\w+)\s+from\s*'([^']+)';?[ \t]*(\/\/.*)?$/gm, (_, n, chemin) => `const ${n} = ${visiter(remplacer(resolve(dirname(f), chemin), f))};`);
    s = s.replace(/^export\s+(async\s+function\*?|function\*?|class|const|let)\s+([\w$]+)/gm, (_, quoi, n) => { exports.push(n); return `${quoi} ${n}`; });
    s = s.replace(/^export\s*\{([^}]*)\}\s*from\s*'([^']+)';?$/gm, (_, l, chemin) => { exports.push(...l.split(',').map((x) => x.trim()).filter(Boolean)); return `const {${l}} = ${visiter(remplacer(resolve(dirname(f), chemin), f))};`; });
    s = s.replace(/^export\s*\{([^}]*)\};?$/gm, (_, l) => { l.split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => { const [a, b] = x.split(/\s+as\s+/); exports.push(b ? `${b}: ${a}` : a); }); return ''; });
    if (/^export\s/m.test(s) || /^import\s/m.test(s)) throw new Error('import ou export non compris dans ' + f + ' : ' + s.match(/^(export|import)\s.*$/m)[0]);
    // « export const a = 1, b = 2 » : les noms suivants
    const src = readFileSync(f, 'utf8'); for (const m of src.matchAll(/^export const [\w$]+ = [\w.'"-]+, ([\w$]+) = /gm)) if (!exports.includes(m[1])) exports.push(m[1]);
    ordre.push(`const ${nom} = (() => {\n${s}\nreturn { ${exports.join(', ')} };\n})();`); faits.set(f, nom); return nom;
  };
  visiter(resolve(entree)); return ordre.join('\n');
}

const css = (noms) => noms.map((n) => readFileSync(join(ICI, 'css', n + '.css'), 'utf8')).join('\n').replace(/url\(img:([\w.]+)\)/g, (_, n) => `url(${donnee('img', n + '.webp')})`);
const donnee = (d, n) => `data:${TYPES[n.split('.').pop()]};base64,${readFileSync(join(ICI, d, n)).toString('base64')}`;
const polices = ['Regular', 'Bold'].map((g) => `@font-face { font-family: "Instrument Sans"; src: url(${donnee('polices', `InstrumentSans-${g}.ttf`)}); font-weight: ${g === 'Bold' ? 700 : 400}; font-display: block; }`).join('\n');
const images = {}; for (const f of readdirSync(join(ICI, 'img'))) { const [n, x] = [f.slice(0, f.lastIndexOf('.')), f.split('.').pop()]; if (TYPES[x]) images[x === 'bin' ? n + '_bin' : n] = donnee('img', f); }

let corps, styles, entree;
if (banc) { styles = css(['base', 'atelier']); entree = join(ICI, 'js', 'banc.js'); corps = `<body data-atelier="${banc}"><main id="banc"></main>`; }
else {
  // La liste des animations : un fichier de js/ateliers, une animation du même nom.
  if (!dix) { const liste = readdirSync(join(ICI, 'js', 'ateliers')).filter((f) => /^[a-z]\w*\.js$/.test(f)).map((f) => f.slice(0, -3)).sort(); writeFileSync(join(ICI, 'js', 'ateliers.js'), `// Écrit par construire.mjs : toutes les animations.\n${liste.map((n) => `import { ${n} } from './ateliers/${n}.js';`).join('\n')}\n\nexport const ATELIERS = { ${liste.join(', ')} };\n`); }
  styles = css(readdirSync(join(ICI, 'css')).filter((f) => f.endsWith('.css')).map((f) => f.slice(0, -4)).sort((a, b) => (a === 'base' ? -1 : b === 'base' ? 1 : a.localeCompare(b))).concat(dix ? ['dix/dix'] : [])); entree = join(ICI, 'js', 'presentation.js'); corps = readFileSync(join(ICI, 'page.html'), 'utf8'); }
let js;
if (banc) { const b = join(ICI, 'js', 'banc.js'); if (!existsSync(b)) throw new Error('js/banc.js absent'); const f = resolve(ICI, 'js', 'ateliers', banc + '.js'); if (!existsSync(f)) throw new Error('animation absente : ' + f); const tmp = join(ICI, 'js', `_banc_${banc}_${process.pid}.js`); const { unlinkSync } = await import('node:fs'); writeFileSync(tmp, readFileSync(b, 'utf8').replace('__ATELIER__', banc).replace(/__NOM__/g, arg('--nom') || banc.replace(/-(\w)/g, (_, c) => c.toUpperCase()))); try { js = assembler(tmp); } finally { unlinkSync(tmp); } }
// La version de 10 minutes : le même moteur, avec ses propres diapositives et ses animations plus courtes.
else js = assembler(entree, (f, de) => (dix && de === resolve(entree) && /^(diapos|ateliers)\.js$/.test(basename(f)) ? join(ICI, 'js', 'dix', basename(f)) : f));
const page = `<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${banc ? 'Banc : ' + banc : 'Reconnaissance des maladies de la feuille de tomate par vision artificielle'}</title>\n<link rel="icon" href="${images.goutte_verte || 'data:,'}">\n<style>\n${polices}\n${styles}\n</style>\n</head>\n${corps}\n<script>window.__IMG = ${JSON.stringify(images)};</script>\n<script>\n'use strict';\n${js.replace(/<\/script/g, '<\\/script')}\n</script>\n</body>\n</html>\n`;
writeFileSync(sortie, page); console.log(sortie, (page.length / 1e6).toFixed(2), 'Mo');
