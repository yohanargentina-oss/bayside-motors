import { blocs, carteAvis, promo } from '../gabarits/accueil.mjs?v=28fab4b4';
import { elements, frais, pareils } from './frais.js?v=28fab4b4';

// Une promo dont la date est passée disparaît d'elle-même, même si personne n'a touché au site.
const aujourdhui = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());
const enCours = (s) => !(s.dataset.fin && aujourdhui > s.dataset.fin);
for (const s of document.querySelectorAll('.promo')) if (!enCours(s)) s.remove();

const { base } = window.BAYSIDE;
frais('accueil.json').then((c) => {
  if (!c) return;
  const avant = [...document.querySelectorAll('main > .promo, main > .bloc')];
  const apres = elements(promo(c.promo, base) + blocs(c.blocs, base)).filter(enCours);
  if (pareils(avant, apres)) return;
  document.querySelector('.tapis').before(...apres);
  for (const s of avant) s.remove();
});
frais('avis.json').then((avis) => {
  const liste = document.querySelector('.tapis ul');
  if (!Array.isArray(avis)) return;
  const apres = elements(avis.slice(0, 10).map(carteAvis).join(''));
  if (!pareils([...liste.children], apres)) liste.replaceChildren(...apres);
});

const video = document.querySelector('.entete video');
if (video && matchMedia('(prefers-reduced-motion: reduce)').matches) { video.removeAttribute('autoplay'); video.pause(); }
// Les avis se glissent aussi à la souris, comme au doigt.
const tapis = document.querySelector('.tapis ul');
if (tapis) {
  let depart = null;
  tapis.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse') { depart = { x: ev.clientX, s: tapis.scrollLeft }; tapis.setPointerCapture(ev.pointerId); tapis.classList.add('tire'); } });
  tapis.addEventListener('pointermove', (ev) => { if (depart) tapis.scrollLeft = depart.s + depart.x - ev.clientX; });
  for (const fin of ['pointerup', 'pointercancel']) tapis.addEventListener(fin, () => { depart = null; tapis.classList.remove('tire'); });
}
