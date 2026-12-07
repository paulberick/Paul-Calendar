#!/usr/bin/env python3
"""Build public/data/cities.tsv from GeoNames dumps (CC BY 4.0).

Download into a working folder first:
  https://download.geonames.org/export/dump/cities5000.zip  (unzip)
  https://download.geonames.org/export/dump/admin1CodesASCII.txt
  https://download.geonames.org/export/dump/countryInfo.txt
Then: python3 tools/build-cities.py <folder> public/data/cities.tsv

Output (UTF-8, tab-separated, biggest cities first):
  line 1: "#tz" then IANA zones;  line 2: "#cc" then CODE=Country pairs
  rows:   name  alt_ascii  admin1  cc  lat  lon  tzIndex  [admin1 abbreviation, e.g. OH]
"""
import sys
from pathlib import Path

src, out = Path(sys.argv[1]), Path(sys.argv[2])
admin = {}
for line in (src / "admin1CodesASCII.txt").read_text(encoding="utf-8").splitlines():
    p = line.split("\t")
    if len(p) >= 2:
        admin[p[0]] = p[1]
countries = {}
for line in (src / "countryInfo.txt").read_text(encoding="utf-8").splitlines():
    if line.startswith("#") or not line.strip():
        continue
    p = line.split("\t")
    countries[p[0]] = p[4]

rows = []
for line in (src / "cities5000.txt").read_text(encoding="utf-8").splitlines():
    p = line.split("\t")
    name, ascii_name, lat, lon, cc, a1, pop, tz = p[1], p[2], p[4], p[5], p[8], p[10], p[14], p[17]
    if not tz:
        continue
    rows.append((int(pop or 0), name, ascii_name if ascii_name != name else "",
                 admin.get(f"{cc}.{a1}", ""), cc,
                 f"{float(lat):.3f}", f"{float(lon):.3f}", tz,
                 a1 if a1.isalpha() else ""))
rows.sort(key=lambda r: -r[0])
zones = sorted({r[7] for r in rows})
zi = {z: i for i, z in enumerate(zones)}
used_cc = sorted({r[4] for r in rows})
with out.open("w", encoding="utf-8") as f:
    f.write("#tz\t" + "\t".join(zones) + "\n")
    f.write("#cc\t" + "\t".join(f"{c}={countries.get(c, c)}" for c in used_cc) + "\n")
    for r in rows:
        cols = [r[1], r[2], r[3], r[4], r[5], r[6], str(zi[r[7]])]
        if r[8]:
            cols.append(r[8])
        f.write("\t".join(cols) + "\n")
print(len(rows), "cities,", len(zones), "zones ->", out)
