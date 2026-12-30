"""Reprend l'en-tete, tous les avis, les categories manquantes, les polices, et trie le magazine.

Usage : python -X utf8 recuperer_reste.py <dossier des pages HTML lues> <racine du projet>
"""
import html
import io
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

SRC, R = Path(sys.argv[1]), Path(sys.argv[2])
B = "https://moto.concessionairediamond.fr"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"


def charger(url):
    return urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(url, safe=":/%?=&,;@+"), headers={"User-Agent": UA}), timeout=30).read()


def texte(b):
    b = re.sub(r"<br\s*/?>|</p>", "\n", b)
    return re.sub(r"\s*\n\s*", "\n", re.sub(r"[ \t]+", " ", html.unescape(re.sub(r"<[^>]+>", "", b)).replace("\xa0", " "))).strip()


# 1. L'en-tete : tout media cite par l'accueil ou ses feuilles de style, hors vignettes
accueil = (SRC / "home.html").read_text(encoding="utf-8")
sources = accueil
for feuille in sorted(set(re.findall(r"https?://[^\"' ]+?uploads/elementor/css/[^\"' ]+?\.css[^\"' ]*", accueil))):
    sources += charger(html.unescape(feuille)).decode("utf-8", "replace")
fonds = sorted(set(re.findall(r"(?:background-image|background):[^;}]*?url\(\"?([^)\"]+)", sources)))
liens = [u for u in re.findall(r'"background_video_link":"([^"]+)"', html.unescape(accueil))]
print("fonds :", [f[-90:] for f in fonds][:8], "video de fond :", liens)
balise = re.search(r"<video[^>]*>.*?</video>", accueil, re.S)
print("video :", balise.group(0)[:300] if balise else None)

# 2. Les avis, page par page
page1 = charger(B + "/avis/").decode("utf-8")
i = page1.find("Ryan Sceese")
print("structure d'un avis :", re.sub(r"\s+", " ", page1[i - 500:i + 700]))
print("pagination :", re.findall(r'href="([^"]*(?:page|pg)[^"]*)"[^>]*>\s*(?:\d+|Suivant)', page1)[:6])

# 3. Les categories, prises dans la fiche complete
produits = json.loads((R / "contenu/produits.json").read_text(encoding="utf-8"))
longs = {p["slug"]: p for p in json.loads((SRC / "product.json").read_text(encoding="utf-8"))}
noms = {}
for type_ in ("product_cat", "product_brand", "product_tag"):
    try:
        for t in json.loads(charger(f"{B}/wp-json/wp/v2/{type_}?per_page=100&_fields=id,name")):
            noms[(type_, t["id"])] = html.unescape(t["name"])
    except Exception as e:
        print(type_, e)
for p in produits:
    l = longs[p["id"]]
    p["categories"] = [noms[("product_cat", c)] for c in l["product_cat"] if ("product_cat", c) in noms] or p["categories"]
    p["marque"] = next((noms[("product_brand", c)] for c in l.get("product_brand", []) if ("product_brand", c) in noms), "")
print("sans categorie :", [p["nom"] for p in produits if not p["categories"]])
print("marques :", sorted({p["marque"] for p in produits}))
(R / "contenu/produits.json").write_text(json.dumps(produits, ensure_ascii=False, indent=1), encoding="utf-8")

# 4. Le magazine : les photos du coffre, chargees sur toutes les pages, ne sont pas des pages
crm = re.search(r"var CRM_DATA = (\{.*?\});", (SRC / "caisse.html").read_text(encoding="utf-8"), re.S).group(1)
lots = {v["image"] for v in json.loads(crm)["vehicles"]}
mag = (SRC / "p-magazine.html").read_text(encoding="utf-8").replace("\\/", "/")
k = mag.find("Ouvrir le magazine")
zone = mag[max(0, k - 25000):k + 25000]
pages = [u for u in dict.fromkeys(re.findall(r"https?://[^\"'\s&]+?uploads[^\"'\s&]+?\.(?:png|jpe?g|webp)", zone))
         if u not in lots and "logo" not in u.lower() and not re.search(r"-\d{2,4}x\d{2,4}\.\w+$", u)]
dossier = R / "images/magazine"
for vieux in dossier.glob("page-*.webp"):
    vieux.unlink()  # refaits juste apres, depuis la bonne liste
for n, u in enumerate(pages, 1):
    im = Image.open(io.BytesIO(charger(u))).convert("RGB")
    im.thumbnail((1200, 1700), Image.LANCZOS)
    im.save(dossier / f"page-{n:02d}.webp", "WEBP", quality=84, method=4)
print("magazine :", len(pages), "pages", [Image.open(p).size for p in sorted(dossier.glob("*.webp"))])

# 5. Les polices (licence OFL), servies par le site lui-meme
(R / "site/polices").mkdir(parents=True, exist_ok=True)
css = charger("https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:wght@400;500;600&display=swap").decode()
for bloc in re.findall(r"/\* latin \*/\s*@font-face \{.*?\}", css, re.S):
    fam = re.search(r"font-family: '([^']+)'", bloc).group(1).replace(" ", "")
    poids = re.search(r"font-weight: (\d+)", bloc).group(1)
    (R / f"site/polices/{fam}-{poids}.woff2").write_bytes(charger(re.search(r"url\(([^)]+)\)", bloc).group(1)))
print("polices :", [(p.name, p.stat().st_size) for p in (R / "site/polices").iterdir()])
