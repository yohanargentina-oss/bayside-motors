const liseuse = document.querySelector('.liseuse');
const pages = [...document.querySelectorAll('.magazine img')];
const son = new Audio(`${window.BAYSIDE.base}/medias/magazine-page.mp3`);
let n = 0;
function montrer(i, bruit = true) {
  n = Math.max(0, Math.min(pages.length - 1, i));
  const vue = liseuse.querySelector('img');
  vue.src = pages[n].src;
  vue.alt = pages[n].alt;
  liseuse.querySelector('p').textContent = `Page ${n + 1} sur ${pages.length}`;
  liseuse.querySelector('[data-pas="-1"]').disabled = n === 0;
  liseuse.querySelector('[data-pas="1"]').disabled = n === pages.length - 1;
  if (bruit) { son.currentTime = 0; son.play().catch(() => {}); }
}
pages.forEach((p, i) => p.parentElement.addEventListener('click', () => { montrer(i, false); liseuse.showModal(); }));
liseuse.addEventListener('click', (ev) => {
  if (ev.target.dataset.pas) montrer(n + Number(ev.target.dataset.pas));
  else if ('fermer' in ev.target.dataset) liseuse.close();
});
liseuse.addEventListener('keydown', (ev) => {
  if (ev.key === 'ArrowRight' && n < pages.length - 1) montrer(n + 1);
  if (ev.key === 'ArrowLeft' && n > 0) montrer(n - 1);
});
