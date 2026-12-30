// Construit le site : contenu/*.json + images/ + site/ -> dist/
// node outils/construire.mjs            (adresse à la racine)
// BASE=/bayside-motors node outils/construire.mjs   (adresse github.io)
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adresse, blocs, dateLongue, e, image, prix, promo } from '../site/gabarits/accueil.mjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = process.env.SORTIE || join(RACINE, 'dist');
const lire = (f) => JSON.parse(readFileSync(join(RACINE, 'contenu', f), 'utf8'));

const reglages = lire('site.json');
const BASE = (process.env.BASE ?? reglages.base ?? '').replace(/\/+$/, '');
const SERVICE = (process.env.SERVICE ?? reglages.service ?? '').replace(/\/+$/, '');
const SITE = (process.env.SITE ?? reglages.adresse ?? '').replace(/\/+$/, '');
const produits = lire('produits.json');
const avis = lire('avis.json');
const accueil = lire('accueil.json');
const textes = lire('textes.json');

const u = (chemin = '') => adresse(chemin, BASE) || `${BASE}/`;
const img = (src, o = {}) => image(src, { base: BASE, ...o });
const photo = (p, n = 0) => (p.images[n] ? `${p.images[n].src}-1280.webp` : 'images/marque/logo-1280.webp');

// Une empreinte dans l'adresse : après une mise à jour, personne ne garde l'ancienne feuille de style.
const empreinte = (f) => createHash('sha1').update(readFileSync(join(RACINE, 'site', f))).digest('hex').slice(0, 8);
const actif = (f) => `${BASE}/${f}?v=${empreinte(f)}`;

const MENU = [['boutique/', 'Boutique'], ['caisse/', 'Coffre mystère'], ['calendrier/', 'Calendrier'], ['evenements/', 'Événements'], ['avis/', 'Avis']];
const MENU2 = [['magazine/', 'Magazine'], ['paint/', 'Peintures'], ['faq/', 'Questions fréquentes'], ['ou-sommes-nous/', 'Où nous trouver']];

function page(chemin, { titre, description, corps, partage = 'images/entete/moto.webp', script = '', classe = '', cache = false }) {
  const liens = (liste) => liste.map(([c, t]) => `<a href="${u(c)}"${c === chemin ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(titre)}</title>
<meta name="description" content="${e(description)}">
${cache ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${e(SITE)}/${chemin}">
<meta property="og:title" content="${e(titre)}"><meta property="og:description" content="${e(description)}">
<meta property="og:image" content="${e(SITE)}/${partage}"><meta property="og:type" content="website"><meta property="og:locale" content="fr_FR">`}
<meta name="theme-color" content="#0f1719">
<link rel="icon" href="${u('images/marque/icone.png')}">
<link rel="preload" href="${u('polices/BebasNeue-400.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${actif('style.css')}">
</head>
<body class="${classe}">
<a class="saut" href="#contenu">Aller au contenu</a>
<header class="tete"><div class="cadre">
  <a class="logo" href="${u()}"><img src="${u('images/marque/logo-480.webp')}" width="480" height="237" alt="Bayside Motors, retour à l’accueil"></a>
  <nav class="menu" aria-label="Menu principal">${liens(MENU)}</nav>
  <details class="tiroir"><summary>Menu</summary><nav aria-label="Menu">${liens(MENU)}${liens(MENU2)}</nav></details>
</div></header>
<main id="contenu">${corps}</main>
<footer class="pied"><div class="cadre">
  <nav aria-label="Autres pages">${liens(MENU2)}</nav>
  <p>Bayside Motors, Paleto Bay. Ouvert 7 jours sur 7.</p>
</div></footer>
<script>window.BAYSIDE=${JSON.stringify({ base: BASE, service: SERVICE }).replace(/</g, '\\u003c')}</script>
${script ? `<script type="module" src="${actif(script)}"></script>` : ''}
</body>
</html>`;
  const sortie = join(DIST, chemin, 'index.html');
  mkdirSync(dirname(sortie), { recursive: true });
  writeFileSync(sortie, html);
}

const categories = [...produits.reduce((m, p) => {
  for (const c of p.categories) m.set(c, [...(m.get(c) || []), p]);
  return m;
}, new Map())].sort((a, b) => b[1].length - a[1].length);
const cle = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const carte = (p) => `
<li class="vehicule" data-nom="${e(cle(p.nom).replace(/-/g, ' '))}" data-prix="${p.prix}" data-cat="${p.categories.map(cle).join(' ')}">
  <a href="${u(`produit/${p.id}/`)}">
    ${img(photo(p), { alt: '', tailles: '(max-width: 560px) 50vw, (max-width: 1000px) 33vw, 290px', l: p.images[0]?.l, h: p.images[0]?.h })}
    <span class="vehicule-nom">${e(p.nom)}</span><span class="vehicule-prix">${prix(p.prix)}</span>
  </a>
</li>`;

const etoiles = (n) => `<span class="etoiles" role="img" aria-label="${n} étoiles sur 5">${'★'.repeat(n)}<span>${'★'.repeat(5 - n)}</span></span>`;
const unAvis = (a) => `
<li class="avis"><div>${etoiles(a.note)}<time datetime="${a.date}">${dateLongue(a.date)}</time></div>
<blockquote>${a.texte.split('\n').map((l) => `<p>${e(l)}</p>`).join('')}</blockquote>
<p class="avis-nom">${e(a.nom)}${/^Employé/.test(a.sujet) ? `, à propos de ${e(a.sujet.replace(/^Employé\s*-\s*/, ''))}` : ''}</p></li>`;
const moyenne = (avis.reduce((s, a) => s + a.note, 0) / avis.length).toFixed(2).replace('.', ',');
const enTete = (h1, texte = '') => `<div class="titre-page"><div class="cadre"><h1>${e(h1)}</h1>${texte ? `<p>${e(texte)}</p>` : ''}</div></div>`;
const paras = (l) => l.map((t) => `<p>${e(t)}</p>`).join('');

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

/* Accueil */
const vitrine = textes.accueil.avis.map((nom) => avis.find((a) => a.nom === nom)).filter(Boolean);
page('', {
  titre: 'Bayside Motors, motos et véhicules custom à Paleto Bay',
  description: `Motos, buggys, hotrods, quads, karts et vélos : ${produits.length} véhicules et articles à voir chez Bayside Motors, à Paleto Bay.`,
  classe: 'accueil', script: 'js/accueil.js',
  corps: `
<section class="entete">
  <video autoplay muted loop playsinline poster="${u('images/entete/moto.webp')}" aria-hidden="true" tabindex="-1"><source src="${u('medias/entete.mp4')}" type="video/mp4"></video>
  <div class="cadre"><h1>Bienvenue au<br>Bayside Motors</h1>
  <p>${e(textes.accueil.intro)}</p>
  <a class="bouton" href="${u('boutique/')}">Voir les véhicules</a></div>
</section>
${promo(accueil.promo, BASE)}
${blocs(accueil.blocs, BASE)}
<section class="rayons"><div class="cadre">
  <h2>Choisissez votre rayon</h2>
  <ul>${categories.filter(([n]) => n !== 'Autres' && n !== "Produit d'entretien").map(([nom, l]) => `
    <li><a href="${u(`boutique/?rayon=${cle(nom)}`)}">${img(photo(l.find((p) => p.id === textes.rayons[nom]) || l[0]), { tailles: '(max-width: 700px) 50vw, 400px' })}<span>${e(nom)}</span><small>${l.length} modèles</small></a></li>`).join('')}
  </ul>
</div></section>
<section class="paroles"><div class="cadre">
  <header><h2>${moyenne} sur 5</h2><p>C’est la note moyenne de nos ${avis.length} derniers avis.</p><a href="${u('avis/')}">Lire tous les avis</a></header>
  <ul>${vitrine.map(unAvis).join('')}</ul>
</div></section>
<section class="services"><div class="cadre">
  <h2>Au garage, nous faisons aussi</h2>
  <dl>${textes.accueil.services.map(([t, d]) => `<div><dt>${e(t)}</dt><dd>${e(d)}</dd></div>`).join('')}</dl>
  <ul class="marques" aria-label="Nos marques">${textes.accueil.marques.map(([nom, src]) => `<li>${img(src, { alt: nom, tailles: '130px' })}</li>`).join('')}</ul>
</div></section>`,
});

/* Boutique et fiches */
page('boutique/', {
  titre: 'La boutique de Bayside Motors', description: `Le catalogue complet : ${produits.length} véhicules et articles, avec leurs prix.`, script: 'js/boutique.js',
  corps: `${enTete('La boutique', 'Choisissez votre véhicule ici, puis venez l’acheter au garage, à Paleto Bay.')}
<div class="cadre boutique">
  <form class="filtres" role="search">
    <label class="champ"><span>Chercher un véhicule</span><input type="search" name="q" placeholder="Akuma, Bifta…" autocomplete="off"></label>
    <label class="champ"><span>Classer par</span><select name="tri"><option value="">Nouveautés</option><option value="moins">Prix, du moins cher au plus cher</option><option value="plus">Prix, du plus cher au moins cher</option><option value="nom">Nom, de A à Z</option></select></label>
    <fieldset><legend class="vh">Rayon</legend>
      <label><input type="radio" name="rayon" value="" checked><span>Tout</span></label>
      ${categories.map(([n]) => `<label><input type="radio" name="rayon" value="${cle(n)}"><span>${e(n)}</span></label>`).join('')}
    </fieldset>
  </form>
  <p class="compte" aria-live="polite">${produits.length} articles</p>
  <ul class="vehicules">${produits.map(carte).join('')}</ul>
  <p class="rien" hidden>Aucun véhicule ne correspond. Essayez un autre nom, ou choisissez « Tout ».</p>
</div>`,
});
for (const p of produits) {
  const voisins = produits.filter((x) => x !== p && x.categories.some((c) => p.categories.includes(c))).slice(0, 4);
  page(`produit/${p.id}/`, {
    titre: `${p.nom}, ${prix(p.prix)} | Bayside Motors`, partage: photo(p), script: p.images.length > 1 ? 'js/fiche.js' : '',
    description: (p.description || `${p.nom} chez Bayside Motors, à Paleto Bay. ${p.prix ? `Prix : ${prix(p.prix)}.` : ''}`).slice(0, 155),
    corps: `
<article class="cadre fiche">
  <div class="fiche-photos">
    <div class="fiche-grande">${img(photo(p), { alt: p.nom, tailles: '(max-width: 900px) 100vw, 760px', l: p.images[0]?.l, h: p.images[0]?.h, tot: true })}</div>
    ${p.images.length > 1 ? `<ul>${p.images.map((x, i) => `<li><button type="button" data-src="${u(`${x.src}-1280.webp`)}" aria-label="Voir la photo ${i + 1}"${i ? '' : ' aria-current="true"'}><img src="${u(`${x.src}-480.webp`)}" alt="" loading="lazy"></button></li>`).join('')}</ul>` : ''}
  </div>
  <div class="fiche-texte">
    <p class="fil"><a href="${u('boutique/')}">Boutique</a>${p.categories[0] ? ` / <a href="${u(`boutique/?rayon=${cle(p.categories[0])}`)}">${e(p.categories[0])}</a>` : ''}</p>
    <h1>${e(p.nom)}</h1>
    <p class="fiche-prix">${prix(p.prix)}</p>
    ${p.enStock ? '' : '<p class="epuise">Ce modèle n’est pas en stock en ce moment. Demandez à un vendeur quand il revient.</p>'}
    ${paras((p.description || '').split('\n').filter(Boolean))}
    <p>Pour l’acheter, venez au garage, à Paleto Bay. Pour un véhicule, apportez le permis qui correspond.</p>
    <a class="bouton" href="${u('ou-sommes-nous/')}">Voir où se trouve le garage</a>
  </div>
</article>
${voisins.length > 1 ? `<section class="cadre voisins"><h2>Dans le même rayon</h2><ul class="vehicules">${voisins.map(carte).join('')}</ul></section>` : ''}`,
  });
}

/* Avis, questions, événements, plan, peintures, magazine */
page('avis/', {
  titre: 'Les avis des clients | Bayside Motors', description: `${avis.length} clients racontent leur visite chez Bayside Motors.`,
  corps: `${enTete('Les avis des clients', `${moyenne} sur 5 en moyenne, sur ${avis.length} avis.`)}<div class="cadre"><ul class="liste-avis">${avis.map(unAvis).join('')}</ul></div>`,
});
page('faq/', {
  titre: 'Questions fréquentes | Bayside Motors', description: 'Permis, paiement, reprise, recrutement : les réponses aux questions qu’on nous pose le plus.',
  corps: `${enTete('Questions fréquentes')}<div class="cadre etroit"><p class="attention">${e(textes.faq.avertissement)}</p>${textes.faq.questions.map(([q, r]) => `<details class="question"><summary>${e(q)}</summary><p>${e(r)}</p></details>`).join('')}</div>`,
});
page('evenements/', {
  titre: 'Événements et éditions limitées | Bayside Motors', description: 'La Weevil Custom, la Hotknife et le coffre mystère : ce qui se passe chez Bayside Motors.',
  corps: `${enTete('Événements et éditions limitées')}${blocs(textes.evenements, BASE)}`,
});
page('ou-sommes-nous/', {
  titre: 'Où nous trouver | Bayside Motors', description: 'Le garage Bayside Motors est à Paleto Bay, à quelques pas de la route principale.',
  corps: `${enTete('Où nous trouver')}<div class="cadre plan"><div>${paras(textes.plan.paragraphes)}</div><figure>${img(textes.plan.image, { alt: 'Carte GPS : le garage est à Paleto Bay, au bord de la route principale', tailles: '(max-width: 800px) 100vw, 700px' })}</figure></div>`,
});
page('paint/', {
  titre: 'Les peintures premium | Bayside Motors', description: '32 couleurs premium, réservées à l’achat d’un véhicule neuf chez Bayside Motors.',
  corps: `${enTete('Les peintures premium')}<div class="cadre etroit">${paras(textes.peintures.paragraphes)}<p class="attention">${e(textes.peintures.avertissement)}</p></div>`,
});
const planches = readdirSync(join(RACINE, 'images/magazine')).filter((f) => /^page-\d+\.webp$/.test(f)).sort();
page('magazine/', {
  titre: 'Le magazine | Bayside Motors', description: 'Feuilletez le magazine de Bayside Motors.', script: 'js/magazine.js',
  corps: `${enTete('Le magazine', 'Touchez une page pour l’ouvrir en grand. Au clavier, les flèches tournent les pages.')}
<div class="cadre"><ol class="magazine">${planches.map((f, i) => `<li><button type="button"><img src="${u(`images/magazine/${f}`)}" alt="Page ${i + 1} du magazine" loading="${i < 3 ? 'eager' : 'lazy'}"></button></li>`).join('')}</ol></div>
<dialog class="liseuse" aria-label="Page du magazine"><img alt=""><p></p><div><button type="button" data-pas="-1">Page précédente</button><button type="button" data-pas="1">Page suivante</button><button type="button" data-fermer>Fermer</button></div></dialog>`,
});

/* Les jeux et les réglages : la page est vide de tout secret, le service fait le tirage. */
page('caisse/', {
  titre: 'Le coffre mystère | Bayside Motors', description: 'Achetez un code au garage, ouvrez le coffre et repartez avec un véhicule du catalogue.', script: 'js/coffre.js', classe: 'jeu',
  partage: 'images/pages/caisse/image-2025-12-04-075441139-1280.webp',
  corps: `
<section class="coffre"><div class="cadre">
  <div class="coffre-scene" data-etat="ferme">
    <img class="coffre-caisse" src="${u('images/pages/caisse/image-2025-12-04-075441139-1280.webp')}" alt="Le coffre mystère Bayside Motors">
    <div class="rouleau" hidden><ol></ol></div>
    <div class="gain" hidden tabindex="-1"></div>
  </div>
  <div class="coffre-texte">
    <h1>Le coffre mystère</h1>
    <p>${e(textes.coffre.intro)}</p>
    <form novalidate>
      <label class="champ"><span>Votre nom et votre prénom</span><input name="nom" autocomplete="off" required maxlength="60"></label>
      <label class="champ"><span>Votre code à 4 chiffres</span><input name="code" inputmode="numeric" pattern="\\d{4}" maxlength="4" autocomplete="off" required></label>
      <button class="bouton" type="submit">Ouvrir le coffre</button>
      <p class="message" role="alert"></p>
    </form>
  </div>
</div></section>
<section class="cadre etroit regles"><h2>Comment avoir un code</h2>${paras(textes.coffre.regles)}</section>`,
});
page('calendrier/', {
  titre: 'Le calendrier de l’Avent | Bayside Motors', description: 'Du 1er au 25 décembre, une case à ouvrir chaque jour et un cadeau à venir chercher au garage.', script: 'js/calendrier.js', classe: 'jeu',
  corps: `${enTete('Le calendrier de l’Avent', textes.calendrier.intro)}<div class="cadre" id="calendrier"></div>`,
});
page('reglages/', { titre: 'Réglages | Bayside Motors', description: '', script: 'js/reglages.js', classe: 'reglages', cache: true, corps: '<div class="cadre" id="reglages"></div>' });

/* Les anciennes adresses mènent au bon endroit. */
for (const [de, vers] of [['coffre/', 'caisse/'], ['calendrier-de-lavent/', 'calendrier/']]) {
  mkdirSync(join(DIST, de), { recursive: true });
  writeFileSync(join(DIST, de, 'index.html'), `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Bayside Motors</title><link rel="canonical" href="${e(SITE)}/${vers}"><meta http-equiv="refresh" content="0; url=${u(vers)}"><a href="${u(vers)}">Continuer vers la page</a></html>`);
}
page('perdu/', { titre: 'Page introuvable | Bayside Motors', description: '', cache: true, corps: `${enTete('Cette page n’existe pas', 'Elle a peut-être changé d’adresse. Le catalogue complet est dans la boutique.')}<div class="cadre"><a class="bouton" href="${u('boutique/')}">Aller à la boutique</a></div>` });
cpSync(join(DIST, 'perdu/index.html'), join(DIST, '404.html'));
rmSync(join(DIST, 'perdu'), { recursive: true });

for (const d of ['images', 'medias']) cpSync(join(RACINE, d), join(DIST, d), { recursive: true, filter: (f) => !f.endsWith('-origine.mp4') });
for (const d of ['js', 'polices', 'gabarits', 'style.css']) if (existsSync(join(RACINE, 'site', d))) cpSync(join(RACINE, 'site', d), join(DIST, d), { recursive: true });
mkdirSync(join(DIST, 'contenu'), { recursive: true });
writeFileSync(join(DIST, 'contenu/produits.json'), JSON.stringify(produits.map((p) => ({ id: p.id, nom: p.nom, prix: p.prix, image: photo(p) }))));
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nDisallow: ${BASE}/reglages/\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ''}`);
const pages = ['', ...MENU.map((m) => m[0]), ...MENU2.map((m) => m[0]), ...produits.map((p) => `produit/${p.id}/`)];
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${e(SITE)}/${p}</loc></url>`).join('')}</urlset>`);
writeFileSync(join(DIST, '.nojekyll'), '');
if (reglages.domaine && !BASE) writeFileSync(join(DIST, 'CNAME'), reglages.domaine);
console.log(`${pages.length + 2} pages construites dans ${DIST}`);
