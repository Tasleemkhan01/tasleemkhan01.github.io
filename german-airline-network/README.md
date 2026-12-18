# German Airline Network Dashboard

**Who controls the routes out of Germany?** This project maps every nonstop route that departs a German airport for the five brands that shape the market (Lufthansa, Eurowings, Discover, Condor and Ryanair), then measures scale, reach, hub concentration, competition and head-to-head overlap.

**Live dashboard:** https://tasleemkhan01.github.io/veezoo-airline-analytics-portfolio/german-airline-network/

![Dashboard screenshot](docs/screenshot.png)

## Key findings

| | |
|---|---|
| **1,105** | nonstop routes from 24 German airports across the five brands |
| **75%** | of those routes are flown by a Lufthansa Group brand (Lufthansa, Eurowings or Discover) |
| **68%** | of Ryanair's German routes have no other carrier |
| **50** | routes where Discover and Condor fly head to head, the largest overlap of any pair |

1. **Brand segmentation works.** Lufthansa and Eurowings share only 7 routes; Eurowings and Discover share 1. The Group splits the market by brand instead of competing with itself.
2. **Condor is squeezed at Frankfurt.** Only 19% of Condor's routes are uncontested, the lowest of the five. Its biggest rival is Discover, Lufthansa's leisure airline launched in 2021.
3. **Ryanair lives off secondary airports.** It shares zero routes with Lufthansa or Discover. Its top German bases are Weeze, Berlin, Memmingen and Karlsruhe/Baden-Baden. Its only real rival is Eurowings (44 shared routes).
4. **Berlin is up for grabs.** Ryanair flies 48 routes from BER in this data, 13 of them with no other carrier. With Ryanair halving its Berlin capacity in winter 2026/27, those routes are an opening for Eurowings, easyJet or Condor.

## Metrics

| Metric | Definition |
|---|---|
| Routes | Directed nonstop origin–destination pairs departing a German airport |
| Long-haul | Great-circle distance ≥ 4,000 km |
| Share at main airport | Routes from the airline's busiest German airport ÷ all its German routes |
| Base HHI | Herfindahl–Hirschman index of the airline's routes across German airports (0–10,000) |
| Only carrier / two / three+ | Number of airlines (any airline, not just the five) operating the same nonstop route |
| Overlap | Routes both brands operate from the same German airport (also Jaccard similarity) |

## Project structure

```
german-airline-network/
├── index.html                # D3 dashboard (map, scorecards, competition, explorer)
├── countries-110m.json       # Natural Earth basemap (world-atlas)
├── data/
│   ├── network.json          # copy the dashboard loads
│   ├── raw/                  # airline_routes.json (downloaded, not committed)
│   └── processed/
│       ├── network.json      # everything the dashboard needs
│       └── routes_germany.csv
└── scripts/
    ├── download_data.sh
    └── build_dataset.py      # cleaning, brand mapping, KPIs, overlap, airport mix
```

## Run it

```bash
bash scripts/download_data.sh          # fetch the raw route data
python3 scripts/build_dataset.py       # build data/processed/*
cp data/processed/network.json data/
python3 -m http.server 8000           # open http://localhost:8000
```

No dependencies beyond the Python standard library. The dashboard uses D3 v7 and topojson-client from a CDN.

## Data and limitations

- Routes: [Jonty/airline-route-data](https://github.com/Jonty/airline-route-data) (scraped from FlightsFrom), downloaded 18 Dec 2026.
- Brand mapping: Lufthansa = LH + Lufthansa City Airlines (VL); Ryanair = FR + Ryanair UK (RK).
- The data lists routes, not frequencies or seats, so a daily route and a weekly seasonal route count the same. A natural next step is weighting by seats with OAG or Cirium schedule data.
- Very recent schedule changes (such as Ryanair's winter 2026/27 Berlin cuts) may not yet be reflected.

## Next steps

- Weight routes by weekly seats and frequencies
- Add easyJet, TUI fly and SunExpress
- Track changes season over season to show who enters and exits each route
- Score unserved city pairs by catchment population and O&D demand (route opportunity model)

---
Built by Taslim · M.Sc. Web & Data Science, Universität Koblenz
