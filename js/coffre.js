import { adresse, e } from '../gabarits/accueil.mjs';

const { base, service } = window.BAYSIDE;
const form = document.querySelector('.coffre form');
const message = form.querySelector('.message');
const bouton = form.querySelector('button');
const rouleau = document.querySelector('.rouleau');
const piste = rouleau.querySelector('ol');
const gain = document.querySelector('.gain');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const son = new Audio(`${base}/medias/coffre-son.mp3`);
const REBOND = { common: 18, rare: 18, epic: 26, special: 38 };
let lots = [];
let occupe = false;

const hasard = (l) => l[Math.floor(Math.random() * l.length)];
const classe = (r) => `r-${r in REBOND ? r : 'common'}`;
const nomLu = () => form.nom.value.trim().replace(/\s+/g, ' ');

// Comme sur l'ancien site : le bouton n'apparaît que quand le nom et le code sont complets.
function regarder() {
  const chiffres = form.code.value.replace(/\D/g, '').slice(0, 4);
  if (chiffres !== form.code.value) form.code.value = chiffres;
  bouton.hidden = occupe || !service || nomLu().length < 6 || !nomLu().includes(' ') || chiffres.length !== 4;
}
form.addEventListener('input', regarder);

if (!service) message.textContent = 'La caisse est fermée pour le moment. Gardez votre code et revenez plus tard.';
else fetch(`${service}/api/coffre/lots`).then((r) => r.json()).then((r) => { lots = r.lots || []; }).catch(() => {});

function confettis(li) {
  const r = li.getBoundingClientRect();
  const zone = document.createElement('div');
  zone.className = 'confettis';
  Object.assign(zone.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  document.body.append(zone);
  for (let i = 0; i < 40; i++) {
    const c = document.createElement('i');
    const t = 7 + Math.random() * 7;
    Object.assign(c.style, { left: `${Math.random() * 100}%`, width: `${t}px`, height: `${t * 0.45}px`, background: hasard(['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6', '#fff']) });
    zone.append(c);
    c.animate([{ transform: 'none' }, { transform: `translate(${Math.random() * 120 - 60}px, ${r.height + 35}px) rotate(${600 + Math.random() * 400}deg)` }], { duration: 700 + Math.random() * 900, delay: i * 12, fill: 'both' });
  }
  setTimeout(() => zone.remove(), 2600);
}

// Le lot est déjà tiré et noté par le service : le rouleau ne fait que le montrer.
async function derouler(lot) {
  const tous = lots.length ? lots : [lot];
  const beaux = tous.filter((l) => l.rarete !== 'common');
  const suite = Array.from({ length: 28 }, () => hasard(tous));
  const place = 20 + Math.floor(Math.random() * 5);
  suite[place] = lot;
  if (beaux.length && Math.random() < 0.5) suite[place + hasard([-1, 1])] = hasard(beaux);
  piste.getAnimations().forEach((a) => a.cancel());
  piste.innerHTML = suite.map((l) => `<li class="${classe(l.rarete)}">${l.image ? `<img src="${e(adresse(l.image, base))}" alt="">` : ''}${e(l.nom)}</li>`).join('');
  const li = piste.children[place];
  const but = li.offsetLeft + li.offsetWidth / 2 + (Math.random() * 0.3 - 0.15) * 206 - rouleau.clientWidth / 2;
  const vers = (x) => ({ transform: `translateX(${-x}px)` });
  const aller = (de, a, duration) => piste.animate([vers(de), vers(a)], { duration: calme ? 0 : duration, easing: 'cubic-bezier(.37,0,.63,1)', fill: 'forwards' }).finished;
  const rebond = REBOND[lot.rarete] ?? 18;
  son.currentTime = 0;
  son.play().catch(() => {});
  await aller(0, but, 4200);
  await aller(but, but + rebond, 200);
  await aller(but + rebond, but, 200);
  son.pause();
  li.classList.add('gagnant');
  if (lot.rarete === 'special' && !calme) confettis(li);
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const nom = nomLu();
  const code = form.code.value;
  if (occupe || !service) return;
  if (nom.length < 6 || !nom.includes(' ')) { message.textContent = 'Écrivez votre nom et votre prénom, séparés par un espace.'; form.nom.focus(); return; }
  if (code.length !== 4) { message.textContent = 'Votre code a 4 chiffres. Vérifiez-le, puis réessayez.'; form.code.focus(); return; }
  message.textContent = '';
  gain.hidden = true;
  occupe = true;
  regarder();
  try {
    const r = await fetch(`${service}/api/coffre/ouvrir`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nom, code }) }).then((x) => x.json());
    if (!r.ok) { message.textContent = r.message; return; }
    await derouler(r.lot);
    const lot = `<strong>${e(r.lot.nom)}</strong>`;
    gain.className = `gain ${classe(r.lot.rarete)}`;
    gain.innerHTML = `${r.lot.rarete === 'special' ? `<p>🎉 Félicitations, vous avez remporté un lot légendaire !<br>${lot} 🎉</p>` : `<p>Félicitations ${e(nom)} ! Vous avez obtenu : ${lot}</p>`}<small>Votre gain est noté au garage. Venez le chercher à Paleto Bay.</small>`;
    gain.hidden = false;
    gain.focus({ preventScroll: true });
    form.code.value = '';
  } catch {
    message.textContent = 'La connexion s’est coupée avant la réponse. Si votre code est refusé au prochain essai, demandez au garage : votre gain y est peut-être déjà noté.';
  } finally {
    occupe = false;
    regarder();
  }
});
