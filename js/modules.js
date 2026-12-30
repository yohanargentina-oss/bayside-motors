// Sur chaque page : cache les liens et ferme les pages de ce qui est désactivé dans les réglages.
import { frais } from './frais.js?v=6b82e957';

const { service } = window.BAYSIDE;
const CLE = 'bayside_modules';
const page = document.body.dataset.module;

function appliquer(modules) {
  if (!modules) return;
  for (const el of document.querySelectorAll('[data-lien-module]')) el.hidden = modules[el.dataset.lienModule] === false;
  if (page) document.body.toggleAttribute('data-ferme', modules[page] === false);
}
// La dernière réponse connue s'applique tout de suite : un lien désactivé ne clignote pas d'une page à l'autre.
try { appliquer(JSON.parse(sessionStorage.getItem(CLE))); } catch { /* navigation privée */ }

// La page d'un jeu demande l'état du moment au service ; les autres lisent la copie publique, à jour en 5 minutes.
const direct = page && service ? await fetch(`${service}/api/modules`).then((r) => r.json()).then((r) => r.modules).catch(() => null) : null;
const modules = direct || await frais('modules.json');
appliquer(modules);
try { if (modules) sessionStorage.setItem(CLE, JSON.stringify(modules)); } catch { /* navigation privée */ }
