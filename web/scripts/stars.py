#!/usr/bin/env python3
"""Make the star chart's catalogue: the stars that the eye can see, and what is said of them.

    npm run stars

It asks the table service of NASA's HEASARC for the Bright Star Catalogue (Hoffleit and Warren,
5th edition) and for the distances that the Hipparcos satellite measured (van Leeuwen, 2007), and
writes src/stars/catalogue.ts: every star of magnitude 5 or brighter, the figures of the
constellations, the stars that have names, and for each age of a visitor the star whose light has
been on its way for as long. The cities that stand for the time zones come from the zone.tab of
this computer and go to src/stars/places.ts.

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

# All 88 constellations: what each is called, and the form in which a star is said to be of it.
LATIN = {
    short: (name.replace("_", " "), of.replace("_", " "))
    for short, name, of in (
        entry.split()
        for entry in """
And Andromeda Andromedae, Ant Antlia Antliae, Aps Apus Apodis, Aqr Aquarius Aquarii,
Aql Aquila Aquilae, Ara Ara Arae, Ari Aries Arietis, Aur Auriga Aurigae, Boo Boötes Boötis,
Cae Caelum Caeli, Cam Camelopardalis Camelopardalis, Cnc Cancer Cancri,
CVn Canes_Venatici Canum_Venaticorum, CMa Canis_Major Canis_Majoris,
CMi Canis_Minor Canis_Minoris, Cap Capricornus Capricorni, Car Carina Carinae,
Cas Cassiopeia Cassiopeiae, Cen Centaurus Centauri, Cep Cepheus Cephei, Cet Cetus Ceti,
Cha Chamaeleon Chamaeleontis, Cir Circinus Circini, Col Columba Columbae,
Com Coma_Berenices Comae_Berenices, CrA Corona_Australis Coronae_Australis,
CrB Corona_Borealis Coronae_Borealis, Crv Corvus Corvi, Crt Crater Crateris, Cru Crux Crucis,
Cyg Cygnus Cygni, Del Delphinus Delphini, Dor Dorado Doradus, Dra Draco Draconis,
Equ Equuleus Equulei, Eri Eridanus Eridani, For Fornax Fornacis, Gem Gemini Geminorum,
Gru Grus Gruis, Her Hercules Herculis, Hor Horologium Horologii, Hya Hydra Hydrae,
Hyi Hydrus Hydri, Ind Indus Indi, Lac Lacerta Lacertae, Leo Leo Leonis,
LMi Leo_Minor Leonis_Minoris, Lep Lepus Leporis, Lib Libra Librae, Lup Lupus Lupi,
Lyn Lynx Lyncis, Lyr Lyra Lyrae, Men Mensa Mensae, Mic Microscopium Microscopii,
Mon Monoceros Monocerotis, Mus Musca Muscae, Nor Norma Normae, Oct Octans Octantis,
Oph Ophiuchus Ophiuchi, Ori Orion Orionis, Pav Pavo Pavonis, Peg Pegasus Pegasi,
Per Perseus Persei, Phe Phoenix Phoenicis, Pic Pictor Pictoris, Psc Pisces Piscium,
PsA Piscis_Austrinus Piscis_Austrini, Pup Puppis Puppis, Pyx Pyxis Pyxidis,
Ret Reticulum Reticuli, Sge Sagitta Sagittae, Sgr Sagittarius Sagittarii, Sco Scorpius Scorpii,
Scl Sculptor Sculptoris, Sct Scutum Scuti, Ser Serpens Serpentis, Sex Sextans Sextantis,
Tau Taurus Tauri, Tel Telescopium Telescopii, Tri Triangulum Trianguli,
TrA Triangulum_Australe Trianguli_Australis, Tuc Tucana Tucanae, UMa Ursa_Major Ursae_Majoris,
UMi Ursa_Minor Ursae_Minoris, Vel Vela Velorum, Vir Virgo Virginis, Vol Volans Volantis,
Vul Vulpecula Vulpeculae
""".split(",")
    )
}

LETTERS = dict(
    zip(
        "Alp Bet Gam Del Eps Zet Eta The Iot Kap Lam Mu Nu Xi Omi Pi Rho Sig Tau Ups Phi Chi Psi Ome".split(),
        "αβγδεζηθικλμνξοπρστυφχψω",
    )
)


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
new = ask("SELECT hip_number, parallax, parallax_error FROM hipnewcat WHERE hip_mag < 7.2")
parallaxes = {int(r["hip_number"]): (float(r["parallax"]), float(r["parallax_error"])) for r in new}
by_hd = {}
for row in old:
    digits = re.sub(r"\D", "", str(row["hd_id"]))
    if digits:
        by_hd.setdefault(int(digits), int(row["hip_number"]))


def distance(row):
    """Light-years, and how sure they are."""
    number = by_hd.get(int(re.sub(r"\D", "", str(row["hd"])) or 0))
    if not number:
        # The two parts of a double star may go by each other's number.
        far = np.hypot((old["ra"] - row["ra"]) * math.cos(math.radians(row["dec"])), old["dec"] - row["dec"])
        near = int(np.argmin(far))
        number = int(old["hip_number"][near]) if far[near] < 0.02 else 0
    parallax, error = parallaxes.get(number, (0, 0))
    return (3261.564 / parallax, error / parallax) if parallax > 0 else (None, None)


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
    figures.append((LATIN[short][0], lines))

names = {}
for entry in re.sub(r"\s+", " ", NAMES).strip().split(", "):
    letter, constellation, name = re.match(r"^(\w+(?: \d)?) (\w{3}) (.+)$", entry).groups()
    names[find(letter.replace(" ", ""), constellation)] = name

# The stars for the ages of visitors: for each half year the brightest whose light has been under way
# for that long, one for those who live in the north and one for the south. Those with a name of their
# own go before the rest, and those with only a number in the catalogue come last.
def rank(place):
    named = 1.2 if place in names else 0 if marks(str(stars[place]["alt_name"])) else -1.6
    return float(stars[place]["vmag"]) - named


def for_ages(risen):
    ages = {}
    for place, row in enumerate(stars):
        years, doubt = distance(row)
        if risen(declination[place]) and years and 4 <= years <= 111 and doubt * years < 1.6:
            half = round(years * 2)
            if half not in ages or rank(place) < rank(ages[half][0]):
                ages[half] = (place, round(years, 1))
    # Where the neighbours are close enough, one is as good as two.
    ages = [ages[half] for half in sorted(ages)]
    return {
        pair
        for before, pair, after in zip([(0, 0), *ages], ages, [*ages[1:], (0, 999)])
        if rank(pair[0]) < 4.2 or after[1] - before[1] > 1.1
    }


northern = for_ages(lambda height: height > -25)
southern = for_ages(lambda height: height < 25)
ages = sorted(northern | southern, key=lambda pair: pair[1])

# All that the chart shows: the bright ones, and any fainter one that is spoken of.
kept = [p for p, row in enumerate(stars) if row["vmag"] <= FAINTEST]
kept += sorted(({p for p, _ in ages} | used | set(names)) - set(kept))
order = {place: position for position, place in enumerate(kept)}
packed = bytearray()
for place in kept:
    row = stars[place]
    colour = float(row["bv_color"]) if not np.ma.is_masked(row["bv_color"]) else 0.4
    packed += int(round(right[place] / 360 * 65536) % 65536).to_bytes(2, "big")
    packed += int(round((declination[place] + 90) / 180 * 65535)).to_bytes(2, "big")
    packed.append(int(round((float(row["vmag"]) + 1.5) * 20)))
    packed.append(int(np.clip(round((colour + 0.4) * 100), 0, 255)))


def title(place):
    """What a star without a name is called: 'π3 Orionis', '61 Virginis'."""
    if not marks(str(stars[place]["alt_name"])):
        return f"HR {stars[place]['hr']}"
    number, letter, constellation = marks(str(stars[place]["alt_name"]))
    plain, part = letter.rstrip("0123456789"), letter[len(letter.rstrip("0123456789")) :]
    raised = str.maketrans("123456789", "¹²³⁴⁵⁶⁷⁸⁹")
    first = LETTERS[plain] + part.translate(raised) if plain else number
    return f"{first} {LATIN[constellation][1]}"


told = []
for place, name in sorted(names.items()):
    years, _ = distance(stars[place])
    told.append([order[place], name, float(f"{years:.3g}") if years else 0])
youngest = [[order[place], names.get(place) or title(place), years] for place, years in ages]
home = places.get_constellation(short_name=True)
homes = {
    order[place]: LATIN[(marks(str(stars[place]["alt_name"])) or [str(home[place])])[-1]][0]
    for place in sorted(set(names) | {p for p, _ in ages})
}

text = f"""// Generated by `npm run stars` (scripts/stars.py); do not edit.
/** {len(kept)} stars, the brightest first, six bytes each: right ascension, declination, magnitude and colour. */
export const packed =
  '{base64.b64encode(bytes(packed)).decode()}';
/** The constellations, each with the chains of stars that draw it. */
export const figures: readonly (readonly [string, string])[] = {json.dumps([[name, " ".join("-".join(format(order[s], "x") for s in line) for line in lines)] for name, lines in figures], ensure_ascii=False)};
/** The stars that have names: which, its name, and how many light-years away it is. */
export const named: readonly (readonly [number, string, number])[] = {json.dumps(told, ensure_ascii=False)};
/** For the ages of visitors: a star whose light has been on its way for about as many years. */
export const byAge: readonly (readonly [number, string, number])[] = {json.dumps(youngest, ensure_ascii=False)};
/** The constellation that each of those stars is in. */
export const homes: Readonly<Record<number, string>> = {json.dumps(homes, ensure_ascii=False)};
"""
(ROOT / "src/stars").mkdir(exist_ok=True)
(ROOT / "src/stars/catalogue.ts").write_text(text, encoding="utf-8")

# The city that names each time zone, and where it is, in whole degrees: north and east.
cities = {}
for line in Path("/usr/share/zoneinfo/zone.tab").read_text("utf-8").splitlines():
    if line.startswith("#"):
        continue
    _, where, zone, *_ = line.split("\t")
    parts = re.match(r"([+-])(\d{2})(\d{2})(?:\d{2})?([+-])(\d{3})(\d{2})", where).groups()
    north = (int(parts[1]) + int(parts[2]) / 60) * (-1 if parts[0] == "-" else 1)
    east = (int(parts[4]) + int(parts[5]) / 60) * (-1 if parts[3] == "-" else 1)
    cities[zone] = (round(north), round(east))
# Browsers still know some of them by an older name.
OLDER = """Asia/Kolkata Calcutta,Asia/Kathmandu Katmandu,Asia/Yangon Rangoon,Asia/Ho_Chi_Minh Saigon,
Europe/Kyiv Kiev,Atlantic/Faroe Faeroe,Africa/Asmara Asmera,America/Nuuk Godthab,
America/Atikokan Coral_Harbour,America/Indiana/Indianapolis Indianapolis,
America/Kentucky/Louisville Louisville,America/Argentina/Buenos_Aires Buenos_Aires,
America/Argentina/Catamarca Catamarca,America/Argentina/Cordoba Cordoba,
America/Argentina/Jujuy Jujuy,America/Argentina/Mendoza Mendoza,Pacific/Kanton Enderbury,
Pacific/Pohnpei Ponape,Pacific/Chuuk Truk"""
older = dict(pair.split() for pair in OLDER.replace("\n", "").split(","))
regions = {}
for zone, (north, east) in sorted(cities.items()):
    region, city = zone.split("/", 1)
    known = f"{city}={older[zone]}" if zone in older else city
    regions.setdefault(region, []).append(f"{known} {north} {east}")
(ROOT / "src/stars/places.ts").write_text(
    "// Generated by `npm run stars` (scripts/stars.py); do not edit.\n"
    "/** The cities that name the time zones, with their latitudes and longitudes. */\n"
    "export const regions: Readonly<Record<string, string>> = "
    + json.dumps({region: ",".join(cities) for region, cities in regions.items()})
    + ";\n",
    encoding="utf-8",
)
subprocess.run(
    ["npx", "prettier", "--write", "src/stars/catalogue.ts", "src/stars/places.ts"], cwd=ROOT, check=True
)
print(f"{len(kept)} stars, {len(figures)} figures, {len(told)} names, {len(youngest)} for ages, {len(cities)} cities")
for name, half in (("north", northern), ("south", southern)):
    years = sorted(years for _, years in half)
    gaps = [(a, b) for a, b in zip(years, years[1:]) if b - a > 1.2]
    print(f"{name}: {len(half)} for ages, with gaps between {gaps}")
unknown = [name for _, name, years in told if not years]
print("of unknown distance:", unknown or "none")
