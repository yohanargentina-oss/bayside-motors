// La promo de la semaine et les blocs de l'accueil.
// Ce fichier sert deux fois : pour construire la page, et pour l'aperçu de la page de réglages.
// L'aperçu montre donc exactement ce qui sera en ligne.

export const e = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const prix = (n) => (n > 0 ? `$${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}` : '');

const externe = (lien) => /^https?:\/\//i.test(lien);

// Ce que la page de réglages enregistre se lit ici : le site n'a pas besoin d'être reconstruit pour le montrer.
export const DEPOT = 'https://raw.githubusercontent.com/yohanargentina-oss/bayside-motors/main';

// Un lien du site ou en https, rien d'autre : le contenu vient d'un formulaire.
export function adresse(lien, base) {
  const l = String(lien ?? '').trim();
  if (!l) return '';
  if (/^https:\/\//i.test(l)) return l;
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(l)) return '';
  const chemin = l.replace(/^\/+/, '');
  return `${chemin.startsWith('images/reglages/') ? DEPOT : base}/${chemin}`;
}

// « xxx-1280.webp » existe aussi en 480 px ; une image envoyée par les réglages n'a qu'une taille.
export function image(src, { base, alt = '', tailles = '100vw', classe = '', l, h, tot = false } = {}) {
  const source = String(src ?? '');
  if (!source) return '';
  const url = source.startsWith('blob:') || source.startsWith('data:image/') ? source : adresse(source, base);
  const jeu = tailles && /-1280\.webp$/.test(url)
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
        <div class="cadre-image">${image(v.image, { base, alt: v.nom, tailles: '', tot: i === 0 })}</div>
        <div class="cadre-texte">
          <h3>${e(v.nom)}</h3>
          <p class="promo-prix">${remise ? `<s><span class="vh">Ancien prix : </span>${prix(v.ancienPrix)}</s>` : ''}<strong>${prix(v.prix)}</strong></p>
        </div>`;
    return lien ? `<a class="cadre-blanc" href="${e(lien)}">${corps}</a>` : `<div class="cadre-blanc">${corps}</div>`;
  }).join('');
  return `
  <section class="promo" id="promo" ${/^\d{4}-\d{2}-\d{2}$/.test(p.jusquau || '') ? `data-fin="${p.jusquau}"` : ''}>
    <div class="boite">
      <h2 class="gros">${e(p.titre || 'Promo du moment')}</h2>${fin ? `<p class="promo-fin">Jusqu’au ${fin}</p>` : ''}
      ${cartes}
    </div>
  </section>`;
}

export function blocs(liste, base) {
  return (liste || []).filter((b) => b.actif && (b.titre || b.texte || b.image)).map((b) => {
    const lien = adresse(b.bouton?.lien, base);
    return `
  <section class="bloc"><div class="boite"><div class="cadre-blanc ${b.cote === 'droite' ? 'image-droite' : ''} ${b.image ? '' : 'sans-image'}">
      ${b.image ? `<div class="cadre-image">${image(b.image, { base, alt: b.imageAlt || b.titre, tailles: '' })}</div>` : ''}
      <div class="cadre-texte">
        ${b.titre ? `<h2>${e(b.titre)}</h2>` : ''}${paragraphes(b.texte)}
        ${lien && b.bouton.texte ? `<a class="bouton" href="${e(lien)}"${externe(lien) ? ' rel="noopener" target="_blank"' : ''}>${e(b.bouton.texte)}</a>` : ''}
      </div>
  </div></div></section>`;
  }).join('');
}

/* Les avis : la page des avis et la bande de l’accueil */
const dateAvis = (d) => `${MOIS[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}`;
const etoiles = (n) => `<span class="etoiles" role="img" aria-label="${n} étoiles sur 5">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
export const unAvis = (a) => `
<li class="avis"><header><b>${e(a.nom)}</b>${etoiles(a.note)}<span>${e(a.sujet)}</span><time datetime="${a.date}">${dateAvis(a.date)}</time></header>
<div>${a.texte.split('\n').map((l) => `<p>${e(l)}</p>`).join('')}</div></li>`;
export const carteAvis = (a) => `
<li class="carte-avis"><span class="guillemet" aria-hidden="true">“</span><span class="etoiles" role="img" aria-label="${a.note} étoiles sur 5">${'★'.repeat(a.note)}<i>${'★'.repeat(5 - a.note)}</i></span>
<p>${e(a.texte)}</p><footer><div><b>${e(a.nom)}</b><time datetime="${a.date}">${dateAvis(a.date)}</time><span class="verifie">Vérifié</span></div><small>À propos de ${/^Employé/.test(a.sujet) ? `l’employé ${e(a.sujet.replace(/^Employé\s*-\s*/, ''))}` : 'l’entreprise'}</small></footer></li>`;
