// Une promo dont la date est passée disparaît d'elle-même, même si personne n'a touché au site.
const promo = document.querySelector('.promo[data-fin]');
if (promo) {
  const aujourdhui = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());
  if (aujourdhui > promo.dataset.fin) promo.remove();
}
const video = document.querySelector('.entete video');
if (video && matchMedia('(prefers-reduced-motion: reduce)').matches) { video.removeAttribute('autoplay'); video.pause(); }
