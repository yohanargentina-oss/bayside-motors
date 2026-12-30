// L'onglet « Fragments » de la page de réglages : ce que faisait l'admin de l'extension WordPress.
const RARETES = [['common', 'Commun'], ['rare', 'Rare'], ['epic', 'Épique'], ['special', 'Édition limitée']];
const STATUTS = { disponible: 'Disponible', utilise: 'Utilisé', expire: 'Expiré' };
const ECHANGES = { fait: 'Fait', annule: 'Annulé', invalide: 'Plus valable (joueur ou véhicule supprimé)' };
const TROP = 300; // au-delà, un tableau de codes ralentit la page : le filtre sert à trouver les autres

export function creerOngletFragments({ api, champ, coche, photo, brancher, dire, sale, e, compte }) {
  const options = (liste, valeur) => liste.map(([k, t]) => `<option value="${e(k)}" ${String(k) === String(valeur) ? 'selected' : ''}>${e(t)}</option>`).join('');
  const choix = (libelle, cle, valeur, liste) => `<label class="champ"><span>${libelle}</span><select data-cle="${cle}">${options(liste, valeur)}</select></label>`;
  // Ces champs servent à un seul bouton, juste en dessous : ils ne font pas partie des réglages à enregistrer.
  const saisir = (libelle, nom, o = {}) => `<label class="champ"><span>${libelle}</span>${
    o.liste ? `<select name="${nom}">${options(o.liste, o.valeur)}</select>`
      : o.lignes ? `<textarea name="${nom}" rows="${o.lignes}"></textarea>`
        : `<input name="${nom}" type="${o.type || 'text'}" value="${e(o.valeur ?? '')}" autocomplete="off" ${o.plus || ''}>`}${o.aide ? `<small>${o.aide}</small>` : ''}</label>`;
  const cocher = (libelle, nom, oui) => `<label class="coche"><input type="checkbox" name="${nom}" ${oui ? 'checked' : ''}><span>${libelle}</span></label>`;
  const bouton = (texte, agir, plus = '') => `<button class="bouton calme" type="button" data-agir="${agir}" ${plus}>${texte}</button>`;
  const petit = (texte, agir, id) => `<button class="retirer" type="button" data-agir="${agir}" data-id="${e(id)}">${texte}</button>`;
  const tableau = (colonnes, lignes, vide) => `<div class="tableau"><table><thead><tr>${colonnes.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${lignes.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${colonnes.length}">${vide}</td></tr>`}</tbody></table></div>`;
  const lireSaisie = (bloc) => Object.fromEntries([...bloc.querySelectorAll('[name]')].map((x) => [x.name, x.type === 'checkbox' ? x.checked : x.type === 'number' ? Number(x.value) : x.value]));

  return async function ongletFragments(panneau) {
    const recu = await api('GET', 'fragments');
    const etat = recu.reglages;
    let { jeu } = recu;
    const filtre = { texte: '', vendeur: '', statut: '', joueur: '' };
    let echange = { a: '', b: '' };

    /* ---- sections repliées : leur contenu n'est écrit qu'à l'ouverture */
    const ouverts = new Set(['codes', 'demandes']);
    const contenus = new Map();
    const pli = (cle, titre, contenu) => {
      contenus.set(cle, contenu);
      return `<details class="question" data-pli="${e(cle)}" ${ouverts.has(cle) ? 'open' : ''}><summary>${titre}</summary><div class="formulaire" style="gap:16px">${ouverts.has(cle) ? contenu() : ''}</div></details>`;
    };
    const refaire = (cle) => { const d = [...panneau.querySelectorAll('[data-pli]')].find((x) => x.dataset.pli === cle); if (d?.open) d.lastElementChild.innerHTML = contenus.get(cle)(); };
    panneau.addEventListener('toggle', (ev) => {
      const cle = ev.target.dataset?.pli;
      if (!cle) return;
      if (!ev.target.open) ouverts.delete(cle);
      else if (!ouverts.has(cle)) { ouverts.add(cle); refaire(cle); }
    }, true);

    /* ---- petits outils */
    const joueur = (id) => jeu.joueurs.find((j) => j.id === Number(id));
    const nomDe = (id) => { const j = joueur(id); return j ? (j.affiche ? `${j.affiche} (${j.nom})` : j.nom) : `Joueur #${id}, supprimé`; };
    const parNom = () => [...jeu.joueurs].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
    const listeJoueurs = () => [['', 'Choisir un joueur…'], ...parNom().map((j) => [j.id, nomDe(j.id)])];
    const listeVendeurs = () => [['', 'Sans vendeur'], ...jeu.vendeurs.filter((v) => v.actif).map((v) => [v.id, v.nom])];
    const nomVendeur = (id) => jeu.vendeurs.find((v) => v.id === id)?.nom ?? '';
    const vehiculesConnus = () => etat.vehicules.filter((v) => v.cle).map((v) => [v.cle, v.nom]);
    const nomVehicule = (cle) => etat.vehicules.find((v) => v.cle === cle)?.nom ?? cle;
    const total = (j) => Object.values(j.fragments).reduce((n, f) => n + Object.keys(f).length, 0);
    const date = (t) => (t ? e(t.slice(0, 16).replace(/^(\d+)-(\d+)-(\d+)/, '$3/$2/$1')) : '');
    const aujourdhui = () => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());

    // Le jour d'un code est celui où il sert : un code qui expire à minuit appartient à la veille.
    function jourDe(c) {
      if (!c.expire) return ['', 'Sans jour'];
      const j = new Date(Date.parse(`${c.expire.replace(' ', 'T')}Z`) - 1000).toISOString().slice(0, 10);
      const nom = new Date(j).toLocaleDateString('fr-FR', { weekday: 'long', timeZone: 'UTC' });
      return [j, `${nom[0].toUpperCase()}${nom.slice(1)} ${j.split('-').reverse().join('/')}`];
    }
    const destinataire = (c) => c.reserve.map((id) => joueur(id)?.nom ?? `#${id}`).join(', ');
    function codesFiltres() {
      const t = filtre.texte.trim().toLowerCase();
      return jeu.codes.filter((c) => (!t || c.code.toLowerCase().includes(t) || destinataire(c).toLowerCase().includes(t))
        && (!filtre.vendeur || String(c.vendeur ?? '') === filtre.vendeur) && (!filtre.statut || c.statut === filtre.statut));
    }
    // Une ligne par joueur et par jour, avec ses codes : prête à coller dans un tableur.
    function lignesDeCodes() {
      const groupes = new Map();
      for (const c of [...codesFiltres()].sort((a, b) => a.id - b.id)) {
        const [tri, jour] = jourDe(c);
        const cle = JSON.stringify([tri, destinataire(c), c.vendeur]);
        if (!groupes.has(cle)) groupes.set(cle, { tri, jour, joueur: destinataire(c), codes: [] });
        groupes.get(cle).codes.push(c.code);
      }
      const n = Math.max(1, jeu.codesParJour);
      return [...groupes.values()].sort((a, b) => b.tri.localeCompare(a.tri) || a.joueur.localeCompare(b.joueur, 'fr'))
        .flatMap((g) => Array.from({ length: Math.ceil(g.codes.length / n) }, (_, i) => [g.joueur || 'Tout le monde', g.codes.slice(i * n, (i + 1) * n).join(' | '), g.jour]));
    }

    /* ---- contenus */
    const blocCodes = () => `
      <fieldset><legend>Créer des codes pour un joueur</legend>
        <div class="deux">${saisir('Nom et prénom du joueur', 'joueur', { aide: 'Seul ce joueur pourra utiliser ces codes. S’il n’existe pas encore, il est créé.' })}${saisir('Vendeur', 'vendeur', { liste: listeVendeurs(), aide: 'Son nom est écrit dans le message Discord quand le code est utilisé.' })}</div>
        ${saisir('Nombre de codes', 'nombre', { type: 'number', valeur: 1, plus: 'min="1" max="50"' })}
        ${cocher('Expirent ce soir (minuit)', 'expireCeSoir', true)}
        ${cocher('Code événementiel (sans restriction) : il n’expire pas et ne compte pas dans la limite du jour', 'libre', false)}
        ${bouton('Créer ces codes', 'codes/generer')}</fieldset>
      <fieldset><legend>Ajouter une liste de codes</legend>
        ${saisir('Un code par ligne', 'codes', { lignes: 6 })}
        <div class="deux">${saisir('Nombre d’utilisations par code', 'utilisations', { type: 'number', valeur: 1, plus: 'min="0"', aide: 'Avec 0, un code sert autant de fois qu’on veut, une fois par joueur.' })}${saisir('Réservés à ce joueur (optionnel)', 'joueur', { aide: 'Laissez vide pour que tout le monde puisse les utiliser.' })}</div>
        ${bouton('Écrire 10 codes au hasard dans la liste', 'hasard')}${bouton('Ajouter cette liste', 'codes')}</fieldset>
      <fieldset><legend>Faire le ménage</legend>
        ${bouton('Supprimer les codes expirés jamais utilisés', 'menage', 'data-id="expires"')}${bouton('Supprimer les codes épuisés', 'menage', 'data-id="uses"')}${bouton('Supprimer tous les codes', 'menage', 'data-id="tous"')}</fieldset>
      <div class="trois" data-filtres>${saisir('Chercher un code ou un joueur', 'texte', { valeur: filtre.texte })}${saisir('Vendeur', 'vendeur', { valeur: filtre.vendeur, liste: [['', 'Tous'], ...jeu.vendeurs.map((v) => [v.id, v.nom])] })}${saisir('Statut', 'statut', { valeur: filtre.statut, liste: [['', 'Tous'], ...Object.entries(STATUTS)] })}</div>
      <div data-resultat="codes">${resultatCodes()}</div>`;

    function resultatCodes() {
      const codes = codesFiltres();
      const lignes = lignesDeCodes();
      return `<div class="deux">${bouton('📋 Copier pour Google Sheets', 'copier')}${bouton('Télécharger en CSV', 'csv')}</div>
        ${tableau(['Joueur assigné', 'Codes', 'Jour du code'], lignes.slice(0, TROP).map((l) => l.map(e)), 'Aucun code ici.')}
        <h3>Code par code</h3>
        ${codes.length > TROP ? `<p>Voici les ${TROP} codes les plus récents sur ${codes.length}. Cherchez un joueur ou un code pour trouver les autres.</p>` : ''}
        ${tableau(['Code', 'Joueur', 'Vendeur', 'Statut', 'Utilisé', 'Expire', ''], codes.slice(0, TROP).map((c) => [e(c.code), e(destinataire(c) || 'Tout le monde'), e(nomVendeur(c.vendeur)),
          `${STATUTS[c.statut]}${c.libre ? ', événementiel' : ''}`, `${c.usages.length}/${c.max || 'illimité'}${c.usages.length ? `, ${e(c.usages.map((u) => joueur(u.joueur)?.nom ?? `#${u.joueur}`).slice(-3).join(', '))}` : ''}`, date(c.expire), petit('Supprimer', 'codes/supprimer', c.id)]), 'Aucun code ici.')}`;
    }

    const blocSemaine = () => {
      const reguliers = parNom().filter((j) => j.regulier);
      return `<p>Chaque joueur régulier reçoit ses codes pour les sept jours de la semaine. Un code sert le jour prévu et expire à minuit.</p>
      <fieldset><legend>Générer la semaine</legend>
        <div class="trois">${saisir('Un jour de la semaine voulue', 'debut', { type: 'date', valeur: aujourdhui(), aide: 'La semaine part du lundi. Les jours déjà passés sont sautés.' })}${saisir('Codes par jour et par joueur', 'parJour', { type: 'number', valeur: jeu.codesParJour, plus: 'min="1" max="50"' })}${saisir('Vendeur', 'vendeur', { liste: listeVendeurs() })}</div>
        <p>Si vous relancez la même semaine, seuls les codes qui manquent sont créés.</p>
        ${bouton(`Générer la semaine pour ${reguliers.length} joueur(s)`, 'codes/semaine')}</fieldset>
      <fieldset><legend>Ajouter un joueur régulier</legend><div class="deux">${saisir('Nom et prénom', 'nom')}${saisir('Note pour vous (optionnel)', 'note', { plus: 'maxlength="255"' })}</div>${bouton('Ajouter ce joueur', 'regulier')}</fieldset>
      ${tableau(['Joueur', 'Note', 'Depuis', ''], reguliers.map((j) => [e(nomDe(j.id)), e(j.regulier.note), date(j.regulier.depuis), petit('Retirer', 'plus-regulier', j.id)]), 'Aucun joueur régulier pour le moment.')}`;
    };

    const blocVendeurs = () => `<p>Un vendeur est la personne qui donne le code au client.</p>
      <fieldset><legend>Ajouter un vendeur</legend>${saisir('Nom du vendeur', 'nom', { plus: 'maxlength="191"' })}${bouton('Ajouter ce vendeur', 'vendeur')}</fieldset>
      ${jeu.vendeurs.map((v) => `<fieldset data-id="${v.id}"><legend>${e(v.nom)}, ${v.codes} code(s)</legend>${saisir('Nom', 'nom', { valeur: v.nom })}${cocher('Il peut encore donner des codes', 'actif', v.actif)}<div class="deux">${bouton('Enregistrer ce vendeur', 'vendeur', `data-id="${v.id}"`)}${petit('Supprimer', 'vendeur/supprimer', v.id)}</div></fieldset>`).join('')}`;

    const joueursFiltres = () => { const t = filtre.joueur.trim().toLowerCase(); return parNom().filter((j) => !t || `${j.nom} ${j.affiche}`.toLowerCase().includes(t)); };
    const listeDesJoueurs = () => joueursFiltres().slice(0, TROP).map((j) => pli(`joueur-${j.id}`, `${e(nomDe(j.id))} : ${total(j)} fragment(s), ${j.tickets} ticket(s)`, () => blocJoueur(joueur(j.id)))).join('') || '<p>Aucun joueur ici.</p>';
    const blocJoueurs = () => `
      <fieldset><legend>Ajouter un joueur</legend><div class="deux">${saisir('Nom et prénom', 'nom', { aide: 'C’est le nom qu’il tape pour gratter ses tickets.' })}${saisir('Nom affiché (optionnel)', 'affiche', { aide: 'C’est le nom que les autres voient. Sans lui, ils voient le nom qu’il tape.' })}</div>${bouton('Ajouter ce joueur', 'joueur')}</fieldset>
      <div data-filtres>${saisir('Chercher un joueur', 'joueur', { valeur: filtre.joueur })}</div>
      <div class="formulaire" style="gap:10px" data-resultat="joueurs">${listeDesJoueurs()}</div>`;
    const blocJoueur = (j) => `
      <fieldset>${saisir('Nom affiché aux autres joueurs', 'affiche', { valeur: j.affiche, plus: 'maxlength="191"', aide: 'Sans nom affiché, le classement et la page d’échange montrent le nom qu’il tape pour jouer. N’importe qui peut alors l’utiliser.' })}${bouton('Enregistrer ce nom', 'joueur/nom', `data-id="${j.id}"`)}</fieldset>
      ${etat.vehicules.filter((v) => v.cle).map((v) => {
        const siens = Object.entries(j.fragments[v.cle] ?? {});
        return `<p><b>${e(v.nom)}</b> : ${siens.length}/${v.nombre} fragments. ${siens.map(([n, q]) => `${n}${q > 1 ? ` (x${q})` : ''}`).join(', ')}<br><small>À obtenir par échange : ${(j.exclusifs[v.cle] ?? []).join(', ') || 'aucun'}</small></p>`;
      }).join('')}
      <fieldset><legend>Donner ou retirer un fragment</legend><div class="trois">${saisir('Véhicule', 'vehicule', { liste: vehiculesConnus() })}${saisir('Numéro du fragment', 'numero', { type: 'number', valeur: 1, plus: 'min="1"' })}${saisir('Nombre d’exemplaires', 'nombre', { type: 'number', valeur: 1, plus: 'min="1" max="50"' })}</div>
        <div class="deux">${bouton('Donner', 'donner', `data-id="${j.id}"`)}${bouton('Retirer', 'reprendre', `data-id="${j.id}"`)}</div></fieldset>
      <div class="deux">${bouton('Refaire ses fragments exclusifs', 'joueur/exclusifs', `data-id="${j.id}"`)}${petit('Supprimer ce joueur', 'joueur/supprimer', j.id)}</div>`;

    // Tout ce que possède un joueur, à cocher pour l'échange.
    const aCocher = (id, cote) => {
      const j = joueur(id);
      if (!j) return '<p>Choisissez un joueur pour voir ses fragments.</p>';
      const l = Object.entries(j.fragments).flatMap(([cle, f]) => Object.entries(f).map(([n, q]) => ({ cle, n, q })));
      return l.map((f) => `<label class="coche"><input type="checkbox" data-donne="${cote}" value="${e(`${f.cle}|${f.n}`)}"><span>${e(nomVehicule(f.cle))}, fragment ${f.n} (x${f.q})</span></label>`).join('') || '<p>Ce joueur n’a aucun fragment.</p>';
    };
    const blocDemandes = () => `
      ${jeu.demandes.map((d) => `<fieldset><legend>${e(nomDe(d.joueur))} et ${e(nomDe(d.partenaire))}, le ${date(d.date)}</legend>
        <p><b>${e(nomDe(d.joueur))} donne :</b> ${e(d.siens) || 'rien d’écrit'}</p><p><b>${e(nomDe(d.partenaire))} donne :</b> ${e(d.autres) || 'rien d’écrit'}</p>
        <div class="deux">${bouton('Choisir les fragments', 'preparer', `data-id="${e(d.id)}"`)}${petit('Refuser la demande', 'demande/supprimer', d.id)}</div></fieldset>`).join('') || '<p>Aucune demande en attente.</p>'}
      ${jeu.demandes.length > 1 ? bouton('Refuser toutes les demandes', 'demande/supprimer', 'data-id="toutes"') : ''}
      <fieldset data-echange><legend>Faire un échange</legend>
        <p>Choisissez les deux joueurs, puis cochez ce que chacun donne. Un exemplaire de chaque fragment coché change de main tout de suite.</p>
        <div class="deux"><div>${saisir('Premier joueur', 'a', { liste: listeJoueurs(), valeur: echange.a })}${aCocher(echange.a, 'a')}</div><div>${saisir('Second joueur', 'b', { liste: listeJoueurs(), valeur: echange.b })}${aCocher(echange.b, 'b')}</div></div>
        ${bouton('Faire cet échange', 'echange')}</fieldset>`;
    const blocEchanges = () => tableau(['Numéro', 'Date', 'Joueurs', 'Fragments', 'État', ''], jeu.echanges.map((t) => [`#${t.id}`, date(t.date), `${e(t.nomA)} et ${e(t.nomB)}`,
      [t.a, t.b].map((de) => `${e(de === t.a ? t.nomA : t.nomB)} donne : ${t.articles.filter((x) => x.de === de).map((x) => `${e(nomVehicule(x.cle))} ${x.n}`).join(', ') || 'rien'}`).join('<br>'),
      `${ECHANGES[t.statut]}${t.annuleLe ? `, le ${date(t.annuleLe)}` : ''}`, t.statut === 'fait' && t.articles.length ? petit('Annuler', 'echange/annuler', t.id) : '']), 'Aucun échange pour le moment.');

    const blocVehicule = (i) => () => {
      const v = etat.vehicules[i];
      while (v.fragments.length < v.nombre) v.fragments.push({ image: '', rarete: 'common', forge: false });
      const c = `vehicules.${i}`;
      return `${photo(`${c}.image`, v.image)}<div class="deux">${champ('Nom', `${c}.nom`, v.nom, { plus: 'maxlength="100"' })}${champ('Nombre de fragments', `${c}.nombre`, v.nombre, { type: 'number', plus: 'min="1" max="255"' })}</div>
        <div class="ordre"><button type="button" data-agir="monter" data-liste="vehicules" data-i="${i}" ${i ? '' : 'disabled'}>Monter</button><button type="button" data-agir="descendre" data-liste="vehicules" data-i="${i}" ${i < etat.vehicules.length - 1 ? '' : 'disabled'}>Descendre</button>${petit('Supprimer ce véhicule', 'vehicule/supprimer', i)}</div>
        ${pli(`fragments-${v.cle || i}`, `Les ${v.nombre} fragments`, () => `<p>Un fragment de forge ne sort jamais au grattage : il se gagne seulement à la forge.</p><div class="lots">${v.fragments.slice(0, v.nombre).map((f, k) => `<div class="lot"><b>Fragment ${k + 1}</b>${photo(`${c}.fragments.${k}.image`, f.image).replace('<img ', '<img loading="lazy" ')}${choix('Rareté', `${c}.fragments.${k}.rarete`, f.rarete, RARETES)}${coche('Seulement à la forge', `${c}.fragments.${k}.forge`, f.forge)}</div>`).join('')}</div>`)}`;
    };

    const blocBilan = () => {
      const { bilan: b } = jeu;
      const rang = [...jeu.joueurs].sort((x, y) => total(y) - total(x) || y.tickets - x.tickets).slice(0, 10);
      return `<p>${b.joueurs} joueur(s), ${b.tickets} ticket(s) grattés, ${b.codes} code(s) dont ${b.codesRestants} encore à utiliser.</p>
        ${tableau(['Véhicule', 'Fragments à réunir', 'Fragments distribués', 'Joueurs qui l’ont complété'], b.parVehicule.map((v) => [e(v.nom), v.necessaires, v.distribues, v.complets]), 'Aucun véhicule.')}
        ${tableau(['Rareté', 'Fragments distribués'], RARETES.map(([k, t]) => [t, b.raretes[k]]), '')}
        ${tableau(['Les 10 premiers joueurs', 'Fragments', 'Tickets'], rang.map((j) => [e(nomDe(j.id)), total(j), j.tickets]), 'Aucun joueur pour le moment.')}
        ${tableau(['Jour', 'Tickets grattés'], b.activite.map(([j, n]) => [e(j.split('-').reverse().join('/')), n]).reverse(), 'Aucun ticket ces 30 derniers jours.')}`;
    };

    const nombreChamp = (t, cle, plus, aide) => champ(t, cle, etat[cle], { type: 'number', plus, aide });
    function dessiner() {
      contenus.clear();
      panneau.innerHTML = `<div class="formulaire large">
      <section><h2>Les joueurs et leurs codes</h2>
        ${pli('codes', `Les codes (${jeu.codes.length})`, blocCodes)}
        ${pli('semaine', `Les joueurs réguliers et leur semaine (${jeu.joueurs.filter((j) => j.regulier).length})`, blocSemaine)}
        ${pli('demandes', `Les échanges à valider (${jeu.demandes.length})`, blocDemandes)}
        ${pli('echanges', `Les échanges déjà faits (${jeu.echanges.length})`, blocEchanges)}
        ${pli('joueurs', `Les joueurs (${jeu.joueurs.length})`, blocJoueurs)}
        ${pli('vendeurs', `Les vendeurs (${jeu.vendeurs.length})`, blocVendeurs)}
        ${pli('bilan', 'Le bilan du jeu', blocBilan)}
        <p>Dans cette partie, chaque bouton agit tout de suite. La partie suivante attend le bouton « Enregistrer », en bas de la page.</p></section>
      <section><h2>Les véhicules</h2>${etat.vehicules.map((v, i) => pli(`vehicule-${v.cle || `neuf-${i}`}`, `${e(v.nom || 'Nouveau véhicule')} (${v.nombre} fragments)`, blocVehicule(i))).join('')}${bouton('Ajouter un véhicule', 'ajouter-vehicule')}</section>
      <section><h2>Les chances</h2><div class="trois">${nombreChamp('Rare (%)', 'rarePourcent', 'min="0" max="100"')}${nombreChamp('Epic (%)', 'epicPourcent', 'min="0" max="100"')}${nombreChamp('Special (1 sur N)', 'specialUnSur', 'min="0"', 'Avec 0, un fragment spécial ne sort jamais au tirage.')}</div>
        <p>Le reste des tickets donne un fragment commun. Si un véhicule n’a pas la rareté tirée, le ticket donne la rareté juste en dessous.</p></section>
      <section><h2>Les règles</h2><div class="trois">${nombreChamp('Limite quotidienne par joueur', 'limiteJour', 'min="1"', 'Nombre de tickets par jour. Le compte repart à minuit.')}${nombreChamp('Fragments exclusifs par joueur', 'exclusifsParJoueur', 'min="0"', 'Ces fragments ne sortent jamais pour ce joueur : il doit les obtenir par échange.')}${nombreChamp('Coût de la forge (doublons)', 'coutForge', 'min="1"')}</div>
        ${champ('Liste des noms autorisés (optionnel)', 'nomsAutorises', etat.nomsAutorises, { type: 'long', aide: 'Un nom par ligne. Si vide, tout le monde peut participer.' })}</section>
      <section><h2>Le ticket, les sons et les vidéos</h2><p>Image "Titre" du ticket</p>${photo('titreTicket', etat.titreTicket)}
        <p>Pour un son ou une vidéo, écrivez l’adresse du fichier : un fichier du site, comme medias/fragments-forge.mp4, ou une adresse qui commence par https://. Si la case est vide, le jeu utilise son propre son ou sa propre animation.</p>
        <div class="deux">${champ('Son de grattage', 'sonGrattage', etat.sonGrattage)}${champ('Son de victoire', 'sonVictoire', etat.sonVictoire)}${champ('Vidéo de forge', 'videoForge', etat.videoForge)}${champ('Vidéo d’échange', 'videoEchange', etat.videoEchange)}</div></section>
      ${compte().proprietaire ? `<section><h2>Le message Discord</h2>${champ('Adresse du webhook', 'webhook', etat.webhook, { type: 'password', plus: 'autocomplete="off"', aide: 'Chaque ticket, forge, échange et véhicule complété est annoncé dans ce salon. Gardez cette adresse pour vous.' })}</section>
      <section><h2>Tout recommencer</h2><p>Ce bouton efface tous les joueurs, leurs fragments et leurs échanges. Les codes, les vendeurs et les réglages restent.</p>${bouton('Remettre le jeu à zéro', 'remise-a-zero')}</section>` : ''}</div>`;
    }

    /* ---- gestes */
    async function envoyer(chemin, corps, question) {
      if (question && !confirm(question)) return;
      dire('Un instant…');
      try {
        const r = await api('POST', `fragments/${chemin}`, corps);
        jeu = r.jeu;
        dessiner();
        dire(r.message);
      } catch (err) { dire(err.message, true); }
    }
    const coches = (cote) => [...panneau.querySelectorAll(`[data-donne="${cote}"]:checked`)].map((x) => x.value);
    const csv = (v) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`; // l'apostrophe empêche un tableur d'y lire une formule

    async function agir(geste, b) {
      const { id } = b.dataset;
      const n = Number(id);
      const s = lireSaisie(b.closest('fieldset') ?? document.createElement('i'));
      if (geste === 'codes/generer') await envoyer(geste, { ...s, vendeur: Number(s.vendeur) || null });
      else if (geste === 'codes') await envoyer(geste, s);
      else if (geste === 'hasard') {
        const pris = new Set(jeu.codes.map((c) => c.code));
        const libres = Array.from({ length: 10000 }, (_, i) => String(i).padStart(4, '0')).filter((c) => !pris.has(c));
        const zone = b.closest('fieldset').querySelector('textarea');
        const tires = Array.from({ length: Math.min(10, libres.length) }, () => libres.splice(crypto.getRandomValues(new Uint32Array(1))[0] % libres.length, 1)[0]);
        zone.value = [zone.value.trim(), ...tires].filter(Boolean).join('\n');
      } else if (geste === 'codes/semaine') {
        await envoyer(geste, { ...s, vendeur: Number(s.vendeur) || null }, `Générer la semaine pour TOUS les joueurs réguliers (${jeu.joueurs.filter((j) => j.regulier).length}) ?`);
      } else if (geste === 'menage') {
        await envoyer('codes/supprimer', { quoi: id }, {
          tous: '⚠️ Attention : Supprimer TOUS les codes du système ? Cette action est irréversible.',
          uses: 'Supprimer tous les codes épuisés ? Les fragments gagnés restent aux joueurs.',
          expires: 'Supprimer tous les codes expirés que personne n’a utilisés ?',
        }[id]);
      } else if (geste === 'codes/supprimer') await envoyer(geste, { id: n }, 'Supprimer ce code ?');
      else if (geste === 'copier') {
        const texte = [['Joueur assigné', 'Codes', 'Jour du code'], ...lignesDeCodes()].map((l) => l.join('\t')).join('\n');
        try { await navigator.clipboard.writeText(texte); dire('Les codes sont copiés. Collez-les dans Google Sheets.'); } catch { dire('Le navigateur n’a pas permis de copier. Téléchargez plutôt le fichier CSV.', true); }
      } else if (geste === 'csv') {
        const texte = [['Joueur assigné', 'Codes', 'Jour du code'], ...lignesDeCodes()].map((l) => l.map(csv).join(',')).join('\r\n');
        const lien = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['\ufeff', texte], { type: 'text/csv' })), download: `codes-fragments-${aujourdhui()}.csv` });
        lien.click();
        setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
      } else if (geste === 'regulier') await envoyer('joueur/regulier', { ...s, regulier: true });
      else if (geste === 'plus-regulier') await envoyer('joueur/regulier', { id: n, regulier: false }, 'Retirer ce joueur de la liste des réguliers ? (ses codes existants sont conservés)');
      else if (geste === 'vendeur') await envoyer(geste, id ? { ...s, id: n } : s);
      else if (geste === 'vendeur/supprimer') await envoyer(geste, { id: n }, 'Supprimer ce vendeur ? Les codes existants seront conservés mais détachés.');
      else if (geste === 'joueur') await envoyer(geste, s);
      else if (geste === 'joueur/nom') await envoyer(geste, { ...s, id: n });
      else if (geste === 'donner' || geste === 'reprendre') await envoyer('joueur/fragment', { ...s, id: n, nombre: geste === 'donner' ? s.nombre : -s.nombre });
      else if (geste === 'joueur/exclusifs') await envoyer(geste, { id: n }, 'Régénérer les fragments exclusifs de ce joueur ?');
      else if (geste === 'joueur/supprimer') await envoyer(geste, { id: n }, 'Supprimer ce joueur et toutes ses données (fragments, usages) ?');
      else if (geste === 'preparer') {
        const d = jeu.demandes.find((x) => x.id === id);
        echange = { a: String(d.joueur), b: String(d.partenaire) };
        refaire('demandes');
        panneau.querySelector('[data-echange]').scrollIntoView({ block: 'start' });
      } else if (geste === 'demande/supprimer') await envoyer(geste, { id }, id === 'toutes' ? 'Supprimer TOUTES les demandes en attente ?' : 'Supprimer cette demande ?');
      else if (geste === 'echange') {
        if (!echange.a || !echange.b) { dire('Choisissez les deux joueurs, puis cochez les fragments à échanger.', true); return; }
        await envoyer(geste, { a: Number(echange.a), b: Number(echange.b), aDonne: coches('a'), bDonne: coches('b') }, 'Confirmer cet échange ? Les fragments cochés seront transférés immédiatement.');
      } else if (geste === 'echange/annuler') await envoyer(geste, { id: n }, "Annuler cet échange ? Les fragments seront rendus à leurs propriétaires d'origine.");
      else if (geste === 'remise-a-zero') await envoyer(geste, { confirmer: true }, "Attention : Cela va effacer TOUS les joueurs, fragments et historiques d'utilisation. Les codes créés seront conservés mais leurs utilisations remises à zéro. Continuer ?");
      else if (geste === 'ajouter-vehicule') {
        etat.vehicules.push({ cle: '', nom: '', nombre: 15, image: '', fragments: [] });
        ouverts.add(`vehicule-neuf-${etat.vehicules.length - 1}`);
        sale(); dessiner();
      } else if (geste === 'vehicule/supprimer') {
        const v = etat.vehicules[n];
        if (!v.cle) { etat.vehicules.splice(n, 1); dessiner(); return; } // jamais enregistré : il n'existe que sur cette page
        if (!confirm('Supprimer ce véhicule ?\n\nCela retirera le véhicule de la liste et supprimera aussi les fragments déjà collectés.')) return;
        dire('Un instant…');
        try {
          const r = await api('POST', `fragments/${geste}`, { cle: v.cle });
          jeu = r.jeu;
          etat.vehicules.splice(n, 1);
          dessiner();
          dire(r.message);
        } catch (err) { dire(err.message, true); }
      }
    }

    // Les filtres et le choix des joueurs redessinent seulement leur partie : on garde le curseur dans la case.
    panneau.addEventListener('input', (ev) => {
      const { name, value } = ev.target;
      if (ev.target.closest('[data-filtres]')) {
        filtre[name] = value;
        const quoi = name === 'joueur' ? 'joueurs' : 'codes';
        panneau.querySelector(`[data-resultat="${quoi}"]`).innerHTML = quoi === 'joueurs' ? listeDesJoueurs() : resultatCodes();
      } else if (ev.target.closest('[data-echange]') && (name === 'a' || name === 'b')) { echange[name] = value; refaire('demandes'); panneau.querySelector(`[data-echange] [name="${name}"]`).focus(); }
    });

    dessiner();
    brancher(panneau, etat, {
      dessiner, agir,
      async enregistrer() {
        const sansNom = etat.vehicules.find((v) => !v.nom.trim() || !(v.nombre >= 1 && v.nombre <= 255));
        if (sansNom) throw new Error(`Il manque le nom ou le nombre de fragments ${sansNom.nom ? `de « ${sansNom.nom} »` : 'd’un véhicule'}. Écrivez un nom et un nombre entre 1 et 255, puis enregistrez.`);
        const vides = [['rarePourcent', 'Rare (%)'], ['epicPourcent', 'Epic (%)'], ['specialUnSur', 'Special (1 sur N)'], ['limiteJour', 'Limite quotidienne par joueur'], ['exclusifsParJoueur', 'Fragments exclusifs par joueur'], ['coutForge', 'Coût de la forge']].filter(([k]) => etat[k] === null);
        if (vides.length) throw new Error(`La case « ${vides[0][1]} » est vide. Écrivez un nombre, puis enregistrez.`);
        const r = await api('PUT', 'fragments', etat);
        Object.assign(etat, r.reglages);
        jeu = r.jeu;
        dessiner();
        return `C’est enregistré : ${etat.vehicules.length} véhicule(s) à collectionner.`;
      },
    });
  };
}
