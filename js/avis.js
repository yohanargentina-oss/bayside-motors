import { e, unAvis } from '../gabarits/accueil.mjs?v=1b456ced';
import { elements, frais, pareils } from './frais.js?v=1b456ced';

frais('avis.json').then((avis) => {
  if (!Array.isArray(avis)) return;
  const liste = document.querySelector('.liste-avis ul');
  const apres = elements(avis.map(unAvis).join(''));
  if (!pareils([...liste.children], apres)) liste.replaceChildren(...apres);
});

const { service } = window.BAYSIDE;
const form = document.querySelector('.donner');
const message = form.querySelector('.message');
const bouton = form.querySelector('[type=submit]');
const type = form.elements.type;
const ligneEmploye = form.querySelector('.ligne-employe');
const dire = (t, bien = false) => { message.textContent = t; message.classList.toggle('bien', bien); };

if (!service) { bouton.disabled = true; dire('L’envoi des avis est fermé pour le moment. Revenez plus tard.'); } else {
  fetch(`${service}/api/avis/employes`).then((r) => r.json()).then(({ employes }) => {
    if (!employes?.length) return;
    type.insertAdjacentHTML('beforeend', '<option value="employe">Employé</option>');
    form.elements.employe.innerHTML = employes.map((n) => `<option>${e(n)}</option>`).join('');
  }).catch(() => {});
}
type.addEventListener('change', () => { ligneEmploye.hidden = type.value !== 'employe'; });

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const nom = form.elements.nom.value.trim();
  const note = Number(form.elements.note.value);
  const texte = form.elements.message.value.trim();
  if (!note) { dire('Choisissez une note, de 1 à 5 étoiles.'); return; }
  if (!texte) { dire('Écrivez votre message avant d’envoyer votre avis.'); form.elements.message.focus(); return; }
  if (!/\S\s+\S/.test(nom)) { dire('Veuillez entrer votre prénom et votre nom, séparés par un espace.'); form.elements.nom.focus(); return; }
  bouton.disabled = true;
  try {
    const r = await fetch(`${service}/api/avis`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nom, note, message: texte, employe: type.value === 'employe' ? form.elements.employe.value : '' }) }).then((x) => x.json());
    dire(r.message, r.ok);
    if (r.ok) { form.reset(); ligneEmploye.hidden = true; }
  } catch { dire('La connexion s’est coupée. Votre texte est toujours là : réessayez dans un instant.'); }
  bouton.disabled = false;
});
