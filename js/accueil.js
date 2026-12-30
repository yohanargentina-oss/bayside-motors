// Une promo dont la date est passée disparaît d'elle-même, même si personne n'a touché au site.
const promo = document.querySelector('.promo[data-fin]');
if (promo) {
  const aujourdhui = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());
  if (aujourdhui > promo.dataset.fin) promo.remove();
}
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
