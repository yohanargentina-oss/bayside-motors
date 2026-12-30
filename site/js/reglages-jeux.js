// Les réglages des jeux : la Caisse Mystère, la Caverne, le ticket à gratter et la précommande VIP.
const RARETES = [['common', 'Commun'], ['rare', 'Rare'], ['epic', 'Épique'], ['special', 'Édition limitée']];

export function creerOngletsJeux({ api, champ, coche, photo, ordre, brancher, sale, e, compte }) {
  const choix = (libelle, cle, valeur, liste) => `<label class="champ"><span>${libelle}</span><select data-cle="${cle}">${liste.map(([k, t]) => `<option value="${k}" ${k === valeur ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  // L'adresse Discord ne se montre qu'au propriétaire.
  const discord = (valeur, aide) => !compte().proprietaire ? '' : `<section><h2>Le message Discord</h2>${champ('Adresse du webhook', 'webhook', valeur, { type: 'password', plus: 'autocomplete="off"', aide: `${aide} Gardez cette adresse pour vous.` })}</section>`;
  const tableau = (titre, colonnes, lignes, vide) => `<section><h2>${titre}</h2><div class="tableau"><table><thead><tr>${colonnes.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${lignes.map((l) => `<tr>${l.map((c) => `<td>${e(c)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${colonnes.length}">${vide}</td></tr>`}</tbody></table></div></section>`;
  const lignes = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);
  // Une liste de noms collée d'un coup, comme dans l'ancien admin.
  const enMasse = (raretes) => `<fieldset><legend>Ajouter plusieurs lots d’un coup</legend>${champ('Un nom de lot par ligne', 'enPlus', '', { type: 'long' })}${choix('Leur rareté', 'enPlusRarete', 'common', raretes)}<button class="bouton calme" type="button" data-agir="masse">Ajouter ces lots</button></fieldset>`;

  /* La Caisse Mystère et la Caverne : mêmes codes, mêmes chances. Dans la Caverne, chaque lot ne se gagne qu'une fois. */
  const ongletCaisse = (jeu) => async (panneau) => {
    const caverne = jeu === 'caverne';
    const [{ reglages: etat }, { gagnants }] = await Promise.all([api('GET', jeu), api('GET', `${jeu}/gagnants`)]);
    etat.listeCodes = etat.codes.join('\n');
    function dessiner() {
      Object.assign(etat, { enPlus: '', enPlusRarete: 'common' });
      const restants = etat.lots.length;
      panneau.innerHTML = `<div class="formulaire large">
      ${caverne ? `<section><h2>${restants ? `Il reste ${restants} lot${restants > 1 ? 's' : ''} à gagner` : 'La Caverne est vide'}</h2><p>${restants ? 'Un lot gagné sort de la liste. Quand elle est vide, le jeu s’arrête.' : 'Personne ne peut jouer pour le moment. Ajoutez des lots en bas de cette page, puis enregistrez.'}</p></section>` : ''}
      <section><h2>Les codes</h2>${champ('Un code de 4 chiffres par ligne', 'listeCodes', etat.listeCodes, { type: 'long', lignes: 10 })}
        ${champ('Un code peut resservir après, en minutes', 'delaiCodeMinutes', etat.delaiCodeMinutes, { type: 'number', plus: 'min="0"', aide: 'Avec 0, un code ne sert qu’une seule fois.' })}</section>
      <section><h2>Les chances</h2><div class="trois">${champ('Lot rare, en %', 'rarePourcent', etat.rarePourcent, { type: 'number', plus: 'min="0" max="100"' })}${champ('Lot épique, en %', 'epicPourcent', etat.epicPourcent, { type: 'number', plus: 'min="0" max="100"' })}${champ('Édition limitée, 1 chance sur', 'specialUnSur', etat.specialUnSur, { type: 'number', plus: 'min="1"' })}</div></section>
      ${discord(etat.webhook, 'Chaque gain est annoncé dans ce salon.')}
      ${caverne ? `<section><h2>Les vidéos</h2><p>Une vidéo peut se jouer avant le gain. Collez son adresse, qui commence par https://. Sans vidéo, le gain s’affiche tout de suite.</p><div class="deux">${RARETES.map(([k, t]) => champ(`Lot ${t.toLowerCase()}`, `videos.${k}`, etat.videos[k])).join('')}</div></section>` : ''}
      ${tableau('Les derniers gagnants', ['Date', 'Client', 'Code', 'Gain'], gagnants.slice(0, 200).map((g) => [g.date, g.nom ?? g.client, g.code, typeof g.lot === 'object' ? g.lot.nom : g.lot]), caverne ? 'Personne n’a encore gagné de lot sur le nouveau site.' : 'Personne n’a encore ouvert de coffre.')}
      <section><h2>Les lots (${restants})</h2><div class="lots">${etat.lots.map((l, i) => `<div class="lot">${champ('Nom', `lots.${i}.nom`, l.nom)}${choix('Rareté', `lots.${i}.rarete`, l.rarete, RARETES)}${photo(`lots.${i}.image`, l.image)}<button class="retirer" type="button" data-agir="retirer" data-liste="lots" data-i="${i}">Retirer ce lot</button></div>`).join('')}</div>
        <button class="bouton calme" type="button" data-agir="lot">Ajouter un lot</button>${caverne ? enMasse(RARETES) : ''}</section></div>`;
    }
    dessiner();
    brancher(panneau, etat, {
      dessiner,
      agir(geste) {
        if (geste === 'masse') etat.lots.push(...lignes(etat.enPlus).map((nom) => ({ nom, rarete: etat.enPlusRarete, image: '' })));
        else etat.lots.push({ nom: '', rarete: 'common', image: '' });
        sale(); dessiner();
      },
      async enregistrer() {
        const codes = etat.listeCodes.split(/\s+/).filter(Boolean);
        const faux = codes.filter((c) => !/^\d{4}$/.test(c));
        if (faux.length) throw new Error(`Ces codes n’ont pas 4 chiffres : ${faux.slice(0, 5).join(', ')}. Corrigez-les, puis enregistrez.`);
        if (lignes(etat.enPlus).length) throw new Error('Des lots attendent dans « Ajouter plusieurs lots d’un coup ». Appuyez sur « Ajouter ces lots », ou videz la case, puis enregistrez.');
        const { listeCodes, enPlus, enPlusRarete, ...envoi } = etat;
        const r = await api('PUT', jeu, { ...envoi, codes });
        if (caverne) etat.serie = r.reglages.serie;
        return `C’est enregistré : ${new Set(codes).size} codes peuvent ouvrir ${caverne ? 'la Caverne' : 'le coffre'}.`;
      },
    });
  };

  async function ticket(panneau) {
    const { reglages: etat, tickets } = await api('GET', 'ticket');
    const types = RARETES.filter(([k]) => k !== 'epic');
    function dessiner() {
      Object.assign(etat, { enPlus: '', enPlusRarete: 'common' });
      panneau.innerHTML = `<div class="formulaire large">
      <section><h2>Les chances</h2><div class="trois">${champ('Lot rare, en %', 'rarePourcent', etat.rarePourcent, { type: 'number', plus: 'min="0" max="100"' })}${champ('Édition limitée, en %', 'specialPourcent', etat.specialPourcent, { type: 'number', plus: 'min="0" max="100"' })}${champ('Puis 1 chance sur', 'specialUnSur', etat.specialUnSur, { type: 'number', plus: 'min="1"' })}</div>
        <p>Pour une édition limitée, il faut réussir les deux tirages : d’abord le pourcentage, puis la chance sur ${e(etat.specialUnSur)}. Chaque personne a droit à un ticket toutes les 8 heures.</p></section>
      ${discord(etat.webhook, 'Chaque ticket est annoncé dans ce salon.')}
      ${tableau('Les derniers tickets', ['Date', 'Client', 'Lot'], tickets.map((t) => [t.date, t.nom, t.lot]), 'Personne n’a encore pris de ticket sur le nouveau site.')}
      <section><h2>Les lots (${etat.lots.length})</h2><p>Décochez un lot pour qu’il ne sorte plus, sans l’effacer.</p><div class="lots">${etat.lots.map((l, i) => `<div class="lot">${champ('Nom', `lots.${i}.nom`, l.nom)}${choix('Rareté', `lots.${i}.rarete`, l.rarete, types)}${coche('Ce lot peut sortir', `lots.${i}.actif`, l.actif)}<button class="retirer" type="button" data-agir="retirer" data-liste="lots" data-i="${i}">Retirer ce lot</button></div>`).join('')}</div>
        <button class="bouton calme" type="button" data-agir="lot">Ajouter un lot</button>${enMasse(types)}</section></div>`;
    }
    dessiner();
    brancher(panneau, etat, {
      dessiner,
      agir(geste) {
        if (geste === 'masse') etat.lots.push(...lignes(etat.enPlus).map((nom) => ({ nom, rarete: etat.enPlusRarete, actif: true })));
        else etat.lots.push({ nom: '', rarete: 'common', actif: true });
        sale(); dessiner();
      },
      async enregistrer() {
        if (lignes(etat.enPlus).length) throw new Error('Des lots attendent dans « Ajouter plusieurs lots d’un coup ». Appuyez sur « Ajouter ces lots », ou videz la case, puis enregistrez.');
        const { enPlus, enPlusRarete, ...envoi } = etat;
        await api('PUT', 'ticket', envoi);
        const n = etat.lots.filter((l) => l.actif && l.nom.trim()).length;
        return `C’est enregistré : ${n} lot${n > 1 ? 's peuvent' : ' peut'} sortir.`;
      },
    });
  }

  async function precommande(panneau) {
    const { reglages: etat, commandes } = await api('GET', 'precommande');
    etat.listeCodes = etat.codes.join('\n');
    function dessiner() {
      panneau.innerHTML = `<div class="formulaire large">
      <section><h2>Les codes VIP</h2>${champ('Un code par ligne', 'listeCodes', etat.listeCodes, { type: 'long', aide: 'Le client tape son code avec son nom pour entrer. Un code peut servir plusieurs fois.' })}</section>
      ${discord(etat.webhook, 'Chaque précommande est annoncée dans ce salon.')}
      <section><h2>Les précommandes reçues</h2>${commandes.map((c) => `<details class="question"><summary>${e(c.nom)}, le ${e(c.date)} (${e(c.numero)})</summary><ul>${[['Code VIP', c.code], ['Couleurs', c.couleurs], ...c.choix, ['Lieu de livraison', c.lieu], ['Demande au concierge', c.concierge]].map(([k, v]) => `<li><b>${e(k)} :</b> ${e(v)}</li>`).join('')}</ul></details>`).join('') || '<p>Aucune précommande n’est encore arrivée par le nouveau site.</p>'}</section>
      <section><h2>Les choix proposés au client</h2>${etat.categories.map((c, i) => `<fieldset><legend>${e(c.titre || 'Nouvelle catégorie')}</legend>
        <div class="deux">${champ('Titre', `categories.${i}.titre`, c.titre, { plus: 'maxlength="80"' })}${choix('Étape où le client choisit', `categories.${i}.etape`, c.etape, [['esthetique', 'Esthétique'], ['livraison', 'Livraison']])}</div>
        <div class="lots">${c.options.map((o, j) => `<div class="lot">${champ('Nom du choix', `categories.${i}.options.${j}.nom`, o.nom, { plus: 'maxlength="100"' })}${champ('Description', `categories.${i}.options.${j}.description`, o.description, { plus: 'maxlength="200"' })}${champ('Étiquette', `categories.${i}.options.${j}.badge`, o.badge, { plus: 'maxlength="20"', aide: 'Un petit mot dans le coin, par exemple VIP.' })}${coche('Demander une précision au client', `categories.${i}.options.${j}.texte`, o.texte)}${ordre(`categories.${i}.options`, j, c.options.length)}</div>`).join('')}</div>
        <button class="bouton calme" type="button" data-agir="option" data-i="${i}">Ajouter un choix</button>${ordre('categories', i, etat.categories.length)}</fieldset>`).join('')}
        <button class="bouton calme" type="button" data-agir="categorie">Ajouter une catégorie</button></section></div>`;
    }
    dessiner();
    brancher(panneau, etat, {
      dessiner,
      agir(geste, b) {
        const neuf = { nom: '', description: '', badge: '', texte: false };
        if (geste === 'option') etat.categories[b.dataset.i].options.push(neuf);
        else etat.categories.push({ titre: '', etape: 'esthetique', options: [neuf] });
        sale(); dessiner();
      },
      async enregistrer() {
        const codes = lignes(etat.listeCodes);
        const { listeCodes, ...envoi } = etat;
        await api('PUT', 'precommande', { ...envoi, codes });
        return `C’est enregistré : ${codes.length} code${codes.length > 1 ? 's' : ''} VIP ${codes.length > 1 ? 'ouvrent' : 'ouvre'} la page.`;
      },
    });
  }

  return { coffre: ongletCaisse('coffre'), caverne: ongletCaisse('caverne'), ticket, precommande };
}
