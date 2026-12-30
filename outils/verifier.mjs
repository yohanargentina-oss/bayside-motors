// La vérification complète, sur le vrai service et dans un vrai navigateur. Tout s'arrête à la fin.
// node outils/verifier.mjs [dossier des captures]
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
for (const d of ['coffre', 'calendrier']) mkdirSync(join(donnees, d), { recursive: true });
mkdirSync(join(copie, 'contenu'), { recursive: true });
for (const f of ['accueil', 'avis']) cpSync(join(RACINE, `contenu/${f}.json`), join(copie, `contenu/${f}.json`));
const lots = JSON.parse(readFileSync(join(RACINE, 'prive/coffre-lots.json'), 'utf8'));
writeFileSync(join(donnees, 'coffre/reglages.json'), JSON.stringify({ lots, codes: ['4821', '4822'] }));
writeFileSync(join(donnees, 'calendrier/reglages.json'), JSON.stringify({ clients: 'Marc Dupuis\nHélène Morel', modeTest: true, jourTest: 12, jours: Array.from({ length: 25 }, (_, d) => [0, 1, 2, 3].map((s) => ({ prix: s ? '' : `Cadeau du jour ${d + 1}`, image: '', probabilite: 25 }))) }));

const env = { ...process.env, BASE: '/bayside-motors', SERVICE, SORTIE: join(TMP, 'dist') };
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
  mkdirSync(CAPTURES, { recursive: true });

  // 1. Chaque page, au téléphone et sur ordinateur : débordement, contraste des tailles, images, liens.
  const plan = [...readFileSync(join(TMP, 'dist/sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(/^.*?\/bayside-motors\//, ''));
  const pages = [...plan.filter((c) => !c.startsWith('produit/')), 'produit/tornado-rat-rod/', 'produit/weevil-custom-limited/', 'reglages/', 'n-existe-pas/'];
  const liens = new Set();
  for (const [l, h] of [[375, 812], [1366, 768]]) {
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
      if (['', 'boutique/', 'evenements/', 'produit/tornado-rat-rod/', 'caisse/', 'faq/', 'avis/', 'ou-sommes-nous/', 'paint/', 'magazine/', 'calendrier/'].includes(c)) await p.screenshot({ path: join(CAPTURES, `${c.replaceAll('/', '-') || 'accueil-'}${l}.png`), fullPage: true });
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
  await p.goto(`${URL_SITE}/caisse/`);
  const ouvrir = async (nom, code) => { await p.fill('[name=nom]', nom); await p.fill('[name=code]', code); await p.press('[name=code]', 'Enter'); };
  await ouvrir('Marc', '4821');
  dire(/prénom/.test(await p.textContent('.coffre .message')) && await p.locator('.coffre form button').isHidden(), 'coffre, nom sans prénom refusé, bouton caché');
  await ouvrir('Marc Dupuis', '0000');
  await p.waitForFunction(() => document.querySelector('.coffre .message').textContent);
  dire(/invalide/.test(await p.textContent('.coffre .message')), 'coffre, faux code refusé', await p.textContent('.coffre .message'));
  await ouvrir('Marc Dupuis', '4821');
  await p.waitForSelector('.rouleau li');
  await p.waitForTimeout(2200);
  await p.screenshot({ path: join(CAPTURES, 'coffre-tirage.png') });
  await p.waitForSelector('.gain strong', { timeout: 15000 });
  await p.waitForTimeout(700);
  await p.screenshot({ path: join(CAPTURES, 'coffre-gain.png') });
  const note = JSON.parse(readFileSync(join(donnees, 'coffre/gagnants.json'), 'utf8'));
  dire(note.length === 1 && note[0].lot === await p.textContent('.gain strong'), 'coffre, le lot montré est le lot noté', note[0].lot);
  await ouvrir('Hélène Morel', '4821');
  await p.waitForFunction(() => document.querySelector('.coffre .message').textContent);
  dire(/déjà utilisé/.test(await p.textContent('.coffre .message')), 'coffre, même code refusé juste après');

  // 4. Les réglages : l'accueil
  await p.goto(`${URL_SITE}/reglages/`);
  await p.fill('[name=mdp]', 'pas-le-bon'); await p.click('.connexion button');
  await p.waitForFunction(() => document.querySelector('.connexion .message').textContent);
  dire(/faux/.test(await p.textContent('.connexion .message')), 'réglages, mauvais mot de passe refusé');
  await p.fill('[name=mdp]', MDP); await p.click('.connexion button');
  await p.waitForSelector('[data-cle="promo.titre"]');
  await p.fill('[data-cle="promo.titre"]', 'Promo du Nouvel An <b>');
  await p.fill('[data-cle="promo.jusquau"]', '2027-01-07');
  await p.click('[data-agir=vehicule]');
  await p.selectOption('[data-prendre="2"]', 'akuma');
  await p.fill('[data-cle="promo.vehicules.2.prix"]', '60000');
  await p.click('[data-agir=bloc]');
  await p.fill('[data-cle="blocs.1.titre"]', 'Le défilé de samedi');
  await p.fill('[data-cle="blocs.1.texte"]', 'Venez avec votre moto à 21 h, devant le garage.');
  await p.setInputFiles('[data-photo="blocs.1.image"]', join(RACINE, 'images/magazine/page-02.webp'));
  await p.waitForSelector('.photo img[src^="blob:"]');
  const apercu = p.frameLocator('iframe');
  dire(await apercu.locator('h2', { hasText: 'Le défilé de samedi' }).count() === 1, 'réglages, l’aperçu suit la saisie');
  await p.screenshot({ path: join(CAPTURES, 'reglages.png') });
  await p.click('.enregistrer button');
  await p.waitForFunction(() => /enregistré\. L’accueil/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});
  dire(/C’est enregistré/.test(await p.textContent('.enregistrer .message')), 'réglages, accueil enregistré', await p.textContent('.enregistrer .message'));
  const ecrit = JSON.parse(readFileSync(join(copie, 'contenu/accueil.json'), 'utf8'));
  dire(ecrit.promo.vehicules[2].prix === 60000 && ecrit.promo.vehicules[2].ancienPrix === 75000 && existsSync(join(copie, ecrit.blocs[1].image)), 'réglages, promo, bloc et photo écrits', ecrit.blocs[1].image);

  // La page construite avec ce contenu dit la même chose, sans interpréter le HTML tapé dans le titre.
  const { promo, blocs } = await import('../site/gabarits/accueil.mjs');
  const rendu = promo(ecrit.promo, '') + blocs(ecrit.blocs, '');
  dire(rendu.includes('Promo du Nouvel An &lt;b&gt;') && rendu.includes('Jusqu’au 7 janvier 2027') && rendu.includes('$60\u00a0000'), 'accueil construit avec le nouveau contenu');

  // Un client donne son avis, Yohan le lit et le publie.
  await p.click('[data-onglet=avis]'); await p.waitForSelector('[data-cle=employes]');
  await p.fill('[data-cle=employes]', 'Theo Leroy'); await p.click('.enregistrer button');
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
  dire(premier.nom === 'Marc Dupuis' && premier.note === 4 && premier.sujet === 'Employé - Theo Leroy' && premier.texte === 'Très bon <b>vendeur</b>' && !premier.id, 'avis, publié dans la liste du site', premier.sujet);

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
  dire(!soucis.filter((s) => s.startsWith('erreur')).length, 'aucune erreur dans le navigateur', soucis.filter((s) => s.startsWith('erreur')).join(' | '));
} catch (x) { dire(false, 'arrêt en route', x.message.split('\n').slice(0, 3).join(' ')); } finally {
  await nav.close(); web.close(); srv.kill();
}
console.log(`${echecs ? `${echecs} échec(s)` : 'Tout passe'}. Captures : ${CAPTURES}`);
process.exit(echecs ? 1 : 0);
