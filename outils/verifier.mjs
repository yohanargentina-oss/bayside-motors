// La vérification complète, sur le vrai service et dans un vrai navigateur. Tout s'arrête à la fin.
// node outils/verifier.mjs [dossier des captures]   (RAPIDE=1 : sans le tour de toutes les pages publiques)
import { spawn, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hacher } from '../service/moteur.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const TMP = mkdtempSync(join(tmpdir(), 'bayside-'));
const CAPTURES = process.argv[2] || join(TMP, 'captures');
const { chromium } = createRequire(import.meta.url)(join(execSync('npm root -g').toString().trim(), 'playwright'));
const [PS, PW] = [8791, 8792];
const SERVICE = `http://127.0.0.1:${PS}`;
const URL_SITE = `http://127.0.0.1:${PW}/bayside-motors`;
const MDP = randomBytes(12).toString('hex');
let echecs = 0;
const dire = (ok, quoi, detail = '') => { if (!ok) echecs++; console.log(`${ok ? 'ok   ' : 'RATE '} ${quoi}${detail !== '' ? ` : ${detail}` : ''}`); };

// Des réglages d'essai, dans un dossier jetable. Le contenu du projet n'est pas touché.
const donnees = join(TMP, 'donnees'); const copie = join(TMP, 'site');
for (const d of ['coffre', 'calendrier', 'caverne', 'ticket', 'precommande', 'fragments', 'boutique']) mkdirSync(join(donnees, d), { recursive: true });
mkdirSync(join(copie, 'contenu'), { recursive: true });
for (const f of ['accueil', 'avis', 'boutique', 'categories', 'produits']) cpSync(join(RACINE, `contenu/${f}.json`), join(copie, `contenu/${f}.json`));
const lots = JSON.parse(readFileSync(join(RACINE, 'prive/coffre-lots.json'), 'utf8'));
writeFileSync(join(donnees, 'coffre/reglages.json'), JSON.stringify({ lots, codes: ['4821', '4822'] }));
writeFileSync(join(donnees, 'calendrier/reglages.json'), JSON.stringify({ clients: 'Marc Dupuis\nHélène Morel', modeTest: true, jourTest: 12, jours: Array.from({ length: 25 }, (_, d) => [0, 1, 2, 3].map((s) => ({ prix: s ? '' : `Cadeau du jour ${d + 1}`, image: '', probabilite: 25 }))) }));

writeFileSync(join(donnees, 'caverne/reglages.json'), JSON.stringify({ codes: ['4821', '4822'] }));
writeFileSync(join(donnees, 'caverne/etat.json'), JSON.stringify({ codes: {}, serie: 0, lots: [{ nom: 'Akuma usée', rarete: 'special', image: 'images/magazine/page-02.webp' }] }));
writeFileSync(join(donnees, 'ticket/reglages.json'), JSON.stringify({ rarePourcent: 0, specialPourcent: 0, lots: [{ nom: 'Un burger', rarete: 'common', actif: true }] }));
writeFileSync(join(donnees, 'precommande/reglages.json'), JSON.stringify({ codes: ['OR-77'] }));
// Un véhicule de deux fragments et un seul code : de quoi gratter une fois.
const voiture = { cle: 'v1', nom: 'Weevil', nombre: 2, image: 'images/fragments/5557-900.webp', fragments: [1, 2].map(() => ({ image: 'images/fragments/5566-900.webp', rarete: 'common', forge: false })) };
writeFileSync(join(donnees, 'fragments/reglages.json'), JSON.stringify({ vehicules: [voiture], specialUnSur: 0, exclusifsParJoueur: 0, videoForge: 'medias/fragments-forge.mp4', videoEchange: 'medias/fragments-echange.mp4' }));
writeFileSync(join(donnees, 'fragments/jeu.json'), JSON.stringify({ suivant: { joueur: 1, code: 2, vendeur: 1, echange: 1, evenement: 1 }, codesParJour: 5, joueurs: {}, codes: { 1234: { id: 1, code: '1234', max: 1, reserve: [], vendeur: null, expire: null, libre: true, cree: '2026-12-01 12:00:00', usages: [] } }, vendeurs: [], demandes: {}, echanges: [], activite: {}, evenements: [] }));

const env = { ...process.env, BASE: '/bayside-motors', SITE: URL_SITE, SERVICE, SORTIE: join(TMP, 'dist') };
const construire = () => execSync('node outils/construire.mjs', { cwd: RACINE, env });
construire();
const srv = spawn(process.execPath, ['serveur-node.mjs'], { cwd: join(RACINE, 'service'), stdio: 'pipe', windowsHide: true, env: { ...process.env, PORT: PS, ORIGINES: `http://127.0.0.1:${PW}`, DOSSIER_DONNEES: donnees, DOSSIER_SITE: copie, MOT_DE_PASSE_HACHE: await hacher(MDP), CLE_JETON: randomBytes(32).toString('hex'), GITHUB_JETON: '' } });
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg' };
const web = createServer((q, r) => {
  let f = join(TMP, 'dist', decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/bayside-motors/, ''));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  const la = existsSync(f);
  r.writeHead(la ? 200 : 404, { 'Content-Type': TYPES[extname(la ? f : 'x.html')] || 'application/octet-stream' });
  r.end(readFileSync(la ? f : join(TMP, 'dist/404.html')));
}).listen(PW, '127.0.0.1');
for (let i = 0; i < 50; i++) { try { if ((await fetch(`${SERVICE}/api/sante`)).ok) break; } catch { await new Promise((r) => setTimeout(r, 100)); } }

const nav = await chromium.launch();
try {
  const ctx = await nav.newContext({ viewport: { width: 1366, height: 768 }, locale: 'fr-FR' });
  const p = await ctx.newPage();
  const soucis = [];
  p.on('pageerror', (x) => soucis.push(`erreur ${x.message}`));
  p.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/api/')) soucis.push(`${r.status()} ${r.url()}`); });
  // Ce que GitHub servirait après un enregistrement : le dossier d'essai.
  await ctx.route('https://raw.githubusercontent.com/**', (x) => {
    const f = join(copie, new URL(x.request().url()).pathname.split('/').slice(4).join('/'));
    return existsSync(f) ? x.fulfill({ path: f, headers: { 'access-control-allow-origin': '*' } }) : x.fulfill({ status: 404, body: '' });
  });
  // L'état activé ou désactivé que GitHub servirait, pris dans le dossier d'essai.
  const modulesCourants = (r) => r.fulfill({ body: existsSync(join(copie, 'contenu/modules.json')) ? readFileSync(join(copie, 'contenu/modules.json'), 'utf8') : '{}', contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } });
  await ctx.route('**/contenu/modules.json', modulesCourants);
  const menuCourant = (r) => r.fulfill({ body: existsSync(join(copie, 'contenu/menu.json')) ? readFileSync(join(copie, 'contenu/menu.json'), 'utf8') : '{"caches":[]}', contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } });
  await ctx.route('**/contenu/menu.json', menuCourant);
  mkdirSync(CAPTURES, { recursive: true });

  // Dans les réglages : aller à une page par le menu (replié au téléphone), et mettre une image par la fenêtre de choix.
  const allerA = async (q, cle) => { if (await q.locator('.reg-burger').isVisible()) await q.click('.reg-burger'); await q.click(`.reg-menu [data-onglet=${cle}]`); await q.waitForSelector(`.panneau[data-page=${cle}] :not(.attente)`); };
  const prendre = async (bouton, choisir) => { await p.click(bouton); await p.waitForSelector('.med-fenetre .med-grille li'); await choisir('.med-fenetre'); await p.waitForSelector('.med-fenetre [data-fin=oui]:enabled'); await p.click('.med-fenetre [data-fin=oui]'); await p.waitForSelector('.med-fenetre', { state: 'detached' }); };
  const envoyer = (bouton, fichier) => prendre(bouton, (f) => p.setInputFiles(`${f} [data-med=envoyer]`, fichier));
  // Chaque page des réglages, à deux tailles : rien ne déborde, aucune image morte, les boutons se touchent du doigt.
  const chaquePage = async () => {
    for (const [l, h] of [[390, 844], [1366, 768]]) {
      await p.setViewportSize({ width: l, height: h }); await p.waitForTimeout(300);
      for (const cle of await p.locator('.reg-menu [data-onglet]').evaluateAll((x) => x.map((y) => y.dataset.onglet))) {
        await allerA(p, cle); await p.waitForTimeout(700);
        const m = await p.evaluate(() => {
          const vu = (x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden';
          return {
            deborde: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll('h1').length,
            mortes: [...document.images].filter((i) => i.getAttribute('src') && i.complete && !i.naturalWidth).map((i) => i.src),
            petits: innerWidth > 900 ? [] : [...document.querySelectorAll('button, .bouton, select, summary, input:not([type=radio]):not([type=checkbox]):not([type=file])')].filter((x) => vu(x) && x.getBoundingClientRect().height < 43.5).map((x) => x.textContent.trim().slice(0, 30) || x.name || x.dataset.cle),
          };
        });
        dire(m.deborde <= 0 && m.h1 === 1 && !m.mortes.length && !m.petits.length, `réglages, page ${cle} à ${l} px`, m.deborde > 0 || m.h1 !== 1 || m.mortes.length || m.petits.length ? JSON.stringify(m).slice(0, 400) : '');
        await p.screenshot({ path: join(CAPTURES, `admin-${cle}-${l}.png`) });
      }
    }
  };
  // La page Médias : chercher, envoyer, refuser d'effacer une image utilisée, effacer celle qui ne sert plus.
  const mediatheque = async (fichier, utilisee) => {
    await allerA(p, 'medias'); await p.waitForSelector('.med-grille img');
    const etat = () => p.textContent('.med-etat');
    const attendre = (re) => p.waitForFunction((r) => new RegExp(r).test(document.querySelector('.med-etat').textContent), re, { timeout: 8000 }).catch(() => {});
    await p.fill('[data-med=chercher]', 'zzzz'); dire(await p.locator('.med-rien').isVisible(), 'médias, recherche sans réponse');
    await p.fill('[data-med=chercher]', ''); await p.selectOption('[data-med=groupe]', 'bibliotheque');
    dire(await p.locator('.med-grille li').count() > 20, 'médias, ancienne bibliothèque', await p.textContent('[data-med=groupe] option:checked'));
    await p.setInputFiles('[data-med=envoyer]', fichier); await attendre('est dans la bibliothèque');
    const neuve = await p.getAttribute('.med-grille [aria-pressed=true]', 'data-c');
    dire(existsSync(join(copie, neuve)), 'médias, image envoyée', neuve);
    await p.screenshot({ path: join(CAPTURES, 'admin-medias-detail.png') });
    await p.click(`.med-grille [data-c="${utilisee}"]`); await p.click('[data-med=effacer]'); await attendre('sert encore');
    dire(/sert encore/.test(await etat()) && existsSync(join(copie, utilisee)), 'médias, image utilisée gardée', await etat());
    p.once('dialog', (d) => d.accept());
    await p.click(`.med-grille [data-c="${neuve}"]`); await p.click('[data-med=effacer]'); await attendre('est effacée');
    dire(/est effacée/.test(await etat()) && !existsSync(join(copie, neuve)), 'médias, image effacée', await etat());
  };

  // 1. Chaque page, au téléphone et sur ordinateur : débordement, contraste des tailles, images, liens.
  const plan = [...readFileSync(join(TMP, 'dist/sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(/^.*?\/bayside-motors\//, ''));
  const pages = [...plan.filter((c) => !c.startsWith('produit/')), 'produit/tornado-rat-rod/', 'produit/weevil-custom-limited/', 'caverne/', 'private/', 'preorder-vip/', 'fragment/', 'trade/', 'leaderboard/', 'wp-admin/', 'n-existe-pas/'];
  const liens = new Set();
  for (const [l, h] of process.env.RAPIDE ? [] : [[375, 812], [1366, 768]]) {
    await p.setViewportSize({ width: l, height: h });
    for (const c of pages) {
      await p.goto(`${URL_SITE}/${c}`, { waitUntil: 'load' });
      const m = await p.evaluate(async () => {
        document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
        await Promise.all([...document.images].filter((i) => i.src).map((i) => i.decode().catch(() => {})));
        const vu = (x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden';
        return {
          deborde: document.documentElement.scrollWidth - innerWidth,
          mortes: [...document.images].filter((i) => i.getAttribute('src') && !i.naturalWidth).map((i) => i.src),
          petits: [...document.querySelectorAll('main button:not(.agrandir), main .bouton, main input:not([type=radio]):not([type=file]), main select, summary')].filter((x) => vu(x) && x.getBoundingClientRect().height < 43.5).map((x) => x.textContent.trim().slice(0, 30)),
          h1: document.querySelectorAll('h1').length, liens: [...document.links].map((a) => a.href),
        };
      });
      m.liens.forEach((x) => liens.add(x.split('#')[0]));
      if (m.deborde > 0 || m.mortes.length || m.petits.length || m.h1 !== 1) dire(false, `${l}px /${c}`, JSON.stringify({ ...m, liens: undefined }).slice(0, 300));
      if (['', 'boutique/', 'evenements/', 'produit/tornado-rat-rod/', 'caisse/', 'faq/', 'avis/', 'ou-sommes-nous/', 'paint/', 'magazine/', 'calendrier/', 'caverne/', 'private/', 'preorder-vip/', 'fragment/', 'trade/', 'leaderboard/'].includes(c)) await p.screenshot({ path: join(CAPTURES, `${c.replaceAll('/', '-') || 'accueil-'}${l}.png`), fullPage: true });
    }
  }
  dire(!soucis.filter((s) => !s.includes('n-existe-pas')).length, `${pages.length} pages ouvertes à 2 tailles`, soucis.filter((s) => !s.includes('n-existe-pas')).slice(0, 5).join(' | '));
  const morts = [];
  await Promise.all([...liens].filter((x) => x.startsWith(URL_SITE)).map(async (x) => { const r = await fetch(x); if (!r.ok && !x.includes('n-existe-pas')) morts.push(x); }));
  dire(!morts.length, `${liens.size} liens suivis`, morts.slice(0, 5).join(' '));
  dire(plan.length > 95, 'fiches dans le plan du site', plan.length);

  // 2. La boutique
  await p.goto(`${URL_SITE}/boutique/?rayon=buggys`);
  const n = () => p.locator('.vehicule:visible').count();
  dire(await n() === 15, 'boutique, rayon Buggys', await n());
  await p.selectOption('[name=tri]', 'moins');
  const px = await p.locator('.vehicule:visible').evaluateAll((l) => l.map((x) => +x.dataset.prix));
  dire(px.every((v, i) => !i || px[i - 1] <= v), 'boutique, tri par prix');
  await p.fill('.chercher input', 'vélo élec');
  dire(await n() === 1, 'boutique, recherche avec accents', await n());
  await p.fill('.chercher input', 'zzz');
  dire(await p.locator('.rien').isVisible(), 'boutique, rien trouvé');
  await p.goto(`${URL_SITE}/boutique/`);
  await p.locator('.pages [data-page="6"]').first().click();
  dire(await n() === 11, 'boutique, sixième page', await n());
  await p.goto(`${URL_SITE}/faq/`); await p.fill('.chercher input', 'akuma'); await p.press('.chercher input', 'Enter'); await p.waitForURL(/boutique/);
  dire(await n() === 1, 'recherche depuis une autre page', await n());
  await p.goto(`${URL_SITE}/magazine/`); await p.click('.couverture button'); await p.press('.liseuse', 'ArrowRight');
  dire(await p.textContent('.liseuse p') === '2 / 7', 'magazine, page tournée');

  // 3. Le coffre
  // Le son de la roue est noté : il ne doit jamais repartir du début avant l'arrêt.
  await p.addInitScript(() => { const A = window.Audio; window.sons = []; window.Audio = function (u) { const a = new A(u); window.sons.push(a); a.addEventListener('timeupdate', () => { if (a.currentTime < (a.vu || 0) - 0.5) a.reparti = true; a.vu = a.currentTime; }); return a; }; });
  await p.goto(`${URL_SITE}/caisse/`);
  const ouvrir = async (nom, code) => { await p.fill('[name=nom]', nom); await p.fill('[name=code]', code); await p.press('[name=code]', 'Enter'); };
  await ouvrir('Marc', '4821');
  dire(/prénom/.test(await p.textContent('.coffre .message')) && await p.locator('.coffre form button').isHidden(), 'coffre, nom sans prénom refusé, bouton caché');
  await ouvrir('Marc Dupuis', '0000');
  await p.waitForFunction(() => !/^(Ouverture en cours…)?$/.test(document.querySelector('.coffre .message').textContent));
  dire(/invalide/.test(await p.textContent('.coffre .message')), 'coffre, faux code refusé', await p.textContent('.coffre .message'));
  await p.evaluate(() => window.sons.forEach((a) => { a.vu = 0; a.reparti = false; }));
  await ouvrir('Marc Dupuis', '4821');
  await p.waitForSelector('.rouleau li');
  await p.waitForTimeout(2200);
  await p.screenshot({ path: join(CAPTURES, 'coffre-tirage.png') });
  await p.waitForSelector('.gain strong', { timeout: 15000 });
  await p.waitForTimeout(700);
  await p.screenshot({ path: join(CAPTURES, 'coffre-gain.png') });
  const roue = await p.evaluate(() => window.sons.map((a) => ({ boucle: a.loop, reparti: Boolean(a.reparti), vu: a.vu, arrete: a.paused })));
  dire(roue.length === 1 && roue[0].vu > 3 && roue[0].arrete && !roue[0].boucle && !roue[0].reparti, 'coffre, le son de la roue joue une seule fois', JSON.stringify(roue));
  const note = JSON.parse(readFileSync(join(donnees, 'coffre/gagnants.json'), 'utf8'));
  dire(note.length === 1 && note[0].lot === await p.textContent('.gain strong'), 'coffre, le lot montré est le lot noté', note[0].lot);
  await ouvrir('Hélène Morel', '4821');
  await p.waitForFunction(() => !/^(Ouverture en cours…)?$/.test(document.querySelector('.coffre .message').textContent));
  dire(/déjà utilisé/.test(await p.textContent('.coffre .message')), 'coffre, même code refusé juste après');

  // 4. Les réglages : l'accueil
  await p.goto(`${URL_SITE}/reglages/`); await p.waitForURL(/\/wp-admin\/$/);
  dire(true, 'réglages, l’ancienne adresse mène à /wp-admin/');
  await p.goto(`${URL_SITE}/wp-admin/`);
  await p.fill('[name=mdp]', 'pas-le-bon'); await p.click('.connexion button');
  await p.waitForFunction(() => document.querySelector('.connexion .message').textContent);
  dire(/faux/.test(await p.textContent('.connexion .message')), 'réglages, mauvais mot de passe refusé');
  await p.fill('[name=mdp]', MDP); await p.click('.connexion button');
  await p.waitForSelector('.reg-bord .reg-tuiles');
  const nomsDePub = await p.evaluate(() => [...document.querySelectorAll('#reglages *')].flatMap((x) => [x.id, ...x.classList]).filter((n) => /^(ads?|advert\w*|adsense|banner|sponsor\w*)([-_]|$)/i.test(n)));
  dire(!nomsDePub.length, `réglages, aucun nom qu'un bloqueur de publicité cache ${nomsDePub.join(' ')}`);
  dire(/À faire/.test(await p.textContent('.panneau')) && await p.locator('.entete, .pied').count() === 0, 'réglages, on arrive sur le tableau de bord');
  await p.click('.reg-tuiles [data-aller=accueil]'); await p.waitForSelector('[data-cle="promo.titre"]');
  await p.reload(); await p.waitForSelector('[data-cle="promo.titre"]'); dire(true, 'réglages, la page ouverte revient après un rechargement');
  await p.fill('[data-cle="promo.titre"]', 'Promo du Nouvel An <b>');
  await p.fill('[data-cle="promo.jusquau"]', '2027-01-07');
  await p.click('[data-agir=vehicule]');
  await p.selectOption('[data-prendre="2"]', 'akuma');
  await p.fill('[data-cle="promo.vehicules.2.prix"]', '60000');
  await p.click('[data-agir=bloc]');
  await p.fill('[data-cle="blocs.1.titre"]', 'Le défilé de samedi');
  await p.fill('[data-cle="blocs.1.texte"]', 'Venez avec votre moto à 21 h, devant le garage.');
  await envoyer('[data-choisir="blocs.1.image"]', join(RACINE, 'images/magazine/page-02.webp'));
  await p.waitForSelector('.photo img[src^="blob:"]');
  const apercu = p.frameLocator('iframe');
  dire(await apercu.locator('h2', { hasText: 'Le défilé de samedi' }).count() === 1, 'réglages, l’aperçu suit la saisie');
  await p.screenshot({ path: join(CAPTURES, 'reglages.png') });
  await p.click('.enregistrer button');
  await p.waitForFunction(() => /enregistré\. L’accueil/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});
  dire(/C’est enregistré/.test(await p.textContent('.enregistrer .message')), 'réglages, accueil enregistré', await p.textContent('.enregistrer .message'));
  const ecrit = JSON.parse(readFileSync(join(copie, 'contenu/accueil.json'), 'utf8'));
  dire(ecrit.promo.vehicules[2].prix === 60000 && ecrit.promo.vehicules[2].ancienPrix === 75000 && existsSync(join(copie, ecrit.blocs[1].image)), 'réglages, promo, bloc et photo écrits', ecrit.blocs[1].image);
  // Une image de l'ancienne bibliothèque WordPress se choisit comme les autres.
  await prendre('[data-choisir="blocs.1.image"]', async (f) => { await p.selectOption(`${f} [data-med=groupe]`, 'bibliotheque'); await p.click(`${f} .med-grille li:nth-child(3) button`); await p.waitForTimeout(700); await p.screenshot({ path: join(CAPTURES, 'admin-choisir-image.png') }); });
  await p.click('.enregistrer button'); await p.waitForFunction(() => /enregistré\. L’accueil/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});
  const ancienne = JSON.parse(readFileSync(join(copie, 'contenu/accueil.json'), 'utf8')).blocs[1].image;
  dire(ancienne.startsWith('images/bibliotheque/') && existsSync(join(RACINE, ancienne)), 'réglages, ancienne image reprise', ancienne);
  await prendre('[data-choisir="blocs.1.image"]', (f) => p.click(`${f} .med-grille [data-c="${ecrit.blocs[1].image}"]`));
  await p.click('.enregistrer button'); await p.waitForFunction(() => /enregistré\. L’accueil/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});

  // La page construite avec ce contenu dit la même chose, sans interpréter le HTML tapé dans le titre.
  const { promo, blocs } = await import('../site/gabarits/accueil.mjs');
  const rendu = promo(ecrit.promo, '') + blocs(ecrit.blocs, '');
  dire(rendu.includes('Promo du Nouvel An &lt;b&gt;') && rendu.includes('Jusqu’au 7 janvier 2027') && rendu.includes('$60\u00a0000'), 'accueil construit avec le nouveau contenu');

  // Un client donne son avis, Yohan le lit et le publie.
  await p.click('[data-onglet=avis]'); await p.waitForSelector('[data-cle=employes]');
  await p.fill('[data-cle=employes]', 'Luc Vernier'); await p.click('.enregistrer button');
  await p.waitForFunction(() => /avis sont à jour/.test(document.querySelector('.enregistrer .message').textContent));
  const visiteur = await (await nav.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  await visiteur.goto(`${URL_SITE}/avis/`); await visiteur.waitForSelector('option[value=employe]', { state: 'attached' });
  const reponse = async (motif) => { await visiteur.click('.donner [type=submit]'); await visiteur.waitForFunction((m) => new RegExp(m).test(document.querySelector('.donner .message').textContent), motif, { timeout: 6000 }).catch(() => {}); return new RegExp(motif).test(await visiteur.textContent('.donner .message')); };
  dire(await reponse('étoiles'), 'avis, sans note refusé');
  await visiteur.locator('label[for=note4]').click(); await visiteur.selectOption('[name=type]', 'employe');
  await visiteur.fill('[name=message]', 'Quel connard'); await visiteur.fill('[name=nom]', 'Marc Dupuis');
  dire(await reponse('injurieux'), 'avis, insulte refusée');
  await visiteur.fill('[name=message]', 'Très bon <b>vendeur</b>');
  await visiteur.screenshot({ path: join(CAPTURES, 'avis-rempli.png') });
  dire(await reponse('validé'), 'avis, envoyé et mis en attente');
  await p.click('[data-onglet=accueil]'); await p.waitForSelector('[data-cle="promo.titre"]'); await p.click('[data-onglet=avis]'); await p.waitForSelector('[data-agir=publier]');
  await p.screenshot({ path: join(CAPTURES, 'reglages-avis.png') });
  await p.click('[data-agir=publier]'); await p.waitForFunction(() => /est publié/.test(document.querySelector('.enregistrer .message').textContent));
  const [premier] = JSON.parse(readFileSync(join(copie, 'contenu/avis.json'), 'utf8'));
  dire(premier.nom === 'Marc Dupuis' && premier.note === 4 && premier.sujet === 'Employé - Luc Vernier' && premier.texte === 'Très bon <b>vendeur</b>' && !premier.id, 'avis, publié dans la liste du site', premier.sujet);

  // La bibliothèque d'images, puis les produits : un neuf en brouillon, mis en ligne, un modifié, un retiré.
  await mediatheque(join(RACINE, 'images/magazine/page-03.webp'), ecrit.blocs[1].image);
  const enLigne = () => JSON.parse(readFileSync(join(copie, 'contenu/boutique.json'), 'utf8'));
  const fiche = (re) => p.waitForFunction((r) => new RegExp(r).test(document.querySelector('.panneau').textContent), re, { timeout: 8000 }).catch(() => {});
  const ouvrirArticle = async (nom, id) => { if (await p.locator('[data-boutique=retour]').count()) await p.click('[data-boutique=retour]'); await p.fill('[data-boutique=chercher]', nom); await p.click(`[data-boutique=ouvrir][data-id="${id}"]`); await p.waitForSelector('[name=produit-nom]'); };
  await allerA(p, 'boutique'); await p.click('[data-boutique=ajouter]');
  await p.fill('[name=produit-nom]', 'Comète <i>'); await p.fill('[name=produit-prix]', '123000'); await p.fill('[name=produit-description]', 'Un seul exemplaire'); await p.locator('[name=produit-categorie]').first().check();
  await envoyer('[data-boutique=photos]', join(RACINE, 'images/magazine/page-02.webp')); await p.waitForSelector('.panneau img[src^="blob:"]');
  await p.click('[data-boutique=brouillon]'); await fiche('gardé en brouillon');
  dire(JSON.parse(readFileSync(join(donnees, 'boutique/brouillons.json'), 'utf8'))[0]?.id === 'comete-i' && !JSON.stringify(enLigne()).includes('Comète'), 'produits, brouillon gardé hors du public');
  await p.screenshot({ path: join(CAPTURES, 'reglages-article.png'), fullPage: true });
  await p.click('[data-boutique=ligne]'); await fiche('enregistré et en ligne');
  await ouvrirArticle('akuma', 'akuma'); await p.fill('[name=produit-prix]', '61000'); await p.fill('[name=produit-ancien]', '75000'); await p.click('[data-boutique=ligne]'); await fiche('enregistré et en ligne');
  p.once('dialog', (d) => d.accept());
  await ouvrirArticle('tornado rat', 'tornado-rat-rod'); await p.click('[data-boutique=retirer]'); await p.waitForSelector('[data-boutique=ajouter]');
  const ch = enLigne();
  dire(ch['comete-i']?.prix === 123000 && ch.akuma?.prix === 61000 && ch['tornado-rat-rod']?.retire === true, 'produits, ajout, prix et retrait enregistrés', Object.keys(ch).join(', '));
  const b = await ctx.newPage();
  await b.goto(`${URL_SITE}/boutique/?q=comete`); await b.waitForFunction(() => document.querySelectorAll('.vehicule:not([hidden])').length === 1, null, { timeout: 8000 }).catch(() => {});
  dire(/Comète <i>/i.test(await b.locator('.vehicule:visible').first().textContent()) && await b.locator('.vehicule i').count() === 0, 'boutique publique, produit neuf affiché');
  await b.screenshot({ path: join(CAPTURES, 'boutique-neuf.png') });
  await b.locator('.vehicule:visible a').first().click(); await b.waitForSelector('h1'); await b.waitForFunction(() => document.querySelector('main').textContent.includes('123'), null, { timeout: 8000 }).catch(() => {});
  dire(/produit\/\?v=comete-i/.test(b.url()) && (await b.textContent('main')).includes('123'), 'fiche d’un produit neuf', b.url());
  await b.screenshot({ path: join(CAPTURES, 'article-neuf.png') });
  await b.goto(`${URL_SITE}/produit/akuma/`); await b.waitForFunction(() => /61.000/.test(document.querySelector('main').textContent), null, { timeout: 8000 }).catch(() => {});
  dire(/61.000/.test(await b.textContent('main')), 'fiche modifiée affichée sans reconstruire'); await b.screenshot({ path: join(CAPTURES, 'article-modifie.png') });
  await b.goto(`${URL_SITE}/produit/tornado-rat-rod/`); await b.waitForTimeout(1500); await b.screenshot({ path: join(CAPTURES, 'article-retire.png') });
  dire(/plus/.test(await b.textContent('main')), 'fiche retirée : la page le dit', (await b.textContent('main')).trim().replace(/\s+/g, ' ').slice(0, 90));
  await b.close();

  // Les sous-admins : le propriétaire en crée un, qui en crée un autre, sans jamais dépasser ses droits.
  await p.click('[data-onglet=equipe]'); await p.click('[data-equipe=nouveau]');
  await p.fill('[name=nom-membre]', 'Bastien'); for (const d of ['accueil', 'boutique', 'equipe']) await p.check(`[name=droit][value=${d}]`);
  await p.click('[data-equipe=creer]'); const prov = (await p.textContent('.provisoire code')).trim();
  await p.screenshot({ path: join(CAPTURES, 'reglages-equipe.png') });
  const entrer = async (nom, provisoire, neuf, l = 390) => {
    const c = await nav.newContext({ viewport: { width: l, height: 844 } }); const q = await c.newPage();
    q.on('pageerror', (x) => soucis.push(`erreur ${nom} : ${x.message}`));
    await q.goto(`${URL_SITE}/wp-admin/`); await q.fill('[name=nom]', nom); await q.fill('[name=mdp]', provisoire); await q.click('.connexion button[type=submit]');
    await q.waitForSelector('[name=encore]'); await q.fill('[name=ancien]', provisoire).catch(() => {}); await q.fill('[name=nouveau]', neuf); await q.fill('[name=encore]', neuf);
    await q.click('form button[type=submit]'); await q.waitForSelector('.reg-menu', { state: 'attached' }); await q.waitForTimeout(500);
    return q;
  };
  const vus = (q) => q.locator('[data-onglet]').evaluateAll((x) => x.map((y) => y.dataset.onglet).join(' '));
  const q1 = await entrer('Bastien', prov, 'mot-de-passe-de-bastien');
  dire(await vus(q1) === 'tableau accueil boutique medias equipe', 'sous-admin, seulement ses pages', await vus(q1));
  dire(await q1.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'réglages sur téléphone, rien ne déborde');
  await allerA(q1, 'equipe'); await q1.click('[data-equipe=nouveau]');
  dire(await q1.locator('[name=droit]').evaluateAll((x) => x.map((y) => y.value).join(' ')) === 'accueil boutique equipe', 'sous-admin, ne peut donner que ses droits');
  await q1.fill('[name=nom-membre]', 'Clara'); await q1.check('[name=droit][value=accueil]'); await q1.click('[data-equipe=creer]');
  const prov2 = (await q1.textContent('.provisoire code')).trim(); await q1.screenshot({ path: join(CAPTURES, 'equipe-telephone.png'), fullPage: true });
  const q2 = await entrer('Clara', prov2, 'mot-de-passe-de-clara');
  dire(await vus(q2) === 'tableau accueil medias', 'sous-admin d’un sous-admin, seulement la promo et les images', await vus(q2));
  await allerA(q2, 'accueil'); await q2.fill('[data-cle="promo.titre"]', 'Promo de Clara'); await q2.click('.enregistrer button');
  await q2.waitForFunction(() => /C’est enregistré/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});
  const parClara = JSON.parse(readFileSync(join(copie, 'contenu/accueil.json'), 'utf8'));
  dire(parClara.promo.titre === 'Promo de Clara', 'sous-admin, promo changée');
  await p.click('[data-onglet=equipe]'); await p.waitForSelector('[data-equipe=bloquer]');
  const texteEquipe = await p.textContent('.panneau');
  dire(/Clara/.test(texteEquipe) && /Bastien/.test(texteEquipe), 'propriétaire, voit toute l’équipe et le journal'); await p.screenshot({ path: join(CAPTURES, 'reglages-equipe-2.png'), fullPage: true });
  const comptes = JSON.parse(readFileSync(join(donnees, 'admin/comptes.json'), 'utf8'));
  await p.click(`[data-equipe=bloquer][data-id="${comptes.find((x) => x.nom === 'Bastien').id}"]`); await p.waitForTimeout(1200);
  await q2.fill('[data-cle="promo.titre"]', 'Encore moi'); await q2.click('.enregistrer button').catch(() => {}); await q2.waitForTimeout(1200);
  dire(JSON.parse(readFileSync(join(copie, 'contenu/accueil.json'), 'utf8')).promo.titre === 'Promo de Clara', 'bloquer un sous-admin bloque aussi les siens', (await q2.textContent('#reglages')).trim().replace(/\s+/g, ' ').slice(0, 120));
  await allerA(p, 'tableau');

  // 5. Les réglages : coffre et calendrier
  await p.click('[data-onglet=coffre]');
  await p.waitForSelector('[data-cle=listeCodes]');
  dire((await p.textContent('.tableau')).includes('Marc Dupuis'), 'réglages, gagnants du coffre visibles');
  await p.fill('[data-cle=listeCodes]', '4821\n48'); await p.click('.enregistrer button');
  dire(/n’ont pas 4 chiffres/.test(await p.textContent('.enregistrer .message')), 'réglages, code mal écrit refusé');
  await p.fill('[data-cle=listeCodes]', '4821\n4822\n4823'); await p.click('.enregistrer button');
  await p.waitForFunction(() => /3 codes/.test(document.querySelector('.enregistrer .message').textContent));
  await p.screenshot({ path: join(CAPTURES, 'reglages-coffre.png') });
  await p.click('[data-onglet=calendrier]');
  await p.waitForSelector('[data-cle=clients]');
  await p.fill('[data-cle="jourTest"]', '14'); await p.click('.enregistrer button');
  await p.waitForFunction(() => /à jour/.test(document.querySelector('.enregistrer .message').textContent));

  // 6. Le calendrier, en mode test pour le 14 décembre
  await p.goto(`${URL_SITE}/calendrier/`);
  await p.fill('#calendrier input', 'marc dupuis'); await p.click('#calendrier [type=submit]');
  await p.waitForSelector('.ouvrable');
  dire(await p.locator('.ouvrable').count() === 14, 'calendrier, 14 cases à ouvrir et pas une de plus', await p.locator('.ouvrable').count());
  await p.click('[data-jour="14"]');
  await p.waitForSelector('.gagnee');
  dire(/Cadeau du jour 14.*BM-/s.test(await p.textContent('.gagnee')), 'calendrier, case ouverte avec son bon', (await p.textContent('.gagnee')).trim());
  await p.screenshot({ path: join(CAPTURES, 'calendrier.png') });
  // Un vrai client, sans les réglages : on est le 30, le calendrier est fini mais il s'identifie.
  const client = await (await nav.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await client.goto(`${URL_SITE}/calendrier/`);
  await client.fill('#calendrier input', 'helene morel'); await client.click('#calendrier [type=submit]');
  await client.waitForFunction(() => /choisis ton mot/.test(document.querySelector('#calendrier form span').textContent));
  await client.fill('#calendrier input', 'NEIGE-21'); await client.click('#calendrier [type=submit]');
  await client.waitForSelector('.avent li');
  await client.reload(); await client.waitForSelector('.avent li');
  dire(true, 'calendrier, mot secret choisi puis retenu');
  const intrus = await (await nav.newContext()).newPage();
  await intrus.goto(`${URL_SITE}/calendrier/`);
  await intrus.fill('#calendrier input', 'Hélène Morel'); await intrus.click('#calendrier [type=submit]');
  await intrus.waitForFunction(() => /écris ton mot/.test(document.querySelector('#calendrier form span').textContent));
  await intrus.fill('#calendrier input', 'AUTRE-11'); await intrus.click('#calendrier [type=submit]');
  await intrus.waitForFunction(() => /pas le bon mot/.test(document.querySelector('#calendrier .message').textContent));
  dire(true, 'calendrier, mauvais mot secret refusé');

  // 7. La Caverne, le ticket et la précommande VIP, sur ordinateur puis au téléphone pour les captures.
  const joueur = await (await nav.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  await joueur.route('**/contenu/modules.json', modulesCourants);
  joueur.on('pageerror', (x) => soucis.push(`erreur ${x.message}`));
  const photo = (nom) => joueur.screenshot({ path: join(CAPTURES, `${nom}.png`), fullPage: true });
  await joueur.goto(`${URL_SITE}/caverne/`);
  await joueur.fill('[name=nom]', 'Marc Dupuis'); await joueur.fill('[name=code]', '4821');
  await photo('caverne-rempli');
  await joueur.click('.coffre form button'); await joueur.waitForSelector('.gain:not([hidden])');
  await joueur.waitForTimeout(500); await photo('caverne-gain');
  dire(/lot légendaire!.*Akuma usée/s.test(await joueur.textContent('.gain')), 'caverne, lot gagné', (await joueur.textContent('.gain')).trim());
  await joueur.fill('[name=code]', '4822'); await joueur.click('.coffre form button');
  await joueur.waitForFunction(() => !/^(Ouverture en cours…)?$/.test(document.querySelector('.coffre .message').textContent));
  dire(/plus aucun lot/.test(await joueur.textContent('.coffre .message')), 'caverne, vide après le dernier lot');

  await joueur.goto(`${URL_SITE}/private/`);
  await joueur.fill('[name=nom]', 'Marc Dupuis'); await photo('ticket-rempli');
  await joueur.click('.stl-button'); await joueur.waitForSelector('.stl-ticket-section:not([hidden])');
  await photo('ticket-pris');
  const gris = await joueur.locator('.stl-scratch-card canvas').boundingBox();
  await joueur.mouse.move(gris.x + 20, gris.y + 60); await joueur.mouse.down();
  for (const y of [60, 90, 120]) for (let x = 20; x < 300; x += 14) await joueur.mouse.move(gris.x + x, gris.y + y);
  await joueur.mouse.up(); await photo('ticket-gratte');
  const vide = await joueur.evaluate(() => { const c = document.querySelector('.stl-scratch-card canvas'); return c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3]; });
  dire(vide === 0 && await joueur.textContent('.stl-prize-value') === 'Un burger', 'ticket, gratté et lot lisible');
  await joueur.reload(); await joueur.fill('[name=nom]', 'Marc Dupuis'); await joueur.click('.stl-button');
  await joueur.waitForSelector('.stl-error-text:not([hidden])');
  dire(/déjà obtenu un ticket/.test(await joueur.textContent('.stl-error-text')), 'ticket, deuxième refusé');

  await joueur.goto(`${URL_SITE}/preorder-vip/`);
  await joueur.fill('.bvp-vip-screen [name=nom]', 'Marc Dupuis'); await joueur.fill('.bvp-vip-screen [name=code]', 'FAUX'); await joueur.click('.bvp-vip-screen button');
  await joueur.waitForSelector('.bvp-vip-screen .bvp-error:not([hidden])');
  dire(/Code VIP invalide/.test(await joueur.textContent('.bvp-vip-screen .bvp-error')), 'précommande, faux code refusé');
  await joueur.fill('.bvp-vip-screen [name=code]', 'OR-77'); await joueur.click('.bvp-vip-screen button');
  await joueur.waitForSelector('.bvp-atelier:not([hidden])'); await joueur.waitForTimeout(2200); await photo('vip-1');
  const etape = (n) => joueur.locator(`[data-etape="${n}"]`);
  await etape(1).locator('[data-vers="2"]').click(); await etape(2).locator('[data-vers="3"]').click();
  dire(/chaque catégorie esthétique/.test(await etape(2).locator('.bvp-error').textContent()), 'précommande, choix manquant refusé');
  await joueur.fill('[name=principale]', 'Noir mat');
  for (const g of await etape(2).locator('.bvp-grid').all()) await g.locator('.bvp-opt').nth(1).click();
  await etape(2).locator('[data-precision]:visible input').fill('Dorées'); await photo('vip-2');
  await etape(2).locator('[data-vers="3"]').click();
  await etape(3).locator('.bvp-opt').first().click(); await joueur.fill('[name=lieu]', 'Paleto Bay, devant le garage'); await photo('vip-3');
  await etape(3).locator('[data-vers="4"]').click(); await joueur.check('[name=accord]'); await photo('vip-4');
  await etape(4).locator('[type=submit]').click(); await joueur.waitForSelector('.bvp-merci:not([hidden])'); await photo('vip-5');
  const [vip] = JSON.parse(readFileSync(join(donnees, 'precommande/commandes.json'), 'utf8'));
  dire(vip.nom === 'Marc Dupuis' && /Noir mat/.test(vip.couleurs) && vip.choix.some(([, v]) => v.endsWith('— Dorées')), 'précommande, notée au complet', vip.numero);

  await joueur.goto(`${URL_SITE}/fragment/`);
  await joueur.fill('#gratter [name=nom]', 'Marc Dupuis'); await joueur.fill('#gratter [name=code]', '1234'); await joueur.click('#gratter .agir');
  await joueur.waitForSelector('.grattoir canvas'); await joueur.waitForTimeout(600); await photo('fragment-ticket');
  const ticketGris = await joueur.locator('.grattoir canvas').boundingBox();
  await joueur.mouse.move(ticketGris.x + 5, ticketGris.y + 20); await joueur.mouse.down();
  for (let y = 15; y < ticketGris.height; y += 22) for (let x = 5; x < ticketGris.width; x += 20) await joueur.mouse.move(ticketGris.x + x, ticketGris.y + y);
  await joueur.mouse.up(); await joueur.waitForTimeout(1500); await photo('fragment-gratte');
  const gratteur = JSON.parse(readFileSync(join(donnees, 'fragments/jeu.json'), 'utf8')).joueurs;
  dire(Object.values(gratteur).length === 1 && Object.keys(Object.values(gratteur)[0].fragments.v1).length === 1, 'fragments, un ticket gratté, un fragment noté');
  await joueur.goto(`${URL_SITE}/fragment/`); await joueur.fill('#collection [name=nom]', 'marc dupuis'); await joueur.click('#collection .agir');
  await joueur.waitForFunction(() => /Weevil/.test(document.querySelector('#collection .vue').textContent), null, { timeout: 6000 }).catch(() => {}); await photo('fragment-collection');
  dire(/1\s*\/\s*2/.test(await joueur.textContent('#collection .vue')), 'fragments, collection affichée');
  await joueur.goto(`${URL_SITE}/leaderboard/`); await joueur.waitForSelector('.rangs li'); await photo('fragment-classement');
  dire(/Marc Dupuis/i.test(await joueur.textContent('.rangs')), 'fragments, classement');
  await joueur.goto(`${URL_SITE}/trade/`); await joueur.waitForFunction(() => document.querySelectorAll('[name=joueur] option').length > 1);
  dire(true, 'fragments, échange : les joueurs se choisissent');

  // 8. Leurs réglages, puis un jeu désactivé et réactivé.
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.goto(`${URL_SITE}/wp-admin/`);
  const onglet = async (nom, attendre) => { await p.click(`[data-onglet=${nom}]`); await p.waitForSelector(attendre); };
  const garder = async (motif) => { await p.click('.enregistrer button'); await p.waitForFunction((m) => new RegExp(m).test(document.querySelector('.enregistrer .message').textContent), motif, { timeout: 8000 }).catch(() => {}); const m = await p.textContent('.enregistrer .message'); return [new RegExp(motif).test(m), m]; };
  await onglet('caverne', '[data-cle=enPlus]');
  dire(/La Caverne est vide/.test(await p.textContent('.panneau')), 'réglages, caverne vide annoncée');
  await p.fill('[data-cle=enPlus]', 'Bati usée\nHexer usée'); await p.selectOption('[data-cle=enPlusRarete]', 'rare'); await p.click('[data-agir=masse]');
  let [bien, mot] = await garder('codes peuvent ouvrir la Caverne');
  const stock = JSON.parse(readFileSync(join(donnees, 'caverne/etat.json'), 'utf8'));
  dire(bien && stock.lots.length === 2 && stock.lots.every((x) => x.rarete === 'rare'), 'réglages, lots de la caverne ajoutés', mot);
  await p.screenshot({ path: join(CAPTURES, 'reglages-caverne.png'), fullPage: true });
  await onglet('ticket', '[data-cle=enPlus]'); await p.fill('[data-cle=rarePourcent]', '12'); await p.screenshot({ path: join(CAPTURES, 'reglages-ticket.png'), fullPage: true });
  [bien, mot] = await garder('1 lot peut sortir'); dire(bien, 'réglages, ticket enregistré', mot);
  await onglet('precommande', '[data-agir=categorie]'); dire(/Marc Dupuis/.test(await p.textContent('.panneau')), 'réglages, précommande visible');
  await p.locator('[data-agir=option]').first().click(); await p.fill('[data-cle="categories.0.options.3.nom"]', 'Capot chromé'); await p.screenshot({ path: join(CAPTURES, 'reglages-vip.png'), fullPage: true });
  [bien, mot] = await garder('VIP ouvre la page'); dire(bien && /Capot chromé/.test(readFileSync(join(donnees, 'precommande/reglages.json'), 'utf8')), 'réglages, choix VIP ajouté', mot);
  await onglet('fragments', '[data-pli=codes]'); await p.screenshot({ path: join(CAPTURES, 'reglages-fragments.png'), fullPage: true });
  await p.locator('[data-pli]').evaluateAll((l) => l.forEach((x) => { x.open = true; })); await p.waitForTimeout(500); await p.screenshot({ path: join(CAPTURES, 'reglages-fragments-tout.png'), fullPage: true });
  await p.fill('[data-cle=coutForge]', '4'); [bien, mot] = await garder('enregistré'); dire(bien && JSON.parse(readFileSync(join(donnees, 'fragments/reglages.json'), 'utf8')).coutForge === 4, 'réglages, fragments enregistrés', mot);
  // Le menu : les avis et la FAQ enlevés, leurs pages toujours ouvertes.
  await onglet('menu', '[data-cle="montre.3"]'); await p.uncheck('[data-cle="montre.3"]'); await p.uncheck('[data-cle="montre.6"]');
  [bien, mot] = await garder('enregistré'); dire(bien && JSON.stringify(JSON.parse(readFileSync(join(copie, 'contenu/menu.json'), 'utf8')).caches) === '["avis/","faq/"]', 'réglages, menu enregistré', mot);
  await p.screenshot({ path: join(CAPTURES, 'reglages-menu.png') });
  const mv = await ctx.newPage(); await mv.goto(`${URL_SITE}/`); await mv.waitForSelector('.menu [data-menu-cache]', { state: 'attached', timeout: 8000 }).catch(() => {});
  dire(await mv.locator('.menu a:visible').count() === 4 && await mv.locator('.pied a:visible').count() === 3, 'menu, avis enlevés en haut et FAQ en bas');
  await mv.screenshot({ path: join(CAPTURES, 'menu-sans-avis.png') });
  await mv.setViewportSize({ width: 375, height: 812 }); await mv.goto(`${URL_SITE}/faq/`); await mv.click('.tiroir summary');
  dire(await mv.locator('.tiroir a:visible').count() === 7 && await mv.locator('h1').count() === 1, 'menu du téléphone, page enlevée toujours ouverte');
  await mv.close(); await p.check('[data-cle="montre.3"]'); await p.check('[data-cle="montre.6"]'); [bien, mot] = await garder('enregistré'); dire(bien, 'menu, tout remis', mot);
  await onglet('modules', '[data-agir=coffre]'); await p.click('[data-agir=coffre]'); await p.waitForFunction(() => /désactivé\./.test(document.querySelector('.enregistrer .message').textContent));
  await p.screenshot({ path: join(CAPTURES, 'reglages-modules.png'), fullPage: true });
  await joueur.goto(`${URL_SITE}/caisse/`); await joueur.waitForSelector('.ferme'); await photo('ferme');
  dire(await joueur.locator('.coffre').isHidden() && await joueur.locator('.menu [data-lien-module=coffre]').isHidden(), 'jeu désactivé : page fermée, lien parti du menu');
  await p.click('[data-agir=coffre]'); await p.waitForFunction(() => / activé\./.test(document.querySelector('.enregistrer .message').textContent));
  await joueur.reload(); await joueur.waitForSelector('.coffre');
  dire(await joueur.locator('.ferme').isHidden(), 'jeu réactivé : page rouverte');
  await chaquePage();

  dire(!soucis.filter((s) => s.startsWith('erreur')).length, 'aucune erreur dans le navigateur', soucis.filter((s) => s.startsWith('erreur')).join(' | '));
} catch (x) { dire(false, 'arrêt en route', x.message.split('\n').slice(0, 3).join(' ')); } finally {
  await nav.close(); web.close(); srv.kill();
}
console.log(`${echecs ? `${echecs} échec(s)` : 'Tout passe'}. Captures : ${CAPTURES}`);
process.exit(echecs ? 1 : 0);
