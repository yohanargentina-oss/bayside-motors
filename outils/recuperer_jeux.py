"""Reprend les lots du coffre et ses medias. Les pages du magazine : recuperer_reste.py.

Usage : python -X utf8 recuperer_jeux.py <dossier des pages HTML lues> <racine du projet>
Ecrit prive/coffre-lots.json (hors du depot public) et images/lots, medias/.
"""
import concurrent.futures as cf
import io
import json
import re
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

SRC, RACINE = Path(sys.argv[1]), Path(sys.argv[2])
sys.argv = [sys.argv[0], sys.argv[1], sys.argv[2]]


def charger(url):
    req = urllib.request.Request(urllib.parse.quote(url, safe=":/%"), headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=40).read()


def cle(chaine):
    import unicodedata
    chaine = unicodedata.normalize("NFKD", chaine).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", chaine).strip("-")[:50] or "lot"


def image(url, sortie, large):
    if not sortie.exists():
        im = Image.open(io.BytesIO(charger(url)))
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        im.thumbnail((large, large * 2), Image.LANCZOS)
        sortie.parent.mkdir(parents=True, exist_ok=True)
        im.save(sortie, "WEBP", quality=82, method=4)
    return Image.open(sortie).size


def media(url, sortie):
    if not sortie.exists():
        sortie.parent.mkdir(parents=True, exist_ok=True)
        sortie.write_bytes(charger(url))
    return sortie.stat().st_size


page = (SRC / "caisse.html").read_text(encoding="utf-8")
crm = json.loads(re.search(r"var CRM_DATA = (\{.*?\});", page, re.S).group(1))
taches, lots, vus = [], [], {}
for v in crm["vehicles"]:
    nom = cle(v["name"])
    vus[nom] = vus.get(nom, 0) + 1
    if vus[nom] > 1:
        nom += f"-{vus[nom]}"
    lots.append({"nom": v["name"], "rarete": v["rarity"], "image": f"images/lots/{nom}.webp" if v["image"] else ""})
    if v["image"]:
        taches.append((image, v["image"], RACINE / f"images/lots/{nom}.webp", 900))

for nom, champ in (("coffre-ouverture", "spin_video_url"), ("coffre-commun", "spin_video_common_url"),
                   ("coffre-rare", "spin_video_rare_url"), ("coffre-epique", "spin_video_epic_url"),
                   ("coffre-special", "spin_video_special_url"), ("coffre-son", "spin_audio_url")):
    if crm.get(champ):
        taches.append((media, crm[champ], RACINE / f"medias/{nom}{Path(crm[champ]).suffix}"))
taches.append((media, "https://moto.concessionairediamond.fr/wp-content/uploads/2025/12/Page-turn-sound-effect.mp3",
               RACINE / "medias/magazine-page.mp3"))

erreurs = []
with cf.ThreadPoolExecutor(12) as ex:
    futurs = {ex.submit(t[0], *t[1:]): t for t in taches}
    for f in cf.as_completed(futurs):
        try:
            f.result()
        except Exception as e:
            erreurs.append(f"{futurs[f][2].name} : {e}")

(RACINE / "prive").mkdir(exist_ok=True)
(RACINE / "prive/coffre-lots.json").write_text(json.dumps(lots, ensure_ascii=False, indent=1), encoding="utf-8")
raretes = {}
for lot in lots:
    raretes.setdefault(lot["rarete"], []).append(lot["nom"])
print({k: len(v) for k, v in raretes.items()})
print("rares et plus :", {k: v for k, v in raretes.items() if k != "common"})
print("sans image :", [lot["nom"] for lot in lots if not lot["image"]])
for m in sorted((RACINE / "medias").iterdir()):
    info = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=width,height:format=duration", "-of", "csv=p=0",
                           str(m)], capture_output=True, text=True).stdout.split()
    print(" ", m.name, f"{m.stat().st_size / 1e6:.1f} Mo", info)
print("ERREURS", len(erreurs), erreurs[:8])
