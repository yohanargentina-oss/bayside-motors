const liseuse = document.querySelector('.liseuse');
const pages = JSON.parse(liseuse.dataset.pages);
const son = new Audio(`${window.BAYSIDE.base}/medias/magazine-page.mp3`);
let n = 0;
function montrer(i, bruit = true) {
  if (i < 0 || i >= pages.length) return;
  n = i;
  const vue = liseuse.querySelector('img');
  vue.src = pages[n];
  vue.alt = `Page ${n + 1} du magazine`;
  liseuse.querySelector('p').textContent = `${n + 1} / ${pages.length}`;
  liseuse.querySelector('[data-pas="-1"]').disabled = n === 0;
  liseuse.querySelector('[data-pas="1"]').disabled = n === pages.length - 1;
  if (bruit) { son.currentTime = 0; son.play().catch(() => {}); }
}
document.querySelector('.couverture button').addEventListener('click', () => { montrer(0); liseuse.showModal(); });
liseuse.addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (b?.dataset.pas) montrer(n + Number(b.dataset.pas));
  else if (b) liseuse.close();
});
liseuse.addEventListener('keydown', (ev) => {
  if (ev.key === 'ArrowRight') montrer(n + 1);
  if (ev.key === 'ArrowLeft') montrer(n - 1);
});
