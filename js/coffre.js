import { adresse, e } from '../gabarits/accueil.mjs?v=6b82e957';
import { brancherCaisse, classe, confettis, hasard } from './caisse.js?v=6b82e957';

const { base, service } = window.BAYSIDE;
const rouleau = document.querySelector('.rouleau');
const piste = rouleau.querySelector('ol');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const son = new Audio(`${base}/medias/coffre-son.mp3`);
const REBOND = { common: 18, rare: 18, epic: 26, special: 38 };
const TOUR = 14; // cartes d'un tour d'attente
const VITESSE = 1.8; // pixels par milliseconde pendant l'attente
let lots = [];
let attente = null; // { cartes, tour, roue } tant que le service n'a pas répondu
if (service) {
  fetch(`${service}/api/coffre/lots`).then((r) => r.json()).then((r) => {
    lots = r.lots || [];
    for (const l of lots) if (l.image) new Image().src = adresse(l.image, base); // prêtes avant le clic
  }).catch(() => {});
}

const carte = (l) => `<li class="${classe(l.rarete)}">${l.image ? `<img src="${e(adresse(l.image, base))}" alt="">` : ''}${e(l.nom)}</li>`;
const vers = (x) => ({ transform: `translateX(${-x}px)` });
const vider = () => { piste.getAnimations().forEach((a) => a.cancel()); piste.innerHTML = ''; attente = null; };

// Au clic : la roue tourne en boucle jusqu'à la réponse du service.
function lancer() {
  vider();
  son.currentTime = 0;
  son.loop = true;
  son.play().catch(() => {});
  if (!lots.length || calme) return;
  const cartes = Array.from({ length: TOUR }, () => hasard(lots));
  piste.innerHTML = [...cartes, ...cartes].map(carte).join('');
  const tour = piste.children[TOUR].offsetLeft - piste.children[0].offsetLeft;
  attente = { cartes, tour, roue: piste.animate([vers(0), vers(tour)], { duration: tour / VITESSE, iterations: Infinity }) };
}

function arreter() {
  vider();
  son.pause();
}

// Le lot est déjà tiré et noté par le service : le rouleau ne fait que le montrer, en partant de là où il tourne.
async function derouler(lot) {
  const tous = lots.length ? lots : [lot];
  const beaux = tous.filter((l) => l.rarete !== 'common');
  const debut = attente ? [...attente.cartes, ...attente.cartes] : [];
  const depart = attente ? ((attente.roue.currentTime ?? 0) * VITESSE) % attente.tour : 0;
  const suite = [...debut, ...Array.from({ length: 28 }, () => hasard(tous))];
  const place = (debut.length ? debut.length + 4 : 20) + Math.floor(Math.random() * 5);
  suite[place] = lot;
  if (beaux.length && Math.random() < 0.5) suite[place + hasard([-1, 1])] = hasard(beaux);
  if (attente) piste.insertAdjacentHTML('beforeend', suite.slice(debut.length).map(carte).join(''));
  else piste.innerHTML = suite.map(carte).join('');
  const li = piste.children[place];
  const but = li.offsetLeft + li.offsetWidth / 2 + (Math.random() * 0.3 - 0.15) * 206 - rouleau.clientWidth / 2;
  const aller = (de, a, duration, easing = 'cubic-bezier(.37,0,.63,1)') => piste.animate([vers(de), vers(a)], { duration: calme ? 0 : duration, easing, fill: 'forwards' }).finished;
  const rebond = REBOND[lot.rarete] ?? 18;
  // La courbe commence à la vitesse de l'attente : l'œil ne voit pas le passage.
  const pente = Math.min(1, (0.3 * VITESSE * 4200) / (but - depart));
  const arrivee = aller(depart, but, 4200, attente ? `cubic-bezier(.3,${pente.toFixed(3)},.5,1)` : undefined);
  attente?.roue.cancel();
  attente = null;
  await arrivee;
  await aller(but, but + rebond, 200);
  await aller(but + rebond, but, 200);
  son.pause();
  li.classList.add('gagnant');
  if (lot.rarete === 'special' && !calme) confettis(li);
}

brancherCaisse({
  jeu: 'coffre',
  fermee: 'La caisse est fermée pour le moment. Gardez votre code et revenez plus tard.',
  avant: lancer,
  renonce: arreter,
  montrer: derouler,
  phrase(lot, nom) {
    const quoi = `<strong>${e(lot.nom)}</strong>`;
    return `${lot.rarete === 'special' ? `<p>🎉 Félicitations, vous avez remporté un lot légendaire !<br>${quoi} 🎉</p>` : `<p>Félicitations ${e(nom)} ! Vous avez obtenu : ${quoi}</p>`}`;
  },
});
