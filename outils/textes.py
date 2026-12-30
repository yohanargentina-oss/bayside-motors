"""Ecrit contenu/textes.json, accueil.json et site.json (une seule fois ; ensuite ils se modifient directement)."""
import json
from pathlib import Path
from PIL import Image
P = "images/pages/"
textes = {
 "accueil": {
  "avis": ["Ryan Sceese", "LIYAH RINA", "murphy johnson"],
  "intro": "Motos, buggys, hotrods, quads, karts et vélos : nous choisissons chaque véhicule avec soin, pour les passionnés comme pour les professionnels.",
  "services": [
   ["La customisation", "Nous changeons la peinture et les performances de votre véhicule pour qu’il ne ressemble à aucun autre."],
   ["Les kits de réparation", "Gardez-en un avec vous pour remettre votre véhicule en état."],
   ["Les chiffons", "Ils rendent à la carrosserie son éclat après une sortie."],
   ["Les contrats de vente", "Si vous vendez votre véhicule à quelqu’un, le contrat protège les deux personnes."]],
  "marques": [["Vapid", P+"accueil/vapid-gtao-logo-1280.webp"], ["BF", P+"accueil/bf-logo-gtao-1280.webp"], ["Dinka", P+"accueil/dinka-gta-online-28logo29-1280.webp"], ["Principe", P+"accueil/principe-gtao-logo-1280.webp"], ["Shitzu", P+"accueil/logo-sfsefzsefhitzu-1280.webp"], ["Pegassi", P+"accueil/pegassiezsfzse-gtao-logo-1280.webp"], ["Nagasaki", P+"accueil/imghbdrbgvdages-1280.webp"], ["Western Motorcycle Company", P+"accueil/western-motorcycle-company-logo-1280.webp"]]},
 "rayons": {"Motos Sport": "ruffian", "Motos Biker": "innovation", "Buggys": "ratel", "HotRods": "hustler", "Vélos": "scorcher", "Motos Off-Road": "enduro", "Vintage": "tornado", "Scooters": "faggio-mod"},
 "faq": {
  "avertissement": "Quand le vendeur vous remet les clés et la facture, vous devez être seul devant le comptoir, face à lui. Merci de votre compréhension.",
  "questions": [
   ["Le permis est-il obligatoire pour acheter un véhicule ?", "Oui. Vous devez avoir le permis qui correspond au type de véhicule que vous voulez acheter."],
   ["Quel est le véhicule le plus rapide ?", "La moto électrique Powersurge est la plus rapide du catalogue. Parmi les moteurs thermiques, c’est la Shinobi. Et si vous voulez une moto à deux places, prenez la Hakuchou Drag."],
   ["Quel est le véhicule le moins cher ?", "C’est l’Enduro, une moto tout-terrain à deux places, à 35 000 $."],
   ["Puis-je payer en espèces ?", "Non, pas pour acheter un véhicule. En revanche, vous pouvez payer la customisation en espèces."],
   ["Je voudrais travailler chez vous, est-ce possible ?", "Oui. Ouvrez un ticket sur l’intranet, ou parlez au patron s’il est au garage."],
   ["Vendez-vous autre chose que des motos ?", "Oui : des buggys, des karts, des quads, des vélos et des véhicules à trois roues, mais aussi des kits de réparation, des chiffons et des contrats de vente."],
   ["Reprenez-vous les véhicules d’occasion ?", "Oui. Un membre de la direction peut vous racheter votre véhicule, à un prix plus bas que son prix d’achat."],
   ["Est-ce que vous remboursez ?", "Non. Nous ne remboursons pas un véhicule acheté, ni une customisation dont le devis a été payé."]]},
 "evenements": [
  {"id": "weevil", "actif": True, "titre": "La Weevil Custom, en édition ultra limitée", "image": P+"evenements/44f28fca-79fd-49c8-833f-927c7401edb5-copy-1280.webp", "imageAlt": "La Weevil Custom noire, garée dans un hall", "cote": "gauche",
   "texte": "La Weevil Custom ne s’achète pas : elle se gagne. Elle est cachée dans l’un de nos coffres mystères, et vous ne la trouverez nulle part ailleurs.\nÀ la dernière enchère, elle est partie à plus de 30 millions.", "bouton": {"texte": "Ouvrir un coffre mystère", "lien": "caisse/"}},
  {"id": "hotknife", "actif": True, "titre": "La Hotknife, notre nouvelle édition limitée", "image": P+"evenements/image-2025-11-17-232105020-1280.webp", "imageAlt": "La Hotknife noire devant une maison", "cote": "droite",
   "texte": "Après la Slamvan Custom, le Blazer Hot Rod, le Rat Loader et la Weevil Custom, nous devenons le fournisseur officiel d’un autre hotrod de légende : la Hotknife.\nChaque exemplaire est une voiture de collection, restaurée dans notre atelier.", "bouton": {"texte": "Voir la Hotknife", "lien": "produit/hotknife-limited/"}},
  {"id": "coffres", "actif": True, "titre": "Les coffres mystères sont arrivés", "image": P+"evenements/les-coffres-flyer-1280.webp", "imageAlt": "Affiche des coffres mystères", "cote": "gauche",
   "texte": "Pour 100 000 $, vous recevez un code qui ouvre un coffre. À l’intérieur, il y a un véhicule de la concession ou un lot de kits, et parfois un modèle très rare.\nLe nombre de codes est limité chaque jour. Pour en acheter un, passez au garage quand le PDG, Yohan Schneider, est là.", "bouton": {"texte": "Ouvrir un coffre mystère", "lien": "caisse/"}}],
 "plan": {"image": P+"ou-sommes-nous/imageddd-1280.webp", "paragraphes": [
   "Le garage Bayside Motors est à Paleto Bay, à quelques pas de la route principale.",
   "Nous ouvrons 7 jours sur 7, et nos horaires s’adaptent à vos besoins.",
   "Venez pour acheter, faire entretenir ou customiser votre véhicule, ou simplement pour regarder les modèles en stock. La carte GPS montre l’endroit exact."]},
 "peintures": {"paragraphes": [
   "Nous préparons 32 couleurs premium dans notre atelier. Elles sont réservées aux clients qui achètent un véhicule neuf : demandez-les au vendeur au moment de l’achat.",
   "Vous pouvez aussi faire créer votre propre teinte à partir d’un code RGB, pour 500 000 $. Un membre de la direction doit être présent."],
  "avertissement": "Ces couleurs d’usine ne peuvent pas être refaites. Si vous repeignez votre véhicule dans un autre atelier, vous les perdez pour toujours."},
 "coffre": {"intro": "Chaque coffre contient un lot : n’importe quel véhicule de la concession, et peut-être la Weevil Custom, le plus rare de tous. Entrez le code que vous avez acheté au garage pour ouvrir le vôtre.",
  "regles": ["Les codes se vendent au garage, à 100 000 $ l’un. Seule la direction de Bayside Motors peut vous en donner un : venez quand le PDG, Yohan Schneider, est là.", "Chaque personne peut en acheter trois par jour au maximum."]},
 "calendrier": {"intro": "Du 1er au 25 décembre, la case du jour cache un cadeau. Tape ton nom pour ouvrir ton calendrier."}}
accueil = {
 "promo": {"actif": True, "titre": "Promo de la semaine", "jusquau": "", "vehicules": [
  {"nom": "Bifta", "image": P+"accueil/biftge-1280.webp", "prix": 260000, "ancienPrix": 300000, "lien": "produit/bifta/"},
  {"nom": "Moto neige", "image": P+"accueil/mv2-1280.webp", "prix": 140000, "lien": ""}]},
 "blocs": [{"id": "coffre", "actif": True, "titre": "Ouvrez un coffre mystère", "texte": "Achetez un code au garage pour 100 000 $, puis ouvrez votre coffre ici. Vous repartez avec un véhicule de la concession ou un lot de kits, et peut-être avec la Weevil Custom.", "image": P+"caisse/image-2025-12-04-075441139-1280.webp", "imageAlt": "Le coffre mystère Bayside Motors", "cote": "droite", "bouton": {"texte": "Ouvrir mon coffre", "lien": "caisse/"}}]}
site = {"adresse": "https://yohanargentina-oss.github.io/bayside-motors", "base": "/bayside-motors", "domaine": "", "service": ""}
for nom, objet in (("textes", textes), ("accueil", accueil), ("site", site)):
    Path(f"contenu/{nom}.json").write_text(json.dumps(objet, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
logo = Image.open("images/marque/logo-480.webp").convert("RGBA")
ic = Image.new("RGBA", (128, 128), (15, 23, 25, 255)); logo.thumbnail((112, 112)); ic.alpha_composite(logo, ((128 - logo.width) // 2, (128 - logo.height) // 2)); ic.save("images/marque/icone.png")
