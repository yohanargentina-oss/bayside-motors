// Les trois pages du jeu des fragments. Comme sur l'ancien site : gratter, collection et forge sur la première, puis l'échange et le classement.
export function pagesFragments({ u, e }) {
  const titre = (nom, l, h, alt) => `<h1 class="fragments-titre"><img src="${u(`images/fragments/titre-${nom}-900.webp`)}" width="${l}" height="${h}" alt="${e(alt)}"></h1>`;
  const page = (o) => ({ script: 'js/fragments.js', styles: ['fragments.css'], classe: 'page-fragments', ...o });
  const partie = (titreBloc, nom, fragments, exemple, libelleNom) => `<fieldset class="partie">
      <legend>${titreBloc}</legend>
      <label><span>${libelleNom}</span><select name="${nom}" required><option value="">— Sélectionner —</option></select></label>
      <label><span>${nom === 'joueur' ? 'Fragments que vous échangez' : 'Fragments que votre partenaire échange'}</span><textarea name="${fragments}" rows="2" maxlength="500" placeholder="${exemple}"></textarea></label>
    </fieldset>`;

  return [
    page({
      chemin: 'fragment/', titre: 'Fragments | Bayside Motors',
      description: 'Entrez votre code chez Bayside Motors, grattez votre ticket et gagnez un fragment de véhicule. Réunissez tous les fragments pour compléter le véhicule.',
      corps: `
<div class="boite">
${titre('scratch', 571, 344, 'Fragment Scratch')}
<section class="carte" id="gratter">
  <h2>Obtenir un fragment de véhicule</h2>
  <form novalidate>
    <div class="cote">
      <input name="nom" placeholder="Nom &amp; prénom" aria-label="Nom et prénom" autocomplete="off" maxlength="191">
      <input name="code" placeholder="Code" aria-label="Code" autocomplete="off" maxlength="64">
    </div>
    <button class="agir" type="submit" hidden>Obtenir mon fragment</button>
  </form>
  <p class="mot" role="status"></p>
  <div class="ticket-zone"></div>
</section>
<section class="carte" id="collection">
  <h2>Ma collection de fragments</h2>
  <form novalidate>
    <input name="nom" placeholder="Nom &amp; prénom" aria-label="Nom et prénom" autocomplete="off" maxlength="191">
    <button class="agir" type="submit">Afficher ma collection</button>
  </form>
  <p class="mot" role="status"></p>
  <div class="vue"></div>
</section>
<p class="fragments-titre"><img src="${u('images/fragments/titre-forge-900.webp')}" width="461" height="260" alt="" loading="lazy"></p>
<section class="carte" id="forge">
  <h2>La Forge</h2>
  <p class="intro">Sacrifiez des <strong>fragments doublons</strong> pour forger un fragment manquant.</p>
  <form novalidate>
    <input name="nom" placeholder="Nom &amp; prénom" aria-label="Nom et prénom" autocomplete="off" maxlength="191">
    <button class="agir" type="submit">Afficher mes doublons</button>
  </form>
  <div class="vue"></div>
  <p class="mot" role="status"></p>
  <div class="scene"></div>
</section>
</div>`,
    }),
    page({
      chemin: 'trade/', titre: 'Échange de fragments | Bayside Motors',
      description: 'Choisissez le joueur avec qui vous échangez vos fragments. L’organisateur valide l’échange, et vous le voyez se faire en direct sur cette page.',
      corps: `
<div class="boite">
${titre('echange', 600, 338, 'Échange de fragments')}
<section class="carte" id="echange">
  <h2>Échange de fragments</h2>
  <form novalidate>
    <p class="intro">Indiquez avec quel joueur vous allez échanger. Une fois votre demande prête, prévenez l'organisateur : l'échange se déclenchera ici en direct devant vos yeux&nbsp;!</p>
    ${partie('Vous', 'joueur', 'siens', 'Ex. : mon doublon Fragment 2 de la Mustang…', 'Votre nom')}
    ${partie('Votre partenaire', 'partenaire', 'autres', 'Ex. : son Fragment 3 de la Dodge…', 'Joueur avec qui vous échangez')}
    <button class="agir" type="submit">Préparer l'échange</button>
  </form>
  <p class="mot" role="status"></p>
  <div class="attente" hidden>
    <div class="roue" aria-hidden="true"></div>
    <p class="attente-titre" role="status">En attente de validation de l'échange…</p>
    <p class="attente-noms"></p>
    <p>Prévenez l'organisateur. Restez sur cette page, l'échange se lancera ici.</p>
  </div>
  <div class="scene"></div>
</section>
</div>`,
    }),
    page({
      chemin: 'leaderboard/', titre: 'Classement des joueurs | Bayside Motors',
      description: 'Le classement des collectionneurs de fragments de Bayside Motors : véhicules complétés, fragments réunis et tickets grattés par chaque joueur.',
      corps: `
<div class="boite" id="classement">
<h1>Classement des joueurs</h1>
<p class="mot" role="status">Le classement se charge…</p>
<div class="vue"></div>
</div>`,
    }),
  ];
}
