// Rosée : une seule horloge pour tout ce qui est dessiné.
// Quand rien ne bouge, la feuille et la goutte avancent dans la même image, 30 fois par seconde,
// et le téléphone dort entre deux images.

const clients = new Map();              // client -> 'vite' (à chaque image) ou 'repos' (30 par seconde)
let demandee = false, sommeil = 0, dernier = 0;

/** Le client est rappelé par pas(ms) tant que pas() rend 'vite' ou 'repos'. */
export function suivre(client) { clients.set(client, 'vite'); demander(); }
export const enMarche = (client) => clients.has(client);

function demander() {
  if (sommeil) { clearTimeout(sommeil); sommeil = 0; }
  if (!demandee) { demandee = true; requestAnimationFrame(battre); }
}
function battre(ms) {
  demandee = false; const repos = ms - dernier >= 28; if (repos) dernier = ms;
  for (const [c, allure] of [...clients]) {
    if (allure === 'repos' && !repos) continue;
    const suite = c.pas(ms); if (suite) clients.set(c, suite); else clients.delete(c);
  }
  if ([...clients.values()].includes('vite')) demander();
  else if (clients.size && !demandee && !sommeil) sommeil = setTimeout(() => { sommeil = 0; demander(); }, 22);
}
