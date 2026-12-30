const { service } = window.BAYSIDE;
const carte = document.querySelector('.stl-card');
const form = carte.querySelector('form');
const bouton = form.querySelector('button');
const message = carte.querySelector('.stl-error-text');
const ticket = carte.querySelector('.stl-ticket-section');
const prix = carte.querySelector('.stl-prize');
const toile = carte.querySelector('canvas');
const crayon = toile.getContext('2d');
const nomLu = () => form.nom.value.trim();
const nomBon = () => nomLu().length >= 7 && nomLu().includes(' ');

function dire(texte) { message.textContent = texte; message.hidden = !texte; }
function regarder() {
  bouton.hidden = !service || !nomBon();
  form.nom.classList.toggle('stl-error', form.nom.value !== '' && !nomBon());
}
form.nom.addEventListener('input', () => { regarder(); dire(''); });
if (!service) dire('Les tickets ne sont pas disponibles pour le moment. Reviens un peu plus tard.');

function couvrir() {
  const r = toile.getBoundingClientRect();
  if (!r.width) return;
  Object.assign(toile, { width: r.width, height: r.height });
  const gris = crayon.createLinearGradient(0, 0, r.width, r.height);
  gris.addColorStop(0, '#c0c0c0');
  gris.addColorStop(1, '#8d8d8d');
  crayon.fillStyle = gris;
  crayon.fillRect(0, 0, r.width, r.height);
  crayon.globalCompositeOperation = 'destination-out';
}
let gratte = false;
let traits = 0;
function reveler() { toile.hidden = true; prix.removeAttribute('aria-hidden'); }
function gratter(ev) {
  if (!gratte) return;
  ev.preventDefault();
  const r = toile.getBoundingClientRect();
  crayon.beginPath();
  crayon.arc(ev.clientX - r.left, ev.clientY - r.top, 30, 0, Math.PI * 2);
  crayon.fill();
  if (++traits > 12) prix.removeAttribute('aria-hidden');
}
toile.addEventListener('pointerdown', (ev) => { gratte = true; gratter(ev); });
toile.addEventListener('pointermove', gratter);
addEventListener('pointerup', () => { gratte = false; });
toile.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); reveler(); prix.focus(); } });

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (!service || bouton.disabled) return;
  if (!nomBon()) { form.nom.classList.add('stl-error'); dire('Merci d’entrer ton nom ET ton prénom (au moins 7 caractères).'); form.nom.focus(); return; }
  bouton.disabled = true;
  dire('');
  try {
    const r = await fetch(`${service}/api/ticket/prendre`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nom: nomLu() }) }).then((x) => x.json());
    if (!r.ok) { dire(r.message); return; }
    carte.querySelector('.stl-ticket-owner span').textContent = nomLu();
    prix.querySelector('.stl-prize-value').textContent = r.lot;
    form.hidden = true;
    ticket.hidden = false;
    couvrir();
  } catch { dire('Erreur de connexion au serveur.'); } finally { bouton.disabled = false; }
});
regarder();
