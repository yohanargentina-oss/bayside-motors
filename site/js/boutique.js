const form = document.querySelector('.filtres');
const liste = document.querySelector('.vehicules');
const cartes = [...liste.children];
const compte = document.querySelector('.compte');
const rien = document.querySelector('.rien');
const simple = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const params = new URLSearchParams(location.search);
for (const [nom, v] of params) {
  const champ = form.elements[nom];
  if (champ && (nom !== 'rayon' || form.querySelector(`[name=rayon][value="${CSS.escape(v)}"]`))) champ.value = v;
}
const tris = { moins: (a, b) => a.dataset.prix - b.dataset.prix, plus: (a, b) => b.dataset.prix - a.dataset.prix, nom: (a, b) => a.dataset.nom.localeCompare(b.dataset.nom, 'fr', { numeric: true }) };
function filtrer() {
  const { q, rayon, tri } = Object.fromEntries(new FormData(form));
  const mots = simple(q).split(' ').filter(Boolean);
  let n = 0;
  for (const c of cartes) {
    const garde = (!rayon || c.dataset.cat.split(' ').includes(rayon)) && mots.every((m) => c.dataset.nom.includes(m));
    c.hidden = !garde;
    n += garde;
  }
  // « Prix sur demande » vaut 0 : ces articles passent à la fin, jamais en tête des moins chers.
  const ordre = tris[tri] ? [...cartes].sort((a, b) => (tri === 'nom' ? 0 : (a.dataset.prix === '0') - (b.dataset.prix === '0')) || tris[tri](a, b)) : cartes;
  liste.append(...ordre);
  compte.textContent = n > 1 ? `${n} articles` : `${n} article`;
  rien.hidden = n > 0;
  const url = new URLSearchParams(Object.entries({ q, rayon, tri }).filter(([, v]) => v));
  history.replaceState(null, '', url.size ? `?${url}` : location.pathname);
}
form.addEventListener('input', filtrer);
form.addEventListener('submit', (ev) => ev.preventDefault());
if (params.size) filtrer();
