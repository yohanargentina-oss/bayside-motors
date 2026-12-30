const grande = document.querySelector('.fiche-grande img');
const boutons = [...document.querySelectorAll('.fiche-photos button')];
for (const b of boutons) b.addEventListener('click', () => {
  grande.removeAttribute('srcset');
  grande.src = b.dataset.src;
  boutons.forEach((x) => x.toggleAttribute('aria-current', x === b));
});
