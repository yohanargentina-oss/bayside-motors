// Le nom, le code et la réponse du service : la Caisse Mystère et la Caverne partagent ce fichier.
const { service } = window.BAYSIDE;
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const classe = (r) => `r-${['rare', 'epic', 'special'].includes(r) ? r : 'common'}`;

export function confettis(el, { nombre = 40, salves = 1 } = {}) {
  if (calme) return;
  const r = el.getBoundingClientRect();
  const zone = document.createElement('div');
  zone.className = 'confettis';
  Object.assign(zone.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  document.body.append(zone);
  const salve = () => {
    for (let i = 0; i < nombre; i++) {
      const c = document.createElement('i');
      const t = 7 + Math.random() * 7;
      Object.assign(c.style, { left: `${Math.random() * 100}%`, width: `${t}px`, height: `${t * 0.45}px`, background: hasard(['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6', '#fff']) });
      zone.append(c);
      c.animate([{ transform: 'none' }, { transform: `translate(${Math.random() * 60 - 30}px, ${r.height + 60}px) rotate(${Math.random() * 1080}deg)`, opacity: 0.9 }], { duration: 1200 + Math.random() * 900, delay: i * 12, easing: 'cubic-bezier(.3,.1,.7,1)', fill: 'forwards' });
    }
  };
  for (let i = 0; i < salves; i++) setTimeout(salve, i * 2000);
  setTimeout(() => zone.remove(), (salves - 1) * 2000 + 3000);
}
export const hasard = (l) => l[Math.floor(Math.random() * l.length)];

// avant() part au clic, renonce() quand il n'y a pas de gain ; montrer(lot) joue l'ouverture ; phrase(lot, nom) rend le texte du gain.
export function brancherCaisse({ jeu, fermee, montrer, phrase, apres = () => {}, avant = () => {}, renonce = () => {} }) {
  const form = document.querySelector('.coffre form');
  const message = form.querySelector('.message');
  const bouton = form.querySelector('button');
  const gain = document.querySelector('.gain');
  let occupe = false;
  const nomLu = () => form.nom.value.trim().replace(/\s+/g, ' ');

  // Comme sur l'ancien site : le bouton n'apparaît que quand le nom et le code sont complets.
  function regarder() {
    const chiffres = form.code.value.replace(/\D/g, '').slice(0, 4);
    if (chiffres !== form.code.value) form.code.value = chiffres;
    bouton.hidden = occupe || !service || nomLu().length < 6 || !nomLu().includes(' ') || chiffres.length !== 4;
  }
  form.addEventListener('input', regarder);
  if (!service) message.textContent = fermee;

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const nom = nomLu();
    const code = form.code.value;
    if (occupe || !service) return;
    if (nom.length < 6 || !nom.includes(' ')) { message.textContent = 'Écrivez votre nom et votre prénom, séparés par un espace.'; form.nom.focus(); return; }
    if (code.length !== 4) { message.textContent = 'Votre code a 4 chiffres. Vérifiez-le, puis réessayez.'; form.code.focus(); return; }
    message.textContent = 'Ouverture en cours…';
    gain.hidden = true;
    occupe = true;
    regarder();
    avant();
    try {
      const r = await fetch(`${service}/api/${jeu}/ouvrir`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nom, code }) }).then((x) => x.json());
      if (!r.ok) { renonce(); message.textContent = r.message; return; }
      await montrer(r.lot);
      message.textContent = '';
      gain.className = `gain ${classe(r.lot.rarete)}`;
      gain.innerHTML = phrase(r.lot, nom);
      gain.hidden = false;
      gain.focus({ preventScroll: true });
      form.code.value = '';
      apres(r.lot, gain);
    } catch {
      renonce();
      message.textContent = 'La connexion s’est coupée avant la réponse. Si votre code est refusé au prochain essai, demandez au garage : votre gain y est peut-être déjà noté.';
    } finally {
      occupe = false;
      regarder();
    }
  });
}
