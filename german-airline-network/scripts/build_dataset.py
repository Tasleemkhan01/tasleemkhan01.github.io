"""
Build the German airline network dataset used by the dashboard.

Input : data/raw/airline_routes.json  (Jonty/airline-route-data, scraped from FlightsFrom)
Output: data/processed/network.json   (airports, routes, airline KPIs, overlap, airport shares)
        data/processed/routes_germany.csv

Scope: every scheduled nonstop route that departs a German airport,
for the five carriers that shape the German market.
"""
import csv
import json
import math
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "airline_routes.json"
OUT = ROOT / "data" / "processed"

# Brand -> operating carrier codes included in that brand
AIRLINES = {
    "LH": {"name": "Lufthansa", "codes": {"LH", "VL"}, "model": "Network / hub"},
    "EW": {"name": "Eurowings", "codes": {"EW"}, "model": "Low-cost (LH Group)"},
    "4Y": {"name": "Discover", "codes": {"4Y"}, "model": "Leisure (LH Group)"},
    "DE": {"name": "Condor", "codes": {"DE"}, "model": "Leisure / independent"},
    "FR": {"name": "Ryanair", "codes": {"FR", "RK"}, "model": "Ultra low-cost"},
}
CODE_TO_BRAND = {c: b for b, a in AIRLINES.items() for c in a["codes"]}
LONG_HAUL_KM = 4000
# Secondary airports whose source city name is the nearby big city
CITY_FIX = {"NRN": "Weeze", "HHN": "Hahn", "FKB": "Karlsruhe/Baden-Baden", "FMM": "Memmingen"}


def hhi(shares):
    """Herfindahl-Hirschman index on 0-10,000 scale."""
    return round(sum((s * 100) ** 2 for s in shares))


def main():
    raw = json.loads(RAW.read_text())
    german = {k for k, v in raw.items() if v.get("country_code") == "DE"}

    routes = []            # one row per (origin, dest) departing Germany
    used_airports = set()
    for origin in sorted(german):
        for r in raw[origin]["routes"]:
            dest = r["iata"]
            if dest not in raw:
                continue
            all_codes = {c["iata"] for c in r["carriers"]}
            brands = sorted({CODE_TO_BRAND[c] for c in all_codes if c in CODE_TO_BRAND})
            if not brands:
                continue
            others = sorted(c["name"] for c in r["carriers"] if c["iata"] not in CODE_TO_BRAND)
            routes.append({
                "o": origin, "d": dest, "km": r.get("km") or 0, "min": r.get("min") or 0,
                "brands": brands,
                "n_carriers": len(all_codes),          # all carriers on the route, any airline
                "other_carriers": others,
                "domestic": dest in german,
                "country": raw[dest]["country"],
            })
            used_airports.update([origin, dest])

    airports = {
        k: {
            "name": raw[k]["name"], "city": CITY_FIX.get(k, raw[k]["city_name"]), "country": raw[k]["country"],
            "lat": float(raw[k]["latitude"]), "lon": float(raw[k]["longitude"]),
            "de": k in german,
        }
        for k in sorted(used_airports)
    }

    # ---- KPIs per airline -------------------------------------------------
    kpis = {}
    by_brand = defaultdict(list)
    for r in routes:
        for b in r["brands"]:
            by_brand[b].append(r)

    for b, meta in AIRLINES.items():
        rs = by_brand[b]
        origins = Counter(r["o"] for r in rs)
        total = len(rs)
        top_o, top_n = origins.most_common(1)[0]
        kpis[b] = {
            "name": meta["name"], "model": meta["model"],
            "routes": total,
            "german_airports": len(origins),
            "destinations": len({r["d"] for r in rs if not r["domestic"]}),
            "countries": len({r["country"] for r in rs if not r["domestic"]}),
            "avg_km": round(sum(r["km"] for r in rs) / total),
            "long_haul": sum(r["km"] >= LONG_HAUL_KM for r in rs),
            "domestic": sum(r["domestic"] for r in rs),
            "top_airport": top_o, "top_airport_share": round(top_n / total, 3),
            "base_hhi": hhi([n / total for n in origins.values()]),
            "monopoly": sum(r["n_carriers"] == 1 for r in rs),
            "duopoly": sum(r["n_carriers"] == 2 for r in rs),
            "contested": sum(r["n_carriers"] >= 3 for r in rs),
            "origins": dict(origins.most_common()),
        }

    # ---- Route overlap between brands (shared origin-destination pairs) ---
    sets = {b: {(r["o"], r["d"]) for r in by_brand[b]} for b in AIRLINES}
    overlap = {}
    for a, b in combinations(AIRLINES, 2):
        shared = len(sets[a] & sets[b])
        overlap[f"{a}-{b}"] = {
            "shared": shared,
            "jaccard": round(shared / len(sets[a] | sets[b]), 3) if shared else 0,
        }

    # ---- Airport view: routes per brand at each German airport ------------
    airport_mix = defaultdict(lambda: Counter())
    for r in routes:
        for b in r["brands"]:
            airport_mix[r["o"]][b] += 1
    airport_mix = {k: dict(v) for k, v in sorted(airport_mix.items(), key=lambda kv: -sum(kv[1].values()))}

    # ---- Strategic cuts ---------------------------------------------------
    fr_routes = by_brand["FR"]
    fr_exposed = [r for r in fr_routes if r["n_carriers"] == 1]
    fr_vs_ew = [r for r in fr_routes if "EW" in r["brands"]]
    lh_group = {"LH", "EW", "4Y"}
    group_routes = [r for r in routes if set(r["brands"]) & lh_group]
    group_share = round(len(group_routes) / len(routes), 3)

    insights = {
        "total_routes": len(routes),
        "german_airports": len({r["o"] for r in routes}),
        "lh_group_route_share": group_share,
        "fr_sole_operator_routes": len(fr_exposed),
        "fr_routes_shared_with_ew": len(fr_vs_ew),
        "de_4y_shared": overlap["4Y-DE"]["shared"],
        "de_long_haul": kpis["DE"]["long_haul"],
        "4y_long_haul": kpis["4Y"]["long_haul"],
    }

    OUT.mkdir(parents=True, exist_ok=True)
    out = {
        "meta": {
            "source": "Jonty/airline-route-data (FlightsFrom scrape), github.com/Jonty/airline-route-data",
            "downloaded": "2026-12-18",
            "scope": "Nonstop routes departing German airports, 5 carrier brands",
            "long_haul_km": LONG_HAUL_KM,
        },
        "airlines": {b: {"name": a["name"], "model": a["model"]} for b, a in AIRLINES.items()},
        "airports": airports,
        "routes": [[r["o"], r["d"], r["km"], r["brands"], r["n_carriers"]] for r in routes],
        "kpis": kpis,
        "overlap": overlap,
        "airport_mix": airport_mix,
        "insights": insights,
    }
    (OUT / "network.json").write_text(json.dumps(out, separators=(",", ":")))

    with open(OUT / "routes_germany.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["origin", "destination", "dest_country", "km", "block_min", "brands",
                    "n_carriers_total", "other_carriers", "domestic"])
        for r in routes:
            w.writerow([r["o"], r["d"], r["country"], r["km"], r["min"], "|".join(r["brands"]),
                        r["n_carriers"], "|".join(r["other_carriers"]), r["domestic"]])

    print(json.dumps({"insights": insights, "kpis": {b: {k: v for k, v in k_.items() if k != "origins"} for b, k_ in kpis.items()}, "overlap": overlap}, indent=1))
    print("top airports:", list(airport_mix.items())[:10])


if __name__ == "__main__":
    main()
