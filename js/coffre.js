import { adresse, e } from '../gabarits/accueil.mjs?v=aae49d03';
import { brancherCaisse, classe, confettis, hasard } from './caisse.js?v=aae49d03';

const { base, service } = window.BAYSIDE;
const rouleau = document.querySelector('.rouleau');
const piste = rouleau.querySelector('ol');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const son = new Audio(`${base}/medias/coffre-son.mp3`);
const REBOND = { common: 18, rare: 18, epic: 26, special: 38 };
let lots = [];
if (service) fetch(`${service}/api/coffre/lots`).then((r) => r.json()).then((r) => { lots = r.lots || []; }).catch(() => {});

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

brancherCaisse({
  jeu: 'coffre',
  fermee: 'La caisse est fermée pour le moment. Gardez votre code et revenez plus tard.',
  montrer: derouler,
  phrase(lot, nom) {
    const quoi = `<strong>${e(lot.nom)}</strong>`;
    return `${lot.rarete === 'special' ? `<p>🎉 Félicitations, vous avez remporté un lot légendaire !<br>${quoi} 🎉</p>` : `<p>Félicitations ${e(nom)} ! Vous avez obtenu : ${quoi}</p>`}<small>Votre gain est noté au garage. Venez le chercher à Paleto Bay.</small>`;
  },
});
