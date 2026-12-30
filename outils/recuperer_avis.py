"""Reprend tous les avis publies, page par page, vers contenu/avis.json."""
import html, json, re, sys, urllib.request
from pathlib import Path
R = Path(sys.argv[1]); B = "https://moto.concessionairediamond.fr/avis/"
MOIS = {m: i for i, m in enumerate("janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(), 1)}
t = lambda b: re.sub(r"[ \t]+", " ", html.unescape(re.sub(r"<[^>]+>", "", re.sub(r"<br\s*/?>", "\n", b)))).strip()
avis = []
for n in range(1, 30):
    try:
        req = urllib.request.Request(B if n == 1 else f"{B}page/{n}/", headers={"User-Agent": "Mozilla/5.0"})
        page = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")
    except Exception as e:
        print("fin à la page", n, e); break
    lus = re.findall(r'wpmr-reviewer-name">(.*?)</span>.*?wpmr-review-stars[^>]*>(.*?)</span>.*?wpmr-review-type">(.*?)</span>.*?wpmr-review-date">(.*?)</span>.*?wpmr-review-content">(.*?)</div>', page, re.S)
    if not lus: print("page", n, "vide"); break
    for nom, et, typ, date, txt in lus:
        m = re.match(r"(\S+) (\d+), (\d{4})", t(date))
        a = {"nom": t(nom), "note": t(et).count("★"), "sujet": t(typ), "date": f"{m[3]}-{MOIS[m[1].lower()]:02d}-{int(m[2]):02d}", "texte": t(txt)}
        if a not in avis: avis.append(a)
(R / "contenu/avis.json").write_text(json.dumps(avis, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(avis), "avis, moyenne", round(sum(a["note"] for a in avis) / len(avis), 2), "du", avis[-1]["date"], "au", avis[0]["date"], "notes", sorted({a["note"] for a in avis}))
