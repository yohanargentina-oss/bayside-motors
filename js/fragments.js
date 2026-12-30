// Le jeu des fragments : ticket à gratter, collection, forge, échange et classement. Le service décide de tout, la page montre.
import { adresse, e } from '../gabarits/accueil.mjs?v=1b456ced';

const { base, service } = window.BAYSIDE;
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FERME = 'Le jeu des fragments est fermé pour le moment. Gardez vos codes et revenez plus tard.';
const url = (chemin) => adresse(chemin, base);
// La reprise a rangé chaque image en deux tailles ; une image envoyée depuis les réglages n'en a qu'une.
const petite = (chemin) => url(chemin.replace(/^(images\/fragments\/.+)-900\.webp$/, '$1-300.webp'));
const vignette = (chemin, taille = petite) => (chemin ? `<img src="${e(taille(chemin))}" alt="" loading="lazy">` : '');
let jeu = {};

async function appeler(chemin, corps, coupure = 'La connexion s’est coupée. Vérifiez votre connexion, puis réessayez.') {
  if (!service) throw new Error(FERME);
  let r;
  try {
    const rep = await fetch(`${service}/api/fragments/${chemin}`, corps && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
    r = await rep.json();
  } catch { throw new Error(coupure); }
  if (!r.ok) throw Object.assign(new Error(r.message || 'Le jeu n’a pas répondu. Réessayez dans un instant.'), { code: r.code });
  return r;
}

// Un formulaire : son bouton attend la réponse, ses refus s'affichent dessous.
function brancher(carte, envoyer) {
  const form = carte.querySelector('form');
  const mot = carte.querySelector('.mot');
  if (!service) mot.textContent = FERME;
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const b = form.querySelector('[type=submit]');
    if (b.disabled) return;
    b.disabled = true;
    mot.textContent = '';
    try { await envoyer(Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()])), form); } catch (err) { mot.textContent = err.message; }
    b.disabled = false;
  });
}

/* ------------------------------------------------ sons */

let audio;
const contexte = () => { try { audio ??= new AudioContext(); } catch { /* sans son */ } return audio; };

function notes(liste) {
  const c = contexte();
  if (!c) return;
  for (const { hz, a = 0, duree, volume, montee = 0 } of liste) {
    const t = c.currentTime + a;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.value = hz;
    g.gain.setValueAtTime(montee ? 0.0001 : volume, t);
    if (montee) g.gain.exponentialRampToValueAtTime(volume, t + montee);
    g.gain.exponentialRampToValueAtTime(montee ? 0.0001 : 0.001, t + duree);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + duree + 0.1);
  }
}

function sonVictoire() {
  if (jeu.sonVictoire) { const a = new Audio(url(jeu.sonVictoire)); a.volume = 0.7; a.play().catch(() => {}); return; }
  notes([523.25, 659.25, 783.99, 1046.5].map((hz, i) => ({ hz, a: i * 0.12, duree: 0.5, volume: 0.12 })));
}
// Un accord posé pour l'échange : la fanfare reste au véhicule complété.
const sonEchange = () => notes([523.25, 659.25, 783.99].map((hz) => ({ hz, duree: 1.8, volume: 0.06, montee: 0.06 })));

const grattage = {
  jouer() {
    if (this.arret) return;
    if (jeu.sonGrattage) {
      this.fichier ??= Object.assign(new Audio(url(jeu.sonGrattage)), { loop: true, volume: 0.5 });
      this.fichier.currentTime = 0;
      this.fichier.play().catch(() => {});
      this.arret = () => this.fichier.pause();
      return;
    }
    const c = contexte();
    if (!c) return;
    const bruit = c.createBufferSource();
    bruit.buffer = c.createBuffer(1, c.sampleRate / 2, c.sampleRate);
    const d = bruit.buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.3;
    bruit.loop = true;
    const filtre = Object.assign(c.createBiquadFilter(), { type: 'bandpass' });
    filtre.frequency.value = 2500;
    filtre.Q.value = 0.8;
    const g = c.createGain();
    g.gain.value = 0.15;
    bruit.connect(filtre).connect(g).connect(c.destination);
    bruit.start();
    this.arret = () => { g.gain.setTargetAtTime(0, c.currentTime, 0.05); bruit.stop(c.currentTime + 0.2); };
  },
  taire() { this.arret?.(); this.arret = null; },
};

/* ------------------------------------------------ fêtes */

function confettis(dans) {
  if (calme) return;
  const toile = Object.assign(document.createElement('canvas'), { className: 'confettis', width: innerWidth, height: innerHeight });
  dans.prepend(toile);
  const c = toile.getContext('2d');
  const couleurs = ['#c9a24a', '#fff', '#f1c40f', '#e74c3c', '#3498db', '#9b59b6', '#2ecc71'];
  const h = (n) => (Math.random() - 0.5) * n;
  const bouts = Array.from({ length: 120 }, () => ({
    x: innerWidth / 2 + h(200), y: innerHeight * 0.4, vx: h(14), vy: -Math.random() * 12 - 4, l: 6 + Math.random() * 6, h: 4 + Math.random() * 4,
    couleur: couleurs[Math.floor(Math.random() * couleurs.length)], tour: h(Math.PI * 2), vtour: h(0.3), poids: 0.18 + Math.random() * 0.08,
  }));
  let image = 0;
  (function dessiner() {
    if (++image > 180 || !toile.isConnected) { toile.remove(); return; }
    c.clearRect(0, 0, toile.width, toile.height);
    c.globalAlpha = Math.min(1, (180 - image) / 40);
    for (const b of bouts) {
      b.x += b.vx; b.vy += b.poids; b.y += b.vy; b.vx *= 0.99; b.tour += b.vtour;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.tour);
      c.fillStyle = b.couleur;
      c.fillRect(-b.l / 2, -b.h / 2, b.l, b.h);
      c.restore();
    }
    requestAnimationFrame(dessiner);
  }());
}

function fete(contenu, bouton, apres = () => {}) {
  const d = Object.assign(document.createElement('dialog'), { className: 'fete', innerHTML: `<div class="fete-carte">${contenu}<button class="or" type="button">${bouton}</button></div>` });
  document.body.append(d);
  d.querySelector('button').addEventListener('click', () => d.close());
  d.addEventListener('close', () => { d.remove(); apres(); });
  d.showModal();
  confettis(d);
}

// Une vidéo qui ne se lance pas, ou trop longue, ne retient jamais le résultat.
function jouerVideo(scene, chemin) {
  return new Promise((fini) => {
    const v = Object.assign(document.createElement('video'), { src: url(chemin), muted: true, playsInline: true });
    scene.replaceChildren(v);
    v.addEventListener('ended', fini);
    v.addEventListener('error', fini);
    setTimeout(fini, 8000);
    v.play().catch(fini);
  });
}

/* ------------------------------------------------ ticket à gratter */

function peindre(toile) {
  const { width: l, height: h } = Object.assign(toile, { width: toile.clientWidth, height: toile.clientHeight });
  const c = toile.getContext('2d', { willReadFrequently: true });
  const g = c.createLinearGradient(0, 0, l, h);
  [[0, '#c0c0c0'], [0.55, '#8d8d8d'], [1, '#d9d9d9']].forEach(([p, x]) => g.addColorStop(p, x));
  c.fillStyle = g;
  c.fillRect(0, 0, l, h);
  c.save();
  c.translate(-h, 0);
  c.rotate(-Math.PI / 10);
  c.fillStyle = 'rgba(255,255,255,.042)';
  for (let x = -l; x < l * 2; x += 14) c.fillRect(x, 0, 6, h * 3);
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.04)';
  for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(Math.random() * l, Math.random() * h, 10 + Math.random() * 24, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = 'rgba(15,15,15,.78)';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `${Math.max(16, Math.round(Math.min(l, h) * 0.24))}px "Bebas Neue", sans-serif`;
  c.fillText('GRATTE ICI', l / 2, h / 2);
  c.globalCompositeOperation = 'destination-out';
  return c;
}

const carteFragment = (f, badge) => `<div class="gain">${badge}${vignette(f.image)}<p class="gain-nom">Fragment ${e(f.numero)}</p><p>${e(f.vehicule)}</p></div>`;

function montrerTicket(zone, r) {
  const badge = r.doublon ? '<span class="badge doublon" title="Vous possédez déjà ce fragment">DOUBLON</span>' : '<span class="badge neuf" title="Nouveau fragment débloqué !">NEW</span>';
  zone.innerHTML = `<div class="ticket${r.doublon ? ' en-double' : ''}">
    <div class="ticket-haut">${jeu.titreTicket ? `<img src="${e(url(jeu.titreTicket))}" alt="Ticket à gratter">` : 'TICKET À GRATTER'}</div>
    <div class="grattoir"><div class="dessous" inert>${carteFragment(r.fragment, badge)}</div><canvas></canvas></div>
    <p class="consigne">Code valide. Gratte pour découvrir ton fragment.</p>
    <button class="sans-gratter" type="button">Montrer mon fragment sans gratter</button>
  </div>
  <p class="vh" role="status"></p>`;
  const toile = zone.querySelector('canvas');
  let c = peindre(toile);
  let enfonce = false;
  let vu = 0;
  const taille = new ResizeObserver(() => { if (toile.clientWidth && toile.clientWidth !== toile.width) c = peindre(toile); });
  taille.observe(toile);

  function reveler() {
    if (!toile.isConnected) return;
    taille.disconnect();
    grattage.taire();
    toile.remove();
    zone.querySelector('.consigne').remove();
    zone.querySelector('.sans-gratter').remove();
    zone.querySelector('.dessous').inert = false;
    zone.querySelector('[role=status]').textContent = r.message;
    if (!r.complet) return;
    sonVictoire();
    fete(`<h2>INCROYABLE !</h2><p>Tu as complété le véhicule</p><p class="fete-nom">${e(r.fragment.vehicule)}</p>${vignette(r.imageVehicule, url)}`, 'Célébrer');
  }
  function gratter(ev) {
    const b = toile.getBoundingClientRect();
    c.beginPath();
    c.arc((ev.clientX - b.left) * (toile.width / b.width), (ev.clientY - b.top) * (toile.height / b.height), 25, 0, Math.PI * 2);
    c.fill();
    if (Date.now() - vu < 100) return;
    vu = Date.now();
    const { data } = c.getImageData(0, 0, toile.width, toile.height);
    let vides = 0;
    for (let i = 3; i < data.length; i += 48) if (!data[i]) vides++;
    if (vides / (data.length / 48) >= 0.35) reveler();
  }
  toile.addEventListener('pointerdown', (ev) => { ev.preventDefault(); toile.setPointerCapture(ev.pointerId); enfonce = true; grattage.jouer(); gratter(ev); });
  toile.addEventListener('pointermove', (ev) => { if (enfonce) gratter(ev); });
  for (const fin of ['pointerup', 'pointercancel']) toile.addEventListener(fin, (ev) => { if (!enfonce) return; enfonce = false; grattage.taire(); vu = 0; if (fin === 'pointerup') gratter(ev); });
  zone.querySelector('.sans-gratter').addEventListener('click', reveler);
}

function pageGratter(carte) {
  const form = carte.querySelector('form');
  const bouton = form.querySelector('.agir');
  const pret = () => { bouton.hidden = form.nom.value.trim().length < 3 || form.code.value.trim().length < 3; };
  form.addEventListener('input', pret);
  pret();
  brancher(carte, async (d) => {
    if (d.nom.length < 3 || d.code.length < 3) throw new Error('Nom et code (min 3 caractères).');
    const r = await appeler('gratter', d, 'La connexion s’est coupée avant la réponse. Affichez votre collection plus bas : si un nouveau fragment y est, votre code a bien servi.');
    montrerTicket(carte.querySelector('.ticket-zone'), r);
    form.code.value = '';
    pret();
    carte.querySelector('.ticket').scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' });
  });
}

/* ------------------------------------------------ collection */

const BADGES = {
  echange: '<span class="genre echange" title="À obtenir uniquement par échange">Échange uniquement</span>',
  forge: '<span class="genre forge" title="À créer uniquement à la forge">Forge uniquement</span>',
};

function dessinerCollection(c) {
  const rappel = (genre, { possedes, total }, suite) => (total ? `<p class="rappel ${genre}"><strong>Vos fragments ${genre === 'echange' ? 'échange' : 'forge'}</strong> <b>${possedes}/${total} obtenus</b> <em>— ${suite}</em></p>` : '');
  return `${rappel('echange', c.echange, "à obtenir uniquement par échange lors d'événements")}${rappel('forge', c.forge, `à créer uniquement à la forge (${c.coutForge} doublons → 1 fragment)`)}
    ${c.vehicules.map((v) => `<section class="vehicule"><header><h3>${e(v.nom)}</h3><span>${v.possedes}/${v.nombre} fragments</span></header>
      <div class="barre" aria-hidden="true"><i style="width:${(v.possedes / v.nombre) * 100}%"></i></div>
      <ul class="grille">${v.fragments.map((f, i) => `<li class="${f.q ? '' : 'manque'}">${f.q > 1 ? `<span class="combien" title="Vous possédez ${f.q} exemplaire(s)">x${f.q}</span>` : ''}
        <span class="cadre">${vignette(f.image)}</span><div><p>Fragment ${i + 1}${f.q ? '' : '<span class="vh"> (pas encore obtenu)</span>'}</p>${BADGES[f.genre] ?? ''}</div></li>`).join('')}</ul></section>`).join('')}`;
}

function pageCollection(carte) {
  const vue = carte.querySelector('.vue');
  brancher(carte, async ({ nom }) => {
    if (!nom) throw new Error('Veuillez entrer votre nom.');
    vue.innerHTML = '';
    try { vue.innerHTML = dessinerCollection((await appeler('collection', { nom })).collection); } catch (err) {
      throw err.code === 'inconnu' ? new Error('Aucun fragment trouvé pour ce nom.') : err;
    }
  });
}

/* ------------------------------------------------ forge */

// Sans vidéo réglée : un orbe grandit, seize éclats le rejoignent, puis il éclate.
function animerForge(scene) {
  if (jeu.videoForge && !calme) return jouerVideo(scene, jeu.videoForge);
  if (calme) return Promise.resolve();
  const eclats = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const r = 110 + Math.random() * 40;
    return `<i style="--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;animation-delay:${Math.random() * 0.5}s"></i>`;
  }).join('');
  scene.innerHTML = `<div class="orbe"><b></b><s></s><s></s>${eclats}<u></u></div>`;
  return new Promise((fini) => { setTimeout(fini, 2200); });
}

function dessinerStock(c) {
  const doublons = c.vehicules.flatMap((v) => v.fragments.flatMap((f, i) => (f.genre || f.q < 2 ? [] : Array.from({ length: f.q - 1 }, (_, k) => ({ cle: v.cle, nom: v.nom, n: i + 1, image: f.image, k: k + 1, sur: f.q - 1 })))));
  return `<p class="compte">Sélection : <span>0</span> / ${c.coutForge} — cliquez sur les fragments à sacrifier</p>${doublons.length ? `
    <div class="doublons">${doublons.map((d) => `<button type="button" aria-pressed="false" data-fragment="${e(`${d.cle}|${d.n}`)}" title="${e(`${d.nom} — Fragment ${d.n}${d.sur > 1 ? ` [Exemplaire ${d.k}/${d.sur}]` : ''}`)}">
      <span class="cadre">${vignette(d.image)}</span><b>${e(d.nom)}</b><small>Fragment ${d.n}</small>${d.sur > 1 ? `<span class="combien">#${d.k}</span>` : ''}</button>`).join('')}</div>
    <div class="forger" hidden><button type="button" data-mode="manquant">Forger un fragment manquant</button>${c.resteForge ? '<button type="button" data-mode="forge">Forger un fragment de forge</button>' : ''}</div>`
    : '<p>Vous n\'avez pas encore de doublons à sacrifier. Grattez des tickets pour en accumuler !</p>'}`;
}

function pageForge(carte) {
  const vue = carte.querySelector('.vue');
  const mot = carte.querySelector('.mot');
  const scene = carte.querySelector('.scene');
  let nom = '';
  let cout = 0;
  let occupe = false;
  const choisis = () => [...vue.querySelectorAll('[aria-pressed=true]')];
  const montrer = (c) => { cout = c.coutForge; vue.innerHTML = dessinerStock(c); };

  brancher(carte, async (d) => {
    if (occupe) return;
    if (!d.nom) throw new Error('Veuillez entrer votre nom.');
    vue.innerHTML = '';
    scene.innerHTML = '';
    montrer((await appeler('collection', { nom: d.nom })).collection);
    nom = d.nom; // le nom affiché dans le champ peut changer après
  });

  vue.addEventListener('click', async (ev) => {
    const doublon = ev.target.closest('[data-fragment]');
    if (doublon) {
      doublon.setAttribute('aria-pressed', doublon.getAttribute('aria-pressed') !== 'true');
      const n = choisis().length;
      vue.querySelector('.compte span').textContent = n;
      vue.querySelector('.forger').hidden = n !== cout;
      return;
    }
    const b = ev.target.closest('[data-mode]');
    if (!b || occupe) return;
    occupe = true;
    mot.textContent = '';
    vue.hidden = true;
    scene.scrollIntoView({ block: 'center', behavior: calme ? 'auto' : 'smooth' });
    // L'animation et la demande partent ensemble : le résultat attend la fin des deux.
    const reponse = appeler('forger', { nom, mode: b.dataset.mode, fragments: choisis().map((x) => x.dataset.fragment) },
      'La connexion s’est coupée avant la réponse. Affichez vos doublons à nouveau : s’il en manque, la forge a bien eu lieu et le fragment est dans votre collection.').catch((err) => err);
    await animerForge(scene);
    const r = await reponse;
    vue.hidden = false;
    occupe = false;
    if (r instanceof Error) { scene.innerHTML = ''; mot.textContent = r.message; return; }
    montrer(r.collection);
    mot.textContent = r.message;
    scene.innerHTML = `<div class="forge-gain"><p class="forge-mot">✨ Fragment forgé !</p>${carteFragment(r.fragment, r.fragment.seulementForge ? '<span class="badge rare">FORGE ONLY</span>' : '<span class="badge neuf">NEW</span>')}</div>`;
  });
}

/* ------------------------------------------------ échange */

function pageEchange(carte) {
  const form = carte.querySelector('form');
  const mot = carte.querySelector('.mot');
  const attente = carte.querySelector('.attente');
  const scene = carte.querySelector('.scene');
  const remettre = () => { attente.hidden = true; form.hidden = false; scene.innerHTML = ''; mot.textContent = ''; };

  if (service) {
    appeler('joueurs').then(({ joueurs }) => {
      const options = joueurs.map((j) => `<option value="${e(j.id)}">${e(j.nom)}</option>`).join('');
      form.querySelectorAll('select').forEach((s) => s.insertAdjacentHTML('beforeend', options));
    }).catch(() => { mot.textContent = 'La liste des joueurs n’a pas pu se charger. Rechargez la page pour choisir votre nom.'; });
  }

  const liste = (titre, sens, l) => (l.length ? `<section class="${sens}"><h3>${titre}</h3><ul>${l.map((f) => `<li><span class="cadre">${vignette(f.image)}</span><p><strong>${e(f.vehicule)}</strong><br>Fragment ${e(f.numero)}</p></li>`).join('')}</ul></section>` : '');

  async function conclure(r) {
    attente.hidden = true;
    if (jeu.videoEchange && !calme) await jouerVideo(scene, jeu.videoEchange);
    scene.innerHTML = '';
    sonEchange();
    fete(`<h2>ÉCHANGE RÉUSSI !</h2><p>Échange conclu entre</p><p class="fete-nom">${e(r.joueur)} ⇆ ${e(r.partenaire)}</p>
      <div class="fete-listes">${liste('Vous avez donné', 'donne', r.donnes)}${liste('Vous avez reçu', 'recu', r.recus)}</div>`, 'Faire un nouvel échange', remettre);
  }

  // Un regard toutes les 5 secondes, et seulement quand la page est devant les yeux.
  async function suivre(demande) {
    for (;;) {
      await new Promise((r) => { setTimeout(r, 5000); });
      if (document.hidden) await new Promise((r) => { document.addEventListener('visibilitychange', r, { once: true }); });
      const r = await appeler(`echange?demande=${encodeURIComponent(demande)}`).catch(() => ({})); // une coupure : on regarde à nouveau au tour suivant
      if (r.fait) { conclure(r); return; }
      if (r.retiree) { remettre(); mot.textContent = 'Votre demande n’est plus en attente : l’organisateur l’a retirée, ou vous en avez préparé une autre. Préparez l’échange à nouveau si vous voulez toujours le faire.'; return; }
    }
  }

  brancher(carte, async (d) => {
    if (!d.joueur) throw new Error('Veuillez sélectionner votre nom.');
    if (!d.partenaire) throw new Error('Veuillez choisir un partenaire.');
    const r = await appeler('echange', { ...d, joueur: Number(d.joueur), partenaire: Number(d.partenaire) });
    form.hidden = true;
    carte.querySelector('.attente-noms').textContent = `${r.joueur} ⇆ ${r.partenaire}`;
    attente.hidden = false;
    suivre(r.demande);
  });
}

/* ------------------------------------------------ classement */

async function pageClassement(page) {
  const mot = page.querySelector('.mot');
  try {
    const r = await appeler('classement');
    mot.textContent = '';
    const pastille = (classe, titre, icone, texte) => `<span class="${classe}" title="${titre}"><i aria-hidden="true">${icone}</i> <span class="vh">${titre} : </span>${texte}</span>`;
    page.querySelector('.vue').innerHTML = `<div class="totaux"><p>Total de tickets utilisés : <strong>${r.total}</strong></p>${r.meilleur ? `<p>Meilleur utilisateur : <b>${e(r.meilleur.nom)}</b> avec ${r.meilleur.tickets} tickets 🎫</p>` : ''}</div>
      ${r.joueurs.length ? `<ol class="rangs">${r.joueurs.map((j, i) => `<li><span class="rang${i < 3 ? ` m${i + 1}` : ''}">${i + 1}</span><div>
        <header><h2>${e(j.nom)}</h2><p class="scores">${pastille('', 'Tickets utilisés', '🎫', j.tickets)}${pastille('complets', 'Véhicules complétés', '🏁', `${j.completes}/${r.vehicules}`)}${pastille('reunis', 'Fragments collectés', '★', j.fragments)}</p></header>
        <p class="pilules">${j.parVehicule.map((v) => { const fini = v.possedes >= v.necessaires; return `<span class="${fini ? 'fini' : ''}">${e(v.nom)} <strong>${v.possedes}/${v.necessaires}</strong>${fini ? ' ✓' : ''}</span>`; }).join('') || '<em>Aucun fragment gagné</em>'}</p></div></li>`).join('')}</ol>` : '<p class="vide">Aucun joueur pour le moment.</p>'}`;
  } catch (err) { mot.textContent = err.message; }
}

/* ------------------------------------------------ départ */

const PAGES = { gratter: pageGratter, collection: pageCollection, forge: pageForge, echange: pageEchange, classement: pageClassement };
for (const [id, lancer] of Object.entries(PAGES)) { const el = document.getElementById(id); if (el) lancer(el); }

// Sons, vidéos et image du ticket : sans eux, le jeu garde ses sons et ses animations de secours.
if (service && !document.getElementById('classement')) {
  appeler('jeu').then((r) => {
    jeu = r;
    const intro = document.querySelector('#forge .intro');
    if (intro) intro.innerHTML = `Sacrifiez <strong>${Number(r.coutForge)} fragments doublons</strong> pour forger un fragment manquant${r.forgeRare ? ' ou un fragment de forge rare' : ''}.`;
  }).catch(() => {});
}
