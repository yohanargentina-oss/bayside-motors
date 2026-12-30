// La promo de la semaine et les blocs de l'accueil.
// Ce fichier sert deux fois : pour construire la page, et pour l'aperçu de la page de réglages.
// L'aperçu montre donc exactement ce qui sera en ligne.

export const e = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const prix = (n) => (n > 0 ? `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')}\u00a0$` : 'Prix sur demande');

const externe = (lien) => /^https?:\/\//i.test(lien);

// Un lien du site ou en https, rien d'autre : le contenu vient d'un formulaire.
export function adresse(lien, base) {
  const l = String(lien ?? '').trim();
  if (!l) return '';
  if (/^https:\/\//i.test(l)) return l;
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(l)) return '';
  return `${base}/${l.replace(/^\/+/, '')}`;
}

// « xxx-1280.webp » existe aussi en 480 px ; une image envoyée par les réglages n'a qu'une taille.
export function image(src, { base, alt = '', tailles = '100vw', classe = '', l, h, tot = false } = {}) {
  const source = String(src ?? '');
  if (!source) return '';
  const url = source.startsWith('blob:') || source.startsWith('data:image/') ? source : adresse(source, base);
  const jeu = /-1280\.webp$/.test(url)
    ? ` srcset="${e(url.replace('-1280.webp', '-480.webp'))} 480w, ${e(url)} 1280w" sizes="${e(tailles)}"` : '';
  const dims = l && h ? ` width="${l}" height="${h}"` : '';
  return `<img src="${e(url)}"${jeu}${dims} alt="${e(alt)}"${classe ? ` class="${classe}"` : ''}${tot ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

const paragraphes = (t) => String(t ?? '').split(/\n+/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${e(p)}</p>`).join('');

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export function dateLongue(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${+m[3] === 1 ? '1er' : +m[3]} ${MOIS[+m[2] - 1]} ${m[1]}` : '';
}

export function promo(p, base) {
  const vehicules = (p?.vehicules || []).filter((v) => v.nom);
  if (!p?.actif || !vehicules.length) return '';
  const fin = dateLongue(p.jusquau);
  const cartes = vehicules.map((v, i) => {
    const lien = adresse(v.lien, base);
    const remise = v.ancienPrix > v.prix && v.prix > 0;
    const corps = `
        ${image(v.image, { base, alt: v.nom, tailles: '(max-width: 800px) 100vw, 700px', tot: i === 0 })}
        <div class="promo-texte">
          <h3>${e(v.nom)}</h3>
          <p class="promo-prix">${remise ? `<s><span class="vh">Ancien prix : </span>${prix(v.ancienPrix)}</s> ` : ''}<strong>${prix(v.prix)}</strong></p>
          ${remise ? `<p class="promo-gain">Vous économisez ${prix(v.ancienPrix - v.prix)}</p>` : ''}
        </div>`;
    return lien ? `<a class="promo-carte" href="${e(lien)}">${corps}</a>` : `<div class="promo-carte">${corps}</div>`;
  }).join('');
  return `
  <section class="promo" id="promo" ${/^\d{4}-\d{2}-\d{2}$/.test(p.jusquau || '') ? `data-fin="${p.jusquau}"` : ''}>
    <div class="cadre">
      <header class="promo-tete"><h2>${e(p.titre || 'Promo de la semaine')}</h2>${fin ? `<p>Jusqu’au ${fin}</p>` : ''}</header>
      <div class="promo-grille n${Math.min(vehicules.length, 4)}">${cartes}</div>
    </div>
  </section>`;
}

export function blocs(liste, base) {
  return (liste || []).filter((b) => b.actif && (b.titre || b.texte || b.image)).map((b) => {
    const lien = adresse(b.bouton?.lien, base);
    return `
  <section class="bloc ${b.cote === 'droite' ? 'image-droite' : ''} ${b.image ? '' : 'sans-image'}">
    <div class="cadre">
      ${b.image ? `<figure>${image(b.image, { base, alt: b.imageAlt || b.titre, tailles: '(max-width: 800px) 100vw, 620px' })}</figure>` : ''}
      <div class="bloc-texte">
        ${b.titre ? `<h2>${e(b.titre)}</h2>` : ''}${paragraphes(b.texte)}
        ${lien && b.bouton.texte ? `<a class="bouton" href="${e(lien)}"${externe(lien) ? ' rel="noopener" target="_blank"' : ''}>${e(b.bouton.texte)}</a>` : ''}
      </div>
    </div>
  </section>`;
  }).join('');
}
