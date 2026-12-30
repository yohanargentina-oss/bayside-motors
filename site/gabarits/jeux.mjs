// La Caverne, le ticket à gratter et la précommande VIP. Comme sur l'ancien site, aucune n'est au menu : on y entre par son adresse.
const LEGENDE_TICKET = '<span>Gratte</span> la zone grise avec ta souris ou ton doigt pour révéler le lot.';

export function pagesJeux({ u, e, textes }) {
  const { caverne, ticket } = textes;
  const champVip = (libelle, nom, o = '') => `<label class="bvp-field"><span class="bvp-label">${libelle}</span><input class="bvp-input" name="${nom}" type="text" maxlength="100" ${o}></label>`;
  const rang = (retour, suite) => `<div class="bvp-btn-row">${retour ? `<button class="bvp-btn secondary" type="button" data-vers="${retour}">Retour</button>` : ''}${suite ? `<button class="bvp-btn" type="button" data-vers="${suite}">Continuer</button>` : '<button class="bvp-btn" type="submit">Valider ma précommande</button>'}</div>`;
  const perf = '<div class="bvp-info emph">Full Performance offerte gracieusement par Bayside Motors. Préparation maximale installée d’office.</div>';

  return [{
    chemin: 'caverne/', module: 'caverne', titre: 'Caverne | Bayside Motors', description: caverne.presentation[1], script: 'js/caverne.js', classe: 'jeu page-caverne', styles: ['jeux.css'],
    corps: `
<h1 class="caverne-titre"><img src="${u('images/pages/caverne/titre.webp')}" width="1254" height="230" alt="La Caverne"></h1>
<section class="coffre">
  <p>${e(caverne.intro)}</p>
  <form novalidate>
    <input name="nom" placeholder="VOTRE NOM ET PRÉNOM" aria-label="Votre nom et prénom" autocomplete="off" maxlength="60">
    <input name="code" placeholder="VOTRE CODE (4 CHIFFRES)" aria-label="Votre code à 4 chiffres" inputmode="numeric" maxlength="4" autocomplete="off">
    <div><button type="submit" hidden>OUVRIR</button></div>
    <p class="message" role="alert"></p>
  </form>
  <div class="caverne-film" hidden><video playsinline></video></div>
  <div class="gain" tabindex="-1" hidden></div>
</section>
<section class="caverne-regles"><img src="${u('images/pages/caverne/lampe.webp')}" width="800" height="490" alt="Une lampe magique en or, avec une moto pour anse">
  <div><h2>${e(caverne.presentation[0])}</h2>${caverne.presentation.slice(1).map((t) => `<p>${e(t)}</p>`).join('')}<ul>${caverne.regles.map((t) => `<li>${e(t)}</li>`).join('')}</ul></div></section>`,
  }, {
    chemin: 'private/', module: 'ticket', titre: 'Ticket à gratter | Bayside Motors', description: '', script: 'js/ticket.js', classe: 'jeu page-ticket', styles: ['jeux.css'],
    corps: `
<div class="stl-card">
  <h1 class="stl-title">Ticket à gratter</h1>
  <p class="stl-subtitle">Entre ton nom et ton prénom, récupère ton ticket et gratte pour découvrir ton lot.</p>
  <form class="stl-form" novalidate><label class="stl-label" for="ticket-nom">Nom + prénom (obligatoire)</label>
    <input class="stl-input" id="ticket-nom" name="nom" placeholder="Ex : Schneider Yohan" maxlength="60" autocomplete="off"><button class="stl-button" hidden>Obtenir mon ticket</button></form>
  <p class="stl-error-text" role="alert" hidden></p>
  <div class="stl-ticket-section" hidden>
    <p class="stl-ticket-owner">Ticket de <span></span></p>
    <img class="stl-scratch-logo" src="${u('images/pages/ticket/logo.webp')}" width="290" height="173" alt="Bayside Scratch">
    <div class="stl-scratch-card">
      <div class="stl-prize" tabindex="-1" aria-hidden="true"><div class="stl-prize-title">Tu as gagné</div><div class="stl-prize-value">…</div><div class="stl-prize-note">Vois avec le staff pour récupérer ton lot.</div></div>
      <canvas tabindex="0" role="button" aria-label="Gratter le ticket. Au clavier, appuie sur Entrée pour découvrir ton lot."></canvas>
    </div>
    <p class="stl-hint">${LEGENDE_TICKET}</p>
  </div>
</div>
<div class="ticket-mot">${ticket.map((t) => `<p>${e(t)}</p>`).join('')}</div>`,
  }, {
    chemin: 'preorder-vip/', module: 'precommande', titre: 'Précommande VIP | Bayside Motors', description: '', script: 'js/precommande.js', classe: 'jeu page-vip', styles: ['jeux.css'],
    corps: `
<div class="bvp"><div class="bvp-card">
  <section class="bvp-vip-screen bvp-fade">
    <h1 class="bvp-logo">Bayside Motors</h1>
    <p class="bvp-subtitle">Précommande véhicules de luxe — Accès réservé</p>
    <div class="bvp-vip-panel"><h2 class="bvp-h3">Accès VIP</h2>
      <form novalidate>
        <label class="bvp-field"><span class="bvp-label">Nom &amp; prénom</span><input class="bvp-input" name="nom" type="text" placeholder="Ex : Yohan Schneider" maxlength="60" autocomplete="off"><span class="bvp-hint">Nom + prénom dans le même champ. Minimum 6 caractères et au moins un espace.</span></label>
        <label class="bvp-field"><span class="bvp-label">Code VIP</span><input class="bvp-input" name="code" type="password" placeholder="Votre code VIP" maxlength="60" autocomplete="off"></label>
        <button class="bvp-btn" type="submit">Entrer</button><p class="bvp-error" role="alert" hidden></p>
        <p class="bvp-scarcity">Créneaux atelier VIP limités. Priorité sur 2 précommandes par cycle.</p>
      </form></div>
  </section>
  <form class="bvp-atelier bvp-fade" novalidate hidden>
    <h2 class="bvp-logo">Précommande VIP</h2>
    <p class="bvp-subtitle">Configuration transmise à l’atelier elite Bayside</p>
    <div class="bvp-stepper"><div class="bvp-step"><div class="bvp-step-fill"></div></div></div>
    <div class="bvp-step-labels"><div>Signature</div><div>Esthétique</div><div>Livraison</div><div>Validation</div></div>
    <div class="bvp-fade" data-etape="1"><h2 class="bvp-h3" tabindex="-1">1. Signature client</h2>
      <div class="bvp-section">${champVip('Client', 'client', 'readonly')}${champVip('Code VIP', 'codeVip', 'readonly')}
        <div class="bvp-signature-box"><div class="bvp-signature-label">Signature Bayside enregistrée au nom du client</div>
          <svg viewBox="0 0 600 160" aria-hidden="true"><defs><mask id="bvp-cache"><rect class="bvp-sig-cache" width="0" height="200" fill="#fff"/></mask></defs>
            <text x="50%" y="62%" fill="none" stroke="#f4f4f4" stroke-width="2.2" mask="url(#bvp-cache)"></text><text x="50%" y="62%" fill="#f4f4f4" opacity=".9" mask="url(#bvp-cache)"></text>
            <path class="bvp-sig-trait" d="M70 118 C160 150 440 150 530 118" fill="none" stroke="#f5e7a3" stroke-width="2" stroke-linecap="round"/></svg>
          <div class="bvp-signature-line"></div></div>
        <div class="bvp-info">Votre précommande sera examinée et validée par la direction.</div></div>
      ${rang(0, 2)}</div>
    <div class="bvp-fade" data-etape="2" hidden><h2 class="bvp-h3" tabindex="-1">2. Configuration esthétique</h2>
      <div class="bvp-section"><div class="bvp-section-title"><span>Teinte du véhicule</span><span class="bvp-hint">3 niveaux</span></div>
        ${champVip('Couleur principale', 'principale', 'placeholder="Ex : Noir mat, Blanc nacré…"')}${champVip('Couleur secondaire', 'secondaire', 'placeholder="Ex : Rouge profond, Gris titane…"')}${champVip('Couleur du nacrage', 'nacrage', 'placeholder="Ex : Nacré champagne, Nacré bleu…"')}
        <label class="bvp-checkbox-inline"><input type="checkbox" name="mecano">Laisser le mécano décider la teinte complète.</label></div>
      ${perf}<div data-categories="esthetique"></div><p class="bvp-error" role="alert" hidden></p>${rang(1, 3)}</div>
    <div class="bvp-fade" data-etape="3" hidden><h2 class="bvp-h3" tabindex="-1">3. Livraison</h2><div data-categories="livraison"></div>
      <div class="bvp-section"><label class="bvp-field"><span class="bvp-label">Lieu / adresse de livraison souhaité</span><textarea class="bvp-textarea" name="lieu" rows="3" maxlength="500" placeholder="Adresse complète ou description précise du lieu…"></textarea><span class="bvp-hint">Obligatoire pour toutes les options de livraison.</span></label></div>
      <p class="bvp-error" role="alert" hidden></p>${rang(2, 4)}</div>
    <div class="bvp-fade" data-etape="4" hidden><h2 class="bvp-h3" tabindex="-1">4. Validation performance &amp; confirmation</h2>
      <div class="bvp-section">${perf}<label class="bvp-field"><span class="bvp-label">Demande spéciale au concierge</span><textarea class="bvp-textarea" name="concierge" rows="3" maxlength="900" placeholder="Ex : intérieur spécifique, détail rare, contraintes de livraison…"></textarea></label>
        <div class="bvp-section-title"><span>Récapitulatif</span><span class="bvp-ok"></span></div><div class="bvp-summary"></div>
        <label class="bvp-accord"><input type="checkbox" name="accord">Je confirme la configuration et la transmission à l’atelier VIP.</label><p class="bvp-error" role="alert" hidden></p></div>
      ${rang(3)}<p class="bvp-foot">Bayside Motors — Atelier VIP</p></div>
  </form>
  <section class="bvp-merci bvp-fade" tabindex="-1" hidden><h2 class="bvp-logo">Précommande validée</h2><p class="bvp-subtitle">Votre véhicule entre en atelier prioritaire</p>
    <div class="bvp-info">Merci pour votre confiance. La direction vous avertira sous peu de la date de livraison.</div>
    <div class="bvp-section"><div class="bvp-info">Réception par la direction → Passage atelier VIP → Confirmation livraison.</div></div><p class="bvp-foot">Bayside Motors — Direction</p></section>
</div></div>`,
  }];
}
