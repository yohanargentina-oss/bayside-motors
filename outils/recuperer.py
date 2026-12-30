"""Reprend les produits et les images du site WordPress vers des fichiers.

Usage : python -X utf8 recuperer.py <dossier des JSON deja lus> <racine du projet>
Ecrit contenu/produits.json, reprise/pages.json et images/**.webp (480 et 1280 px).
Relancable : une image deja convertie n'est pas retelechargee.
"""
import concurrent.futures as cf
import html
import io
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

SRC, RACINE = Path(sys.argv[1]), Path(sys.argv[2])
UPLOADS = "https://moto.concessionairediamond.fr/wp-content/uploads/"


def lire(nom):
    return json.loads((SRC / nom).read_text(encoding="utf-8"))


def texte(brut):
    brut = re.sub(r"<(script|style).*?</\1>", "", brut or "", flags=re.S)
    brut = re.sub(r"<br\s*/?>|</(p|li|h\d|div)>", "\n", brut)
    brut = html.unescape(re.sub(r"<[^>]+>", "", brut)).replace("\xa0", " ")
    return re.sub(r"\s*\n\s*", "\n", re.sub(r"[ \t]+", " ", brut)).strip()


def cle(chaine):
    chaine = unicodedata.normalize("NFKD", chaine).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", chaine).strip("-")[:60] or "image"


def original(url):
    """L'adresse de l'image d'origine, sans le suffixe de taille de WordPress."""
    return re.sub(r"-\d{2,4}x\d{2,4}(?=\.\w+$)", "", url)


taches, erreurs = {}, []


def prendre(url, dossier, nom):
    """Reserve une image et rend son chemin dans le site, sans la taille."""
    chemin = f"images/{dossier}/{nom}"
    taches[chemin] = url
    return chemin


def convertir(chemin, url):
    grand, petit = RACINE / f"{chemin}-1280.webp", RACINE / f"{chemin}-480.webp"
    if grand.exists() and petit.exists():
        return Image.open(grand).size
    donnees = None
    for essai in dict.fromkeys([original(url), url]):
        try:
            req = urllib.request.Request(urllib.parse.quote(essai, safe=":/%"), headers={"User-Agent": "Mozilla/5.0"})
            donnees = urllib.request.urlopen(req, timeout=25).read()
            break
        except Exception as e:  # l'original peut avoir ete supprime : on prend alors la taille servie
            derniere = e
    if donnees is None:
        raise derniere
    im = Image.open(io.BytesIO(donnees))
    im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
    grand.parent.mkdir(parents=True, exist_ok=True)
    for sortie, large in ((petit, 480), (grand, 1280)):
        copie = im.copy()
        copie.thumbnail((large, large * 2), Image.LANCZOS)
        copie.save(sortie, "WEBP", quality=82, method=4)
    return Image.open(grand).size


longs = {p["id"]: p for p in lire("product.json")}
produits = []
for p in lire("store.json"):
    prix, unite = p["prices"], 10 ** p["prices"]["currency_minor_unit"]
    long = longs.pop(p["id"], None)
    nom = html.unescape(p["name"]).strip()
    produits.append({
        "id": p["slug"], "nom": nom,
        "prix": int(prix["price"] or 0) // unite,
        "ancienPrix": int(prix["regular_price"] or 0) // unite if p["on_sale"] else None,
        "categories": [html.unescape(c["name"]) for c in p["categories"]],
        "accroche": texte(p["short_description"]),
        "description": texte(p["description"] or (long or {}).get("content", {}).get("rendered", "")),
        "enStock": p["is_in_stock"],
        "images": [prendre(i["src"], "produits", f"{cle(p['slug'])}-{n}") for n, i in enumerate(p["images"], 1)],
    })

pages = {}
for p in lire("pages.json"):
    c = p["content"]["rendered"]
    slug = "accueil" if p["id"] == 2 else p["slug"]
    imgs = []
    if slug in ("accueil", "evenements", "ou-sommes-nous", "paint", "caisse", "calendrier"):
        for u in dict.fromkeys(re.findall(r'<img[^>]+?src="(https?://[^"]+\.(?:png|jpe?g|webp))"', c)):
            imgs.append(prendre(u, f"pages/{slug}", cle(Path(urllib.parse.unquote(original(u))).stem)))
    pages[slug] = {"titre": texte(p["title"]["rendered"]), "texte": texte(c), "images": imgs,
                   "medias": sorted(set(re.findall(r'https?://[^"\'\s<>\\]+\.(?:mp4|webm|mp3|gif)', c)))}

accueil = (SRC / "home.html").read_text(encoding="utf-8")
prendre(UPLOADS + "2025/03/baysidemotors-logo.png", "marque", "logo")
pages["accueil"]["medias"] = sorted(set(re.findall(r'https?://[^"\'\s<>\\]+\.(?:mp4|webm|mp3)', accueil)))

tailles = {}
with cf.ThreadPoolExecutor(12) as ex:
    futurs = {ex.submit(convertir, c, u): c for c, u in taches.items()}
    for f in cf.as_completed(futurs):
        try:
            tailles[futurs[f]] = f.result()
        except Exception as e:
            erreurs.append(f"{futurs[f]} <- {taches[futurs[f]]} : {e}")

for p in produits:
    p["images"] = [{"src": c, "l": tailles[c][0], "h": tailles[c][1]} for c in p["images"] if c in tailles]
for sous, nom, objet in (("contenu", "produits.json", produits), ("reprise", "pages.json", pages)):
    (RACINE / sous).mkdir(parents=True, exist_ok=True)
    (RACINE / sous / nom).write_text(json.dumps(objet, ensure_ascii=False, indent=1), encoding="utf-8")

poids = sum(f.stat().st_size for f in (RACINE / "images").rglob("*.webp")) / 1e6
print(f"{len(produits)} produits, {len(tailles)}/{len(taches)} images, {poids:.1f} Mo")
print("sans image :", [p["nom"] for p in produits if not p["images"]])
print("sans prix :", [p["nom"] for p in produits if not p["prix"]])
print("en promo :", [(p["nom"], p["ancienPrix"], p["prix"]) for p in produits if p["ancienPrix"]])
print("absents de la boutique :", [texte(p["title"]["rendered"]) for p in longs.values()])
print("medias :", {k: v["medias"] for k, v in pages.items() if v["medias"]})
print("ERREURS", len(erreurs), *erreurs[:10], sep="\n  ")
