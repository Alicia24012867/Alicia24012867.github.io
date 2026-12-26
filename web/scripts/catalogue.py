#!/usr/bin/env python3
"""Make the star chart's catalogue: the stars that the eye can see, and what is said of them.

    npm run stars

It asks the table service of NASA's HEASARC for the Bright Star Catalogue (Hoffleit and Warren,
5th edition) and for the distances that the Hipparcos satellite measured (van Leeuwen, 2007), and
writes src/stars/catalogue.ts: every star of magnitude 5 or brighter, the figures of the
constellations, and the stars that have names.

The figures and names are set down below, by the letters of Bayer and the numbers of Flamsteed.
Places are turned to the equinox of 2030, so that the chart need not reckon with precession: it
stays right to a twentieth of a degree until the 2030s are over. Needs numpy and astropy.
"""

import base64
import io
import json
import math
import re
import subprocess
import urllib.parse
import urllib.request
import warnings
from pathlib import Path

import numpy as np
from astropy.coordinates import FK5, SkyCoord
from astropy.io.votable import parse_single_table
from astropy.time import Time

warnings.filterwarnings("ignore")
ROOT = Path(__file__).resolve().parent.parent
SERVICE = "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/sync"
EQUINOX = 2030
FAINTEST = 5.0

# The figures of the constellations, as chains of stars. A star of another constellation is written
# with it, as in "Alp_And".
FIGURES = {
    "And": "Alp-Del-Bet-Gam1 Bet-Mu-Nu",
    "Aqr": "Eps-Mu-Bet-Alp-Gam-Zet1-Eta Alp-The-Lam-Tau2-Del Zet1-Pi",
    "Aql": "Zet-Gam-Alp-Bet-The-Eta-Del-Zet Del-Lam",
    "Ara": "The-Alp-Bet-Gam-Del-Eta-Zet-Eps1-Alp",
    "Ari": "Gam2-Bet-Alp-41",
    "Aur": "Alp-Bet-The-Bet_Tau-Iot-Eta-Eps-Alp Alp-Del-Bet",
    "Boo": "Alp-Eps-Del-Bet-Gam-Rho-Alp Eta-Alp-Zet",
    "CMa": "Bet-Alp-Omi2-Del-Eta Del-Eps Alp-Iot-Gam",
    "CMi": "Alp-Bet",
    "CVn": "Alp2-Bet",
    "Cap": "Alp2-Bet-Psi-Ome-Zet-Del-Gam-Iot-The-Bet",
    "Car": "Alp-Chi-Eps-Iot-Ups-Ome-Bet The-Ome",
    "Cas": "Bet-Alp-Gam-Del-Eps",
    "Cen": "Alp1-Eps-Zet-Gam-Del Bet-Eps Zet-Nu-The Nu-Eta",
    "Cep": "Alp-Bet-Gam-Iot-Zet-Alp Bet-Iot Zet-Eps",
    "Cet": "Alp-Gam-Xi2-Mu-Lam-Alp Gam-Del-Omi-Zet-The-Eta-Iot-Bet-Tau-Zet",
    "Cnc": "Iot-Gam-Del-Alp Del-Bet",
    "Col": "Eps-Alp-Bet-Del Bet-Eta",
    "Com": "Alp-Bet-Gam",
    "CrA": "Gam-Alp-Bet-Del",
    "CrB": "The-Bet-Alp-Gam-Del-Eps-Iot",
    "Crt": "Alp-Bet-Gam-Del-Alp Del-Eps-The",
    "Cru": "Alp1-Gam Bet-Del",
    "Crv": "Gam-Del-Bet-Eps-Gam Eps-Alp",
    "Cyg": "Alp-Gam-Eta-Bet1 Zet-Eps-Gam-Del-Iot2-Kap",
    "Del": "Eps-Bet-Alp-Gam2-Del-Bet",
    "Dor": "Gam-Alp-Bet-Del",
    "Dra": "Lam-Kap-Alp-Iot-The-Eta-Zet-Phi-Eps-Del-Xi-Nu2-Bet-Gam-Xi",
    "Eri": "Bet-Mu-Nu-Omi1-Gam-Del-Eps-Eta-Tau1-Tau3-Tau4-Tau5-Tau6-Tau9-Ups1-Ups2-41-The1-Iot-Kap-Phi-Chi-Alp",
    "Gem": "Alp-Tau-Eps-Mu-Eta Tau-Iot-Ups-Kap Bet-Ups-Del-Zet-Gam Del-Lam-Xi Eps-Nu",
    "Gru": "Gam-Lam-Mu1-Del1-Bet-Alp Bet-Eps-Zet",
    "Her": "Eps-Zet-Eta-Pi-Eps Zet-Bet-Gam Eps-Del-Alp1 Pi-Rho-The-Iot Eta-Sig-Tau-Phi Del-Lam-Mu-Xi-Omi",
    "Hya": "Eps-Del-Sig-Eta-Eps-Zet-The-Iot-Alp-Ups1-Lam-Mu-Nu-Xi-Bet-Gam-Pi",
    "Hyi": "Alp-Del-Eps-Gam-Bet",
    "LMi": "46-Bet-21",
    "Leo": "Alp-Eta-Gam1-Zet-Mu-Eps Gam1-Del-Bet-The-Alp Del-The",
    "Lep": "Eps-Bet-Alp-Mu-Eps Bet-Gam-Del-Alp Alp-Zet-Eta Mu-Lam Mu-Kap",
    "Lib": "Sig-Alp2-Bet-Gam-Alp2 Gam-Ups-Tau",
    "Lup": "Zet-Alp-Bet-Del-Gam-Eta Gam-Eps-Zet",
    "Lyn": "2-15-21-31-38-Alp",
    "Lyr": "Alp-Zet1-Del2-Gam-Bet-Zet1 Alp-Eps1",
    "Oph": "Alp-Kap-Del-Eps-Zet-Eta-Bet-Alp Eta-The",
    "Ori": "Alp-Gam-Del-Eps-Zet-Alp Zet-Kap-Bet-Del Alp-Lam-Gam-Pi3 Pi1-Pi2-Pi3-Pi4-Pi5-Pi6 Alp-Mu-Xi-Chi2 Mu-Nu-Chi1",
    "Pav": "Alp-Bet-Del-Alp Del-Lam-Xi-Pi-Eta",
    "Peg": "Alp-Bet-Alp_And-Gam-Alp-Zet-The-Eps Bet-Eta-Pi2 Bet-Mu-Lam-Iot-Kap",
    "Per": "Eta-Gam-Alp-Del-Eps-Xi-Zet-Omi Alp-Kap-Bet-Rho",
    "Phe": "Eps-Alp-Bet-Gam-Del-Zet-Bet",
    "PsA": "Alp-Eps-Mu-Iot-Bet-Gam-Del-Alp",
    "Psc": "The-Gam-Kap-Lam-Iot-The Iot-Ome-Del-Eps-Mu-Nu-Alp-Omi-Eta-Rho-Phi-Tau-Ups-Phi",
    "Pup": "Zet-Pi-Nu-Tau-Sig-Zet-Rho-Xi",
    "Sco": "Bet1-Del-Pi-Rho Del-Sig-Alp-Tau-Eps-Mu1-Zet2-Eta-The-Iot1-Kap-Lam-Ups",
    "Sct": "Alp-Bet-Eta-Del-Alp",
    "Ser": "Gam-Bet-Kap-Gam Bet-Del-Alp-Eps-Mu Nu-Xi-Eta-The1",
    "Sge": "Gam-Del-Alp Del-Bet",
    "Sgr": "Gam2-Eps-Zet-Phi-Del-Gam2 Eps-Del-Lam-Phi-Sig-Tau-Zet Lam-Mu Sig-Omi-Pi",
    "Tau": "Zet-Alp-The2-Gam-Del1-Eps-Bet Gam-Lam-Omi",
    "TrA": "Alp-Bet-Gam-Alp",
    "Tri": "Alp-Bet-Gam-Alp",
    "Tuc": "Alp-Gam-Bet1-Zet-Eps-Alp",
    "UMa": "Eta-Zet-Eps-Del-Alp-Bet-Gam-Del Alp-23-Omi 23-Ups-Bet Ups-The-Iot The-Kap Gam-Chi-Psi-Lam Psi-Mu Chi-Nu-Xi",
    "UMi": "Alp-Del-Eps-Zet-Bet-Gam-Eta-Zet",
    "Vel": "Gam2-Del-Kap-Phi-Mu-Psi-Lam-Gam2",
    "Vir": "Nu-Bet-Eta-Gam-Del-Eps Gam-The-Alp-Zet-Del Zet-Tau-109 Alp-Kap-Iot-Mu",
}

# The names of the brighter and the better known stars.
NAMES = """
Alp And Alpheratz, Bet And Mirach, Gam1 And Almach, Alp Aqr Sadalmelik, Bet Aqr Sadalsuud,
Alp Aql Altair, Gam Aql Tarazed, Alp Ari Hamal, Bet Ari Sheratan, Alp Aur Capella,
Bet Aur Menkalinan, Alp Boo Arcturus, Eps Boo Izar, Eta Boo Muphrid, Alp CMa Sirius,
Bet CMa Mirzam, Eps CMa Adhara, Del CMa Wezen, Eta CMa Aludra, Alp CMi Procyon, Bet CMi Gomeisa,
Alp2 CVn Cor Caroli, Del Cap Deneb Algedi, Alp Car Canopus, Bet Car Miaplacidus, Eps Car Avior,
Alp Cas Schedar, Bet Cas Caph, Del Cas Ruchbah, Eps Cas Segin, Eta Cas Achird,
Alp1 Cen Rigil Kentaurus, Bet Cen Hadar, The Cen Menkent, Alp Cep Alderamin, Gam Cep Errai,
Bet Cet Diphda, Alp Cet Menkar, Omi Cet Mira, Alp1 Cru Acrux, Bet Cru Mimosa, Gam Cru Gacrux,
Alp CrB Alphecca, Gam Crv Gienah, Alp Cyg Deneb, Bet1 Cyg Albireo, Gam Cyg Sadr,
Alp Dra Thuban, Gam Dra Eltanin, Alp Eri Achernar, Bet Eri Cursa, Eps Eri Ran, Alp Gem Castor,
Bet Gem Pollux, Gam Gem Alhena, Alp Gru Alnair, Alp Hya Alphard, Alp Her Rasalgethi,
Alp Leo Regulus, Bet Leo Denebola, Gam1 Leo Algieba, Del Leo Zosma, Alp Lep Arneb,
Alp2 Lib Zubenelgenubi, Bet Lib Zubeneschamali, Alp Lyr Vega, Bet Lyr Sheliak, Gam Lyr Sulafat,
Alp Oph Rasalhague, Eta Oph Sabik, Alp Ori Betelgeuse, Bet Ori Rigel, Gam Ori Bellatrix,
Del Ori Mintaka, Eps Ori Alnilam, Zet Ori Alnitak, Kap Ori Saiph, Lam Ori Meissa,
Pi 3 Ori Tabit, Alp Pav Peacock, Alp Peg Markab, Bet Peg Scheat, Gam Peg Algenib, Eps Peg Enif,
Alp Per Mirfak, Bet Per Algol, Alp Phe Ankaa, Alp PsA Fomalhaut, Zet Pup Naos,
Alp Sco Antares, Bet1 Sco Acrab, Del Sco Dschubba, The Sco Sargas, Lam Sco Shaula,
Alp Ser Unukalhai, Eps Sgr Kaus Australis, Sig Sgr Nunki, Alp Tau Aldebaran, Bet Tau Elnath,
Eta Tau Alcyone, Alp UMa Dubhe, Bet UMa Merak, Gam UMa Phecda, Del UMa Megrez, Eps UMa Alioth,
Zet UMa Mizar, Eta UMa Alkaid, Alp UMi Polaris, Bet UMi Kochab, Lam Vel Suhail,
Alp Vir Spica, Eps Vir Vindemiatrix, Gam Vir Porrima
"""

# All 88 constellations.
LATIN = {
    short: name.replace("_", " ")
    for short, name in (
        entry.split()
        for entry in """
And Andromeda, Ant Antlia, Aps Apus, Aqr Aquarius, Aql Aquila, Ara Ara, Ari Aries, Aur Auriga, Boo
Boötes, Cae Caelum, Cam Camelopardalis, Cnc Cancer, CVn Canes_Venatici, CMa Canis_Major, CMi
Canis_Minor, Cap Capricornus, Car Carina, Cas Cassiopeia, Cen Centaurus, Cep Cepheus, Cet Cetus,
Cha Chamaeleon, Cir Circinus, Col Columba, Com Coma_Berenices, CrA Corona_Australis, CrB
Corona_Borealis, Crv Corvus, Crt Crater, Cru Crux, Cyg Cygnus, Del Delphinus, Dor Dorado, Dra
Draco, Equ Equuleus, Eri Eridanus, For Fornax, Gem Gemini, Gru Grus, Her Hercules, Hor Horologium,
Hya Hydra, Hyi Hydrus, Ind Indus, Lac Lacerta, Leo Leo, LMi Leo_Minor, Lep Lepus, Lib Libra, Lup
Lupus, Lyn Lynx, Lyr Lyra, Men Mensa, Mic Microscopium, Mon Monoceros, Mus Musca, Nor Norma, Oct
Octans, Oph Ophiuchus, Ori Orion, Pav Pavo, Peg Pegasus, Per Perseus, Phe Phoenix, Pic Pictor, Psc
Pisces, PsA Piscis_Austrinus, Pup Puppis, Pyx Pyxis, Ret Reticulum, Sge Sagitta, Sgr Sagittarius,
Sco Scorpius, Scl Sculptor, Sct Scutum, Ser Serpens, Sex Sextans, Tau Taurus, Tel Telescopium, Tri
Triangulum, TrA Triangulum_Australe, Tuc Tucana, UMa Ursa_Major, UMi Ursa_Minor, Vel Vela, Vir
Virgo, Vol Volans, Vul Vulpecula
""".split(",")
    )
}


def ask(query):
    """The rows of an answer from the table service."""
    data = urllib.parse.urlencode(
        {"REQUEST": "doQuery", "LANG": "ADQL", "MAXREC": "30000", "QUERY": query}
    ).encode()
    request = urllib.request.Request(SERVICE, data, {"User-Agent": "star-chart/1.0"})
    with urllib.request.urlopen(request, timeout=120) as answer:
        return parse_single_table(io.BytesIO(answer.read())).to_table()


def marks(name):
    """The letter and the number of a star in the catalogue's way of writing: '58Alp Ori'."""
    found = re.match(r"^\s*(\d*)\s*([A-Z][a-z]{1,2})?\s*(\d?)\s*([A-Z][A-Za-z]{2})$", name)
    if not found:
        return None
    number, letter, part, constellation = found.groups()
    return number, (letter or "") + part, constellation


stars = ask("SELECT hr, hd, alt_name, ra, dec, vmag, bv_color FROM bsc5p WHERE vmag < 6.6")
stars.sort(["vmag", "hr"])
old = ask("SELECT hip_number, hd_id, vmag, ra, dec FROM hipparcos WHERE vmag < 6.7")
new = ask("SELECT hip_number, parallax FROM hipnewcat WHERE hip_mag < 7.2")
parallaxes = {int(row["hip_number"]): float(row["parallax"]) for row in new}
by_hd = {}
for row in old:
    digits = re.sub(r"\D", "", str(row["hd_id"]))
    if digits:
        by_hd.setdefault(int(digits), int(row["hip_number"]))


def distance(row):
    """How many light-years away a star is."""
    number = by_hd.get(int(re.sub(r"\D", "", str(row["hd"])) or 0))
    if not number:
        # The two parts of a double star may go by each other's number.
        far = np.hypot((old["ra"] - row["ra"]) * math.cos(math.radians(row["dec"])), old["dec"] - row["dec"])
        near = int(np.argmin(far))
        number = int(old["hip_number"][near]) if far[near] < 0.02 else 0
    parallax = parallaxes.get(number, 0)
    return 3261.564 / parallax if parallax > 0 else None


places = SkyCoord(np.array(stars["ra"]), np.array(stars["dec"]), unit="deg", frame="icrs")
places = places.transform_to(FK5(equinox=Time(EQUINOX, format="jyear")))
right, declination = places.ra.deg, places.dec.deg

# Every way to name a star, and the brightest that goes by it. Where a letter has several parts in
# the catalogue, the plain letter means the brightest of them.
index = {}
for place, row in enumerate(stars):
    named = marks(str(row["alt_name"]))
    if not named:
        continue
    number, letter, constellation = named
    for key in {number, letter, letter.rstrip("0123456789")} - {""}:
        index.setdefault((key, constellation), place)


def find(name, constellation):
    if "_" in name:
        name, constellation = name.split("_")
    place = index.get((name, constellation))
    if place is None:
        place = index.get((name.rstrip("0123456789"), constellation))
    if place is None:
        raise SystemExit(f"No star {name} {constellation}")
    return place


figures = []
used = set()
for short, chains in FIGURES.items():
    lines = [[find(star, short) for star in chain.split("-")] for chain in chains.split()]
    used.update(star for line in lines for star in line)
    figures.append((LATIN[short], lines))

names = {}
for entry in re.sub(r"\s+", " ", NAMES).strip().split(", "):
    letter, constellation, name = re.match(r"^(\w+(?: \d)?) (\w{3}) (.+)$", entry).groups()
    names[find(letter.replace(" ", ""), constellation)] = name

# All that the chart shows: the bright ones, and any fainter one that is spoken of.
kept = [p for p, row in enumerate(stars) if row["vmag"] <= FAINTEST]
kept += sorted((used | set(names)) - set(kept))
order = {place: position for position, place in enumerate(kept)}
packed = bytearray()
for place in kept:
    row = stars[place]
    colour = float(row["bv_color"]) if not np.ma.is_masked(row["bv_color"]) else 0.4
    packed += int(round(right[place] / 360 * 65536) % 65536).to_bytes(2, "big")
    packed += int(round((declination[place] + 90) / 180 * 65535)).to_bytes(2, "big")
    packed.append(int(round((float(row["vmag"]) + 1.5) * 20)))
    packed.append(int(np.clip(round((colour + 0.4) * 100), 0, 255)))

told = []
for place, name in sorted(names.items()):
    years = distance(stars[place])
    told.append([order[place], name, float(f"{years:.3g}") if years else 0])
home = places.get_constellation(short_name=True)
homes = {
    order[place]: LATIN[(marks(str(stars[place]["alt_name"])) or [str(home[place])])[-1]]
    for place in sorted(names)
}

text = f"""// Generated by `npm run stars` (scripts/catalogue.py); do not edit.
/** {len(kept)} stars, the brightest first, six bytes each: right ascension, declination, magnitude and colour. */
export const packed =
  '{base64.b64encode(bytes(packed)).decode()}';
/** The constellations, each with the chains of stars that draw it. */
export const figures: readonly (readonly [string, string])[] = {json.dumps([[name, " ".join("-".join(format(order[s], "x") for s in line) for line in lines)] for name, lines in figures], ensure_ascii=False)};
/** The stars that have names: which, its name, and how many light-years away it is. */
export const named: readonly (readonly [number, string, number])[] = {json.dumps(told, ensure_ascii=False)};
/** The constellation that each of those stars is in. */
export const homes: Readonly<Record<number, string>> = {json.dumps(homes, ensure_ascii=False)};
"""
(ROOT / "src/stars").mkdir(exist_ok=True)
(ROOT / "src/stars/catalogue.ts").write_text(text, encoding="utf-8")

subprocess.run(["npx", "prettier", "--write", "src/stars/catalogue.ts"], cwd=ROOT, check=True)
print(f"{len(kept)} stars, {len(figures)} figures, {len(told)} names")
unknown = [name for _, name, years in told if not years]
print("of unknown distance:", unknown or "none")
