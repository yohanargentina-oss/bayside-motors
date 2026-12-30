import { e } from '../gabarits/accueil.mjs?v=aae49d03';

const { service } = window.BAYSIDE;
const racine = document.querySelector('.bvp');
const $ = (s) => racine.querySelector(s);
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const entree = $('.bvp-vip-screen form');
const atelier = $('.bvp-atelier');
const etapes = [...racine.querySelectorAll('[data-etape]')];
const FULL_PERF = 'Offerte gracieusement par Bayside Motors — préparation maximale installée d’office';
let client = null; // { nom, code, numero, categories }
const choix = {}; // titre de la catégorie => { nom, precision }

const erreur = (el, texte) => { el.textContent = texte; el.hidden = !texte; if (texte) note(230); };
async function demander(chemin, corps) {
  try {
    return await fetch(`${service}/api/precommande/${chemin}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }).then((x) => x.json());
  } catch { return { ok: false, message: 'Erreur d’envoi. Réessaie dans quelques instants.' }; }
}

let sons;
function note(hz, duree = 0.07, force = 0.03) {
  try {
    sons ??= new AudioContext();
    const o = sons.createOscillator();
    const v = sons.createGain();
    o.frequency.value = hz; v.gain.value = force;
    o.connect(v).connect(sons.destination);
    o.start(); o.stop(sons.currentTime + duree);
  } catch { /* sans son, la page marche pareil */ }
}

function aller(n) {
  for (const x of etapes) x.hidden = Number(x.dataset.etape) !== n;
  $('.bvp-step-fill').style.width = `${n * 25}%`;
  note(420 + n * 80);
  if (n === 1) signer();
  if (n === 4) recapituler();
  atelier.scrollIntoView({ block: 'nearest' });
  etapes[n - 1].querySelector('h2').focus({ preventScroll: true });
}

function signer() {
  const trait = $('.bvp-sig-trait');
  const longueur = trait.getTotalLength();
  racine.querySelectorAll('svg text').forEach((t) => { t.textContent = client.nom; });
  const o = (duration, easing, delay = 0) => ({ duration: calme ? 0 : duration, delay: calme ? 0 : delay, easing, fill: 'both' });
  $('.bvp-sig-cache').animate([{ width: '0px' }, { width: '600px' }], o(1800, 'ease-out'));
  trait.style.strokeDasharray = longueur;
  trait.animate([{ strokeDashoffset: longueur }, { strokeDashoffset: 0 }], o(1500, 'ease-in-out', 120));
}

function dessinerCategories() {
  for (const zone of racine.querySelectorAll('[data-categories]')) {
    zone.innerHTML = client.categories.map((c, i) => (c.etape !== zone.dataset.categories ? '' : `<div class="bvp-section" role="group" aria-label="${e(c.titre)}">
      <div class="bvp-section-title"><span>${e(c.titre)}</span><span class="bvp-hint">choix atelier</span></div>
      <div class="bvp-grid">${c.options.map((o, j) => `<button type="button" class="bvp-opt" data-c="${i}" data-o="${j}" aria-pressed="false">${o.badge ? `<span class="bvp-badge">${e(o.badge)}</span>` : ''}<span class="title">${e(o.nom)}</span><span class="desc">${e(o.description)}</span></button>`).join('')}</div>
      <label class="bvp-field" data-precision="${i}" hidden><span class="bvp-label">${e(c.titre)} — précision</span><input class="bvp-input" type="text" maxlength="200" placeholder="Précise ton choix"></label></div>`)).join('');
  }
}
racine.addEventListener('click', (ev) => {
  const b = ev.target.closest('.bvp-opt');
  if (b) {
    const c = client.categories[b.dataset.c];
    const o = c.options[b.dataset.o];
    for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b);
    const zone = $(`[data-precision="${b.dataset.c}"]`);
    zone.hidden = !o.texte;
    choix[c.titre] = { nom: o.nom, precision: o.texte ? zone.querySelector('input').value.trim() : '' };
    b.closest('[data-etape]').querySelector('.bvp-error').hidden = true;
    note(600, 0.05, 0.025);
  }
  const vers = ev.target.closest('[data-vers]')?.dataset.vers;
  if (!vers) return;
  const ici = ev.target.closest('[data-etape]');
  const oubli = ici.querySelector('.bvp-error');
  const manque = (etape) => client.categories.some((c) => c.etape === etape && !choix[c.titre]);
  if (Number(vers) > Number(ici.dataset.etape) && oubli) {
    const texte = ici.dataset.etape === '2' ? (manque('esthetique') ? 'Choisis une option dans chaque catégorie esthétique.' : '')
      : manque('livraison') ? 'Choisis une option dans chaque catégorie de livraison.' : atelier.lieu.value.trim() ? '' : 'Indique un lieu de livraison.';
    erreur(oubli, texte);
    if (texte) return;
  }
  aller(Number(vers));
});
racine.addEventListener('input', (ev) => {
  const i = ev.target.closest('[data-precision]')?.dataset.precision;
  if (i !== undefined) choix[client.categories[i].titre].precision = ev.target.value.trim();
});
atelier.mecano.addEventListener('change', () => {
  for (const k of ['principale', 'secondaire', 'nacrage']) { atelier[k].disabled = atelier.mecano.checked; if (atelier.mecano.checked) atelier[k].value = ''; }
});

function recapituler() {
  const teinte = (k) => atelier[k].value.trim() || 'non précisé';
  const lignes = [
    ['Client', client.nom], ['Code VIP', client.code],
    ['Couleurs', atelier.mecano.checked ? 'Carte blanche mécano' : `Principale : ${teinte('principale')} | Secondaire : ${teinte('secondaire')} | Nacrage : ${teinte('nacrage')}`],
    ...client.categories.map((c) => [c.titre, [choix[c.titre].nom, choix[c.titre].precision].filter(Boolean).join(' — ')]),
    ['Lieu livraison', atelier.lieu.value.trim()], ['Full Performance', FULL_PERF], ['Concierge', atelier.concierge.value.trim() || 'Aucune demande spéciale'],
  ];
  $('.bvp-summary').innerHTML = lignes.map(([k, v]) => `<div class="item"><div class="k">${e(k)}</div><div class="v">${e(v)}</div></div>`).join('');
}
atelier.concierge.addEventListener('input', recapituler);

entree.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const ou = entree.querySelector('.bvp-error');
  const bouton = entree.querySelector('button');
  erreur(ou, '');
  bouton.disabled = true;
  const r = await demander('entrer', { nom: entree.nom.value, code: entree.code.value });
  bouton.disabled = false;
  if (!r.ok) { erreur(ou, r.message); return; }
  client = r;
  $('.bvp-ok').textContent = r.numero;
  atelier.client.value = r.nom;
  atelier.codeVip.value = r.code;
  dessinerCategories();
  $('.bvp-vip-screen').hidden = true;
  atelier.hidden = false;
  aller(1);
});

atelier.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const ou = etapes[3].querySelector('.bvp-error');
  const bouton = etapes[3].querySelector('[type=submit]');
  if (etapes[3].hidden || bouton.disabled) return;
  if (!atelier.accord.checked) { erreur(ou, 'Confirme la transmission à l’atelier VIP.'); return; }
  erreur(ou, '');
  bouton.disabled = true;
  const r = await demander('envoyer', {
    nom: client.nom, code: client.code, numero: client.numero, choix, lieu: atelier.lieu.value, concierge: atelier.concierge.value,
    couleurs: { mecano: atelier.mecano.checked, principale: atelier.principale.value, secondaire: atelier.secondaire.value, nacrage: atelier.nacrage.value },
  });
  bouton.disabled = false;
  if (!r.ok) { erreur(ou, r.message); return; }
  atelier.hidden = true;
  const merci = $('.bvp-merci');
  merci.hidden = false;
  merci.focus();
  note(880, 0.12, 0.05);
});

if (!service) { erreur(entree.querySelector('.bvp-error'), 'Le portail VIP est fermé pour le moment. Reviens un peu plus tard.'); entree.querySelector('button').disabled = true; }
