import { adresse, e } from '../gabarits/accueil.mjs?v=1b456ced';
import { brancherCaisse, confettis } from './caisse.js?v=1b456ced';

const { base, service } = window.BAYSIDE;
const cadre = document.querySelector('.caverne-film');
const film = cadre.querySelector('video');
let videos = {};
if (service) fetch(`${service}/api/caverne`).then((r) => r.json()).then((r) => { videos = r.videos || {}; }).catch(() => {});

brancherCaisse({
  jeu: 'caverne',
  fermee: 'La Caverne est fermée pour le moment. Gardez votre code et revenez plus tard.',
  // Le film de la rareté se joue avant le gain. Sans film, ou s'il ne se lit pas, le gain s'affiche tout de suite.
  async montrer(lot) {
    const src = videos[lot.rarete] || videos.common;
    if (!src) return;
    cadre.hidden = false;
    await new Promise((fini) => {
      film.onended = film.onerror = fini;
      film.src = adresse(src, base);
      film.play().catch(fini);
    });
    cadre.hidden = true;
  },
  phrase(lot, nom) {
    return `${lot.image ? `<img src="${e(adresse(lot.image, base))}" alt="">` : ''}<p>${lot.rarete === 'special' ? 'Félicitations, vous avez remporté un lot légendaire!' : `Félicitations ${e(nom)} ! Vous avez obtenu : `}<br>${e(lot.nom)}</p>`;
  },
  apres(lot, gain) { if (lot.rarete === 'special') confettis(gain, { nombre: 80, salves: 3 }); },
});
