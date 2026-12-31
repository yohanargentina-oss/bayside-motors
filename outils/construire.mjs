// Construit le site : contenu/*.json + images/ + site/ -> dist/ (mise en ligne : outils/mettre-en-ligne.mjs)
// node outils/construire.mjs            (adresse à la racine)
// BASE=/bayside-motors node outils/construire.mjs   (adresse github.io)
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adresse, blocs, carteAvis, e, image, prix, promo, unAvis } from '../site/gabarits/accueil.mjs';
import { PAR_PAGE, appliquer, carte, cle, fiche, fil, photo, rang, similaires, voisins } from '../site/gabarits/boutique.mjs';
import { MENU, MENU2 } from '../site/gabarits/menu.mjs';
import { pagesFragments } from '../site/gabarits/fragments.mjs';
import { pagesJeux } from '../site/gabarits/jeux.mjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = process.env.SORTIE || join(RACINE, 'dist');
const lire = (f) => JSON.parse(readFileSync(join(RACINE, 'contenu', f), 'utf8'));

const reglages = lire('site.json');
const BASE = (process.env.BASE ?? reglages.base ?? '').replace(/\/+$/, '');
const SERVICE = (process.env.SERVICE ?? reglages.service ?? '').replace(/\/+$/, '');
const SITE = (process.env.SITE ?? reglages.adresse ?? '').replace(/\/+$/, '');
// Ce que les réglages ont changé dans la boutique depuis (contenu/boutique.json) passe par-dessus le catalogue.
const changes = existsSync(join(RACINE, 'contenu/boutique.json')) ? lire('boutique.json') : {};
const produits = appliquer(lire('produits.json'), changes);
const avis = lire('avis.json');
const accueil = lire('accueil.json');
const textes = lire('textes.json');

const u = (chemin = '') => adresse(chemin, BASE) || `${BASE}/`;
const img = (src, o = {}) => image(src, { base: BASE, ...o });

// Une empreinte dans l'adresse : après une mise à jour, personne ne garde l'ancienne feuille de style.
const empreinte = (f) => createHash('sha1').update(readFileSync(join(RACINE, 'site', f))).digest('hex').slice(0, 8);
const actif = (f) => `${BASE}/${f}?v=${empreinte(f)}`;

const { caches } = existsSync(join(RACINE, 'contenu/menu.json')) ? lire('menu.json') : { caches: [] }; // enlevées du menu dans les réglages
// Ce qui se désactive dans les réglages : l'adresse de la page => son nom là-bas.
const MODULES = { 'caisse/': 'coffre', 'calendrier/': 'calendrier', 'avis/': 'avis', 'magazine/': 'magazine' };
const modules = existsSync(join(RACINE, 'contenu/modules.json')) ? lire('modules.json') : {};
const icones = JSON.parse(readFileSync(join(RACINE, 'site/icones.json'), 'utf8'));
// Les textes gardent leur gras et leur italique ; toute autre balise est affichée telle quelle.
const riche = (t) => e(t).replace(/&lt;(\/?(?:strong|em)|br)&gt;/g, '<$1>');
const parasRiches = (l) => l.map((t) => `<p>${riche(t)}</p>`).join('');

function page(chemin, { titre, description, corps, partage = 'images/entete/moto.webp', script = '', styles = [], classe = '', cache = false, module = MODULES[chemin] }) {
  const liens = (liste) => liste.map(([c, t]) => `<a href="${u(c)}" data-menu="${c}"${caches.includes(c) ? ' data-menu-cache' : ''}${c === chemin ? ' aria-current="page"' : ''}${MODULES[c] ? ` data-lien-module="${MODULES[c]}"${modules[MODULES[c]] === false ? ' hidden' : ''}` : ''}>${t}</a>`).join('');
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
<meta name="theme-color" content="#000000">
<link rel="icon" href="${u('images/marque/icone.png')}">
<link rel="preload" href="${u('polices/BebasNeue-400.woff2')}" as="font" type="font/woff2" crossorigin>
${['style.css', ...styles].map((f) => `<link rel="stylesheet" href="${actif(f)}">`).join('\n')}
</head>
<body class="${classe}"${module ? ` data-module="${module}"${modules[module] === false ? ' data-ferme' : ''}` : ''}>
<a class="saut" href="#contenu">Aller au contenu</a>
<header class="tete"><div class="tete-rang">
  <a class="logo" href="${u()}"><img src="${u('images/marque/logo-480.webp')}" width="480" height="237" alt="Bayside Motors, retour à l’accueil"></a>
  <nav class="menu" aria-label="Menu principal">${liens(MENU)}</nav>
  <details class="tiroir"><summary aria-label="Menu">${icones.menu}${icones.fermer}</summary><nav aria-label="Menu">${liens(MENU)}${liens(MENU2)}</nav></details>
  <form class="chercher" role="search" action="${u('boutique/')}"><input type="search" name="q" placeholder="Rechercher ..." aria-label="Rechercher un véhicule" autocomplete="off"><button aria-label="Rechercher">${icones.loupe}</button></form>
</div></header>
<main id="contenu">${corps}${module ? `<section class="boite ferme"><h2>C’est fermé pour le moment</h2><p>Cette page rouvrira plus tard. Les véhicules, eux, sont toujours à la boutique.</p><a class="bouton" href="${u('boutique/')}">Voir la boutique</a></section>` : ''}</main>
<footer class="pied"><nav aria-label="Autres pages">${liens(MENU2)}</nav><p>2025 BAYSIDE – ALL RIGHTS RESERVED.</p></footer>
<script>window.BAYSIDE=${JSON.stringify({ base: BASE, service: SERVICE }).replace(/</g, '\\u003c')}</script>
<script type="module" src="${actif('js/modules.js')}"></script>
<script type="module" src="${actif('js/menu.js')}"></script>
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
}, new Map())].sort((a, b) => rang(a[0]) - rang(b[0]));

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

/* Accueil */
page('', {
  titre: 'Bayside Motor’s – Concessionnaire Moto & Custom',
  description: `Motos, buggys, hotrods, quads, karts et vélos : ${produits.length} véhicules et articles à voir chez Bayside Motors, à Paleto Bay.`,
  classe: 'accueil', script: 'js/accueil.js',
  corps: `
<section class="entete">
  <video autoplay muted loop playsinline poster="${u('images/entete/moto.webp')}" aria-hidden="true" tabindex="-1"><source src="${u('medias/entete.mp4')}" type="video/mp4"></video>
  <h1>Bienvenue au Bayside Motors</h1>
</section>
<div class="boite"><p class="gros devise">${e(textes.accueil.devise)}</p><p class="intro">${riche(textes.accueil.intro)}</p></div>
${promo(accueil.promo, BASE)}
${blocs(accueil.blocs, BASE)}
<section class="tapis" data-lien-module="avis"${modules.avis === false ? ' hidden' : ''} aria-label="Les derniers avis"><ul tabindex="0">${avis.slice(0, 10).map(carteAvis).join('')}</ul><p>← Glissez pour voir plus d'avis →</p></section>
<h2 class="gros expertise">${e(textes.accueil.expertise)}</h2>
<ul class="services">${textes.accueil.services.map(([ic, t, d]) => `<li>${icones[ic]}<h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul>
<h2 class="gros titre-marques">${e(textes.accueil.titreMarques)}</h2>
<ul class="marques">${textes.accueil.marques.map(([nom, src], i) => `<li style="--l:${[95, 86, 57, 143, 57, 57, 143, 115][i] || 100}px">${img(src, { alt: nom, tailles: '' })}</li>`).join('')}</ul>`,
});

/* Boutique et fiches */
const parPrix = [...produits].sort((a, b) => b.prix - a.prix);
page('boutique/', {
  titre: 'Boutique | Bayside Motors', description: `Le catalogue complet : ${produits.length} véhicules et articles, avec leurs prix.`, script: 'js/boutique.js',
  corps: `<div class="boutique"><h1 class="vh">Boutique</h1>${fil(BASE, ['Boutique'])}
  <nav class="rayons" aria-label="Catégories"><p>Catégories :</p><ul>${categories.map(([n, l]) => `<li><a href="${u(`boutique/?rayon=${cle(n)}`)}" data-rayon="${cle(n)}">${e(n)} (${l.length})</a></li>`).join('')}</ul></nav>
  <div class="etalage">
    <div class="barre"><p class="compte" aria-live="polite">Affichage de 1–${PAR_PAGE} sur ${produits.length} résultats</p>
    <select name="tri" aria-label="Trier les véhicules"><option value="plus">Tri par tarif décroissant</option><option value="moins">Tri par tarif croissant</option><option value="recent">Tri du plus récent au plus ancien</option><option value="nom">Tri par nom</option></select></div>
    <ul class="vehicules">${parPrix.map((p, i) => carte(p, i, { base: BASE }).replace('<li ', `<li data-recent="${produits.indexOf(p)}" `)).join('')}</ul>
    <p class="rien" hidden>Aucun véhicule ne correspond à votre recherche. <a href="${u('boutique/')}">Voir toute la boutique</a></p>
    <nav class="pages" aria-label="Pages de la boutique"></nav>
  </div>
</div>`,
});
const liseuse = `<dialog class="liseuse" aria-label="Photo en grand"><img alt=""><button type="button" class="fermer" data-fermer aria-label="Fermer">${icones.fermer}</button></dialog>`;
for (const p of produits) {
  page(`produit/${p.id}/`, {
    titre: `${p.nom}${p.prix ? `, ${prix(p.prix)}` : ''} | Bayside Motors`, partage: photo(p), script: 'js/fiche.js',
    description: (p.description || `${p.nom} chez Bayside Motors, à Paleto Bay. ${p.prix ? `Prix : ${prix(p.prix)}.` : ''}`).slice(0, 155),
    corps: `${fiche(p, { base: BASE, loupe: icones.loupe })}
${voisins(similaires(p, produits), () => ({ base: BASE }))}
${liseuse}`,
  });
}
// La page des articles ajoutés depuis la dernière mise en ligne : vide ici, le navigateur la remplit (produit/?v=…).
page('produit/', {
  titre: 'Article | Bayside Motors', description: '', script: 'js/fiche.js', cache: true,
  corps: `<div data-neuve><div class="boite perdu"><p role="status">La fiche de l’article se charge.</p></div></div>
<template id="loupe">${icones.loupe}</template>
${liseuse}`,
});

/* Avis, questions, événements, plan, peintures, magazine */
page('avis/', {
  titre: 'Avis | Bayside Motors', description: `${avis.length} clients racontent leur visite chez Bayside Motors.`, script: 'js/avis.js',
  corps: `<form class="donner" novalidate><h1>Donnez votre avis</h1>
  <label>Type d'avis :<select name="type"><option value="entreprise">Entreprise</option></select></label>
  <label class="ligne-employe" hidden>Employé :<select name="employe"></select></label>
  <fieldset><legend>Votre note :</legend><div class="note">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="note" value="${n}" id="note${n}" class="vh"><label for="note${n}"><span class="vh">${n} sur 5</span><span aria-hidden="true">★</span></label>`).join('')}</div></fieldset>
  <label>Message :<textarea name="message" rows="5" maxlength="1500"></textarea></label>
  <label>Veuillez entrer votre nom et prénom :<input name="nom" placeholder="Jean Dupont" maxlength="60" autocomplete="name"></label>
  <button type="submit">Envoyer</button><p class="message" role="status"></p></form>
<div class="liste-avis"><h2 class="vh">Les avis des clients</h2><ul>${avis.map(unAvis).join('')}</ul></div>`,
});
page('faq/', {
  titre: 'FAQ | Bayside Motors', description: 'Permis, paiement, reprise, recrutement : les réponses aux questions qu’on nous pose le plus.',
  corps: `<div class="faq"><div class="faq-titre"><p class="faq-mot">FAQ</p><h1>${e(textes.faq.titre)}</h1><p class="faq-alerte">${e(textes.faq.avertissement)}</p></div>
<div class="faq-liste">${textes.faq.questions.map(([q, r]) => `<details><summary>${e(q)}${icones.plus}${icones.moins}</summary><p>${riche(r)}</p></details>`).join('')}</div></div>`,
});
page('evenements/', {
  titre: 'Événements | Bayside Motors', description: 'La Weevil Custom, la Hotknife et le coffre mystère : ce qui se passe chez Bayside Motors.',
  corps: `<h1 class="vh">Événements</h1>${textes.evenements.map((x) => `<section class="evenement"><div>${img(x.image, { alt: x.imageAlt, tailles: '(max-width: 767px) 100vw, 450px' })}</div><div><h2>${riche(x.titre)}</h2>${parasRiches(x.paragraphes)}</div></section>`).join('')}`,
});
page('ou-sommes-nous/', {
  titre: 'Ou sommes-nous ? | Bayside Motors', description: 'Le garage Bayside Motors est à Paleto Bay, à quelques pas de la route principale.',
  corps: `<div class="boite plan"><h1>${riche(textes.plan.titre)}</h1><p class="plan-adresse">${riche(textes.plan.adresse)}</p>${parasRiches(textes.plan.paragraphes)}${img(textes.plan.image, { alt: 'Carte GPS : le garage est à Paleto Bay, au bord de la route principale', tailles: '612px' })}</div>`,
});
const pt = textes.peintures;
page('paint/', {
  titre: 'Peintures Premium | Bayside Motors', description: '32 couleurs premium, réservées à l’achat d’un véhicule neuf chez Bayside Motors.',
  corps: `<div class="boite peintures"><h1>${e(pt.titre)}</h1><h2>${e(pt.lignes[0])}</h2><h3>${e(pt.lignes[1])}</h3><p><em>${e(pt.note)}</em></p><h2>${e(pt.lignes[2])}</h2></div>
<div class="sur-mesure"><div><h2>${e(pt.surMesure[0]).replace(/500 000 \$/, '<span>$&</span>')}</h2><h2>${e(pt.surMesure[1])}</h2></div>${img(pt.image, { alt: 'Une vitrine de pots de teinture', tailles: '' })}</div>`,
});
const planches = readdirSync(join(RACINE, 'images/magazine')).filter((f) => /^page-\d+\.webp$/.test(f)).sort();
page('magazine/', {
  titre: 'magazine | Bayside Motors', description: 'Feuilletez le magazine de Bayside Motors.', script: 'js/magazine.js',
  corps: `<h1 class="vh">Le magazine Bayside Motors</h1>
<div class="couverture"><img src="${u(`images/magazine/${planches[0]}`)}" alt="La couverture du magazine"><button type="button">Ouvrir le magazine</button></div>
<dialog class="liseuse" aria-label="Le magazine" data-pages="${e(JSON.stringify(planches.map((f) => u(`images/magazine/${f}`))))}"><img alt=""><p></p><button type="button" data-pas="-1" aria-label="Page précédente">‹</button><button type="button" data-pas="1" aria-label="Page suivante">›</button><button type="button" class="fermer" data-fermer aria-label="Fermer">${icones.fermer}</button></dialog>`,
});

/* Les jeux et les réglages : la page est vide de tout secret, le service fait le tirage. */
page('caisse/', {
  titre: 'Caisse Mystère | Bayside Motors', description: 'Achetez un code au garage, ouvrez la caisse et repartez avec un véhicule du catalogue.', script: 'js/coffre.js', classe: 'jeu',
  partage: 'images/pages/caisse/image-2025-12-04-075441139-1280.webp',
  corps: `
<section class="coffre">
  <h1>${e(textes.coffre.titre)}</h1>
  <p>${e(textes.coffre.intro)}</p>
  <form novalidate>
    <input name="nom" placeholder="Votre nom et prénom" aria-label="Votre nom et prénom" autocomplete="off" maxlength="60">
    <input name="code" placeholder="Votre Code (4 chiffres)" aria-label="Votre code à 4 chiffres" inputmode="numeric" maxlength="4" autocomplete="off">
    <button type="submit" hidden>Ouvrir la Caisse</button>
    <p class="message" role="alert"></p>
  </form>
  <div class="rouleau"><ol></ol></div>
  <div class="gain" tabindex="-1" hidden></div>
</section>
<section class="coffre-regles">${img('images/pages/caisse/image-2025-12-04-075441139-1280.webp', { alt: 'La caisse mystère Bayside Motors', tailles: '(max-width: 767px) 100vw, 223px' })}<div>${parasRiches(textes.coffre.regles)}</div></section>`,
});
page('calendrier/', {
  titre: 'Calendrier | Bayside Motors', description: 'Du 1er au 25 décembre, une case à ouvrir chaque jour et un cadeau à venir chercher au garage.', script: 'js/calendrier.js', classe: 'jeu',
  corps: `<div class="calendrier"><h1>${e(textes.calendrier.titre)}</h1><p class="calendrier-intro">${e(textes.calendrier.intro)}</p><div id="calendrier"></div><p class="calendrier-pied">Bayside Motors — Édition Noël</p></div>`,
});
// Hors du menu, du plan du site et des moteurs de recherche : on y entre par son adresse, comme avant.
const fragments = pagesFragments({ u, e, base: BASE }).map((x) => ({ ...x, module: 'fragments' }));
for (const { chemin, ...jeu } of [...pagesJeux({ u, e, textes }), ...fragments]) page(chemin, { ...jeu, cache: true });
/* Les réglages : une page à part, sans l'en-tête ni le pied du site, rangée comme l'admin de WordPress. */
mkdirSync(join(DIST, 'wp-admin'), { recursive: true });
writeFileSync(join(DIST, 'wp-admin/index.html'), `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Réglages – Bayside Motors</title>
<link rel="icon" href="${u('images/marque/icone.png')}">
<link rel="stylesheet" href="${actif('admin/admin.css')}">
</head>
<body>
<main id="reglages"></main>
<script>window.BAYSIDE=${JSON.stringify({ base: BASE, service: SERVICE, style: actif('style.css') }).replace(/</g, '\\u003c')}</script>
<script type="module" src="${actif('js/reglages.js')}"></script>
</body>
</html>`);

/* Les anciennes adresses mènent au bon endroit. */
for (const [de, vers] of [['reglages/', 'wp-admin/'], ['coffre/', 'caisse/'], ['calendrier-de-lavent/', 'calendrier/']]) {
  mkdirSync(join(DIST, de), { recursive: true });
  writeFileSync(join(DIST, de, 'index.html'), `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Bayside Motors</title><link rel="canonical" href="${e(SITE)}/${vers}"><meta http-equiv="refresh" content="0; url=${u(vers)}"><a href="${u(vers)}">Continuer vers la page</a></html>`);
}
page('perdu/', { titre: 'Page introuvable | Bayside Motors', description: '', cache: true, corps: `<div class="boite perdu"><h1>Cette page n’existe pas</h1><p>Elle a peut-être changé d’adresse. Le catalogue complet est dans la boutique.</p><a class="bouton" href="${u('boutique/')}">Aller à la boutique</a></div>` });
cpSync(join(DIST, 'perdu/index.html'), join(DIST, '404.html'));
rmSync(join(DIST, 'perdu'), { recursive: true });

for (const d of ['images', 'medias']) cpSync(join(RACINE, d), join(DIST, d), { recursive: true, filter: (f) => !f.endsWith('-origine.mp4') });
for (const d of ['js', 'admin', 'polices', 'gabarits', 'style.css', 'jeux.css', 'fragments.css']) if (existsSync(join(RACINE, 'site', d))) cpSync(join(RACINE, 'site', d), join(DIST, d), { recursive: true });
// Les morceaux de code s'appellent entre eux avec la même empreinte : après une mise à jour, aucun navigateur ne mélange ancien et nouveau.
const modulesJs = ['js', 'gabarits'].flatMap((d) => readdirSync(join(DIST, d)).map((f) => join(DIST, d, f)));
const version = createHash('sha1').update(modulesJs.map((f) => readFileSync(f)).join('')).digest('hex').slice(0, 8);
for (const f of modulesJs) writeFileSync(f, readFileSync(f, 'utf8').replace(/(\bfrom '\.{1,2}\/[\w./-]+)'/g, `$1?v=${version}'`));
// Le dossier d'une image => sa place dans la bibliothèque, quand le nom diffère.
const DOSSIERS = { entete: 'marque' };
/* La bibliothèque d'images des réglages : tout ce qui est dans images/, avec un nom et une date quand on les connaît. */
const dimensions = (o) => {
  const mot = o.toString('latin1', 12, 16);
  if (mot === 'VP8X') return [o.readUIntLE(24, 3) + 1, o.readUIntLE(27, 3) + 1];
  if (mot === 'VP8L') { const n = o.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  if (mot === 'VP8 ') return [o.readUInt16LE(26) & 0x3fff, o.readUInt16LE(28) & 0x3fff];
  if (o.toString('latin1', 1, 4) === 'PNG') return [o.readUInt32BE(16), o.readUInt32BE(20)];
  return [];
};
const anciennes = new Map((existsSync(join(RACINE, 'contenu/bibliotheque.json')) ? lire('bibliotheque.json') : []).map((x) => [x.c, x]));
const nomsProduits = new Map(produits.flatMap((p) => p.images.map((x, i) => [photo(p, i), p.images.length > 1 ? `${p.nom}, image ${i + 1}` : p.nom])));
const fichiersImages = readdirSync(join(RACINE, 'images'), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.(webp|png|jpe?g)$/i.test(f.name))
  .map((f) => join(f.parentPath, f.name).slice(RACINE.length + 1).replaceAll('\\', '/').replace(/^\/+/, ''));
const toutes = new Set(fichiersImages);
const bibliotheque = fichiersImages.filter((c) => !/-480\.webp$/.test(c) || !toutes.has(c.replace(/-480\.webp$/, '-1280.webp'))).filter((c) => !/^images\/fragments\/.*-300\.webp$/.test(c)).map((c) => {
  const o = readFileSync(join(RACINE, c));
  const [l, h] = dimensions(o);
  const p = c.replace(/-1280\.webp$/, '-480.webp');
  const vieille = anciennes.get(c);
  const dossier = c.split('/')[1];
  const [, a, m, j, heure] = /\/(\d{4})(\d\d)(\d\d)-(\d{4})-[^/]+$/.exec(c) || [];
  return {
    c, ...(p !== c && toutes.has(p) ? { p } : {}), g: DOSSIERS[dossier] || dossier,
    t: nomsProduits.get(c) || (/^[0-9a-f]{8}-[0-9a-f-]{20,}$/.test(vieille?.t) ? 'Image sans nom' : vieille?.t) || c.split('/').pop().replace(/(-1280)?\.\w+$/, '').replace(/-[0-9a-f]{10}$/, '').replace(/^\d{8}-\d{4}-/, '').replace(/[-_]+/g, ' '),
    d: a ? `${a}-${m}-${j} ${heure}` : vieille?.d || '', l, h, o: o.length,
  };
});
mkdirSync(join(DIST, 'contenu'), { recursive: true });
writeFileSync(join(DIST, 'contenu/images.json'), JSON.stringify(bibliotheque));
writeFileSync(join(DIST, 'contenu/produits.json'), JSON.stringify(produits.map((p) => ({ id: p.id, nom: p.nom, prix: p.prix, image: photo(p) }))));
// La liste entière, pour l'onglet Boutique des réglages et la page des articles neufs.
writeFileSync(join(DIST, 'contenu/produits-complets.json'), JSON.stringify(produits));
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nDisallow: ${BASE}/wp-admin/\nDisallow: ${BASE}/reglages/\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ''}`);
const pages = [...MENU.map((m) => m[0]), ...MENU2.map((m) => m[0]), 'paint/', ...produits.map((p) => `produit/${p.id}/`)];
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${e(SITE)}/${p}</loc></url>`).join('')}</urlset>`);
writeFileSync(join(DIST, '.nojekyll'), '');
if (reglages.domaine && !BASE) writeFileSync(join(DIST, 'CNAME'), reglages.domaine);
console.log(`${pages.length + 3} pages construites dans ${DIST}`);
