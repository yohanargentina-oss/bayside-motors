import { adresse, e } from '../gabarits/accueil.mjs';

const { base, service } = window.BAYSIDE;
const scene = document.querySelector('.coffre-scene');
const form = document.querySelector('.coffre form');
const message = form.querySelector('.message');
const bouton = form.querySelector('button');
const rouleau = scene.querySelector('.rouleau');
const piste = rouleau.querySelector('ol');
const gain = scene.querySelector('.gain');
const RARETES = { common: 'Lot commun', rare: 'Lot rare', epic: 'Lot épique', special: 'Édition limitée' };
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const son = new Audio(`${base}/medias/coffre-son.mp3`);
let lots = [];

const attendre = (ms) => new Promise((r) => { setTimeout(r, ms); });
const classe = (r) => `r-${RARETES[r] ? r : 'common'}`;
const photo = (lot) => (lot.image ? `<img src="${e(adresse(lot.image, base))}" alt="">` : '');

if (!service) {
  message.textContent = 'Le coffre est fermé pour le moment. Gardez votre code et revenez plus tard.';
  bouton.disabled = true;
} else {
  fetch(`${service}/api/coffre/lots`).then((r) => r.json()).then((r) => { lots = r.lots || []; }).catch(() => {});
}

// Le lot est déjà tiré et noté par le service : le rouleau ne fait que le montrer.
async function derouler(lot) {
  if (calme || lots.length < 5) return;
  const suite = Array.from({ length: 44 }, () => lots[Math.floor(Math.random() * lots.length)]);
  suite[38] = lot;
  piste.innerHTML = suite.map((l) => `<li class="${classe(l.rarete)}">${photo(l)}${e(l.nom)}</li>`).join('');
  rouleau.hidden = false;
  scene.dataset.etat = 'tirage';
  const li = piste.children[38];
  const fin = -(li.offsetLeft + li.offsetWidth / 2 - rouleau.clientWidth / 2) + (Math.random() - 0.5) * li.offsetWidth * 0.6;
  son.currentTime = 0;
  son.play().catch(() => {});
  await piste.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${fin}px)` }], { duration: 5200, easing: 'cubic-bezier(.12,.72,.12,1)', fill: 'forwards' }).finished;
  await attendre(700);
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const nom = form.nom.value.trim().replace(/\s+/g, ' ');
  const code = form.code.value.replace(/\D/g, '');
  message.textContent = '';
  if (nom.length < 6 || !nom.includes(' ')) { message.textContent = 'Écrivez votre nom et votre prénom, séparés par un espace.'; form.nom.focus(); return; }
  if (code.length !== 4) { message.textContent = 'Votre code a 4 chiffres. Vérifiez-le, puis réessayez.'; form.code.focus(); return; }
  bouton.disabled = true;
  gain.hidden = true;
  rouleau.hidden = true;
  scene.dataset.etat = 'attente';
  try {
    const r = await fetch(`${service}/api/coffre/ouvrir`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nom, code }) }).then((x) => x.json());
    if (!r.ok) { scene.dataset.etat = 'ferme'; message.textContent = r.message; return; }
    await derouler(r.lot);
    rouleau.hidden = true;
    scene.dataset.etat = 'gagne';
    gain.className = `gain ${classe(r.lot.rarete)}`;
    gain.innerHTML = `${photo(r.lot)}<div><em>${e(RARETES[r.lot.rarete] || RARETES.common)}</em><p>Vous avez gagné <strong>${e(r.lot.nom)}</strong></p><p>Votre gain est noté au garage. Venez le chercher à Paleto Bay.</p></div>`;
    gain.hidden = false;
    gain.focus({ preventScroll: true });
    form.code.value = '';
  } catch {
    scene.dataset.etat = 'ferme';
    message.textContent = 'La connexion s’est coupée avant la réponse. Si votre code est refusé au prochain essai, demandez au garage : votre gain y est peut-être déjà noté.';
  } finally {
    bouton.disabled = false;
  }
});
