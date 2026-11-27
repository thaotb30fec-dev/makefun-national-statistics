# NationStats — Country Statistics Explorer

[![make.fun](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539)
[![rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/thaotb30fec-dev/makefun-national-statistics/rank.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539)
[![reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/thaotb30fec-dev/makefun-national-statistics/reward.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539)


An entry for the make.fun bounty **“Make the best national statistics site”**
(`best-national-statistics-site-20261126-0539`).

## What it is

A fully offline, original statistics site for 20 countries. No network, no
CDN, no libraries — charts are drawn on canvas in code, styles are plain CSS.

- **Overview** — headline totals (5.10B people, $86.41T combined GDP, 2024),
  top-5 population and GDP-per-capita bar charts, a GDP-share donut, and
  leaders (largest population, largest economy, longest life, highest
  literacy reported, lowest GDP per capita).
- **Countries** — searchable, filterable (region) and sortable rankings
  table for all 20 countries; click a row for the detail page.
- **Country detail** — stat cards with ranks among the 20, population and
  GDP-per-capita trend charts for 2015–2024, and an indicator table.
- **Compare** — side-by-side comparison of two or three countries, with the
  highest value in each row highlighted, plus bar charts.
- **Sources** — every indicator, its World Bank code, unit and year.

## The data — all real, none invented

Every figure comes from the **World Bank, World Development Indicators**,
fetched from the public API (`api.worldbank.org/v2`) on 27 November 2026
(the dataset was last updated by the World Bank on 11 November 2026).

| Indicator | World Bank code | Year |
|---|---|---|
| Population, total | `SP.POP.TOTL` | 2024 |
| GDP (current US$) | `NY.GDP.MKTP.CD` | 2024 |
| GDP per capita (current US$) | `NY.GDP.PCAP.CD` | 2024 |
| Life expectancy at birth, total | `SP.DYN.LE00.IN` | 2024 |
| Literacy rate, adult total (% ages 15+) | `SE.ADT.LITR.ZS` | latest available per country (2019–2024) |

Honest gap: the World Bank does not publish an adult literacy rate for
high-income countries (Australia, Canada, France, Germany, Japan, South
Korea, United Kingdom, United States), so those cells read “not reported”
instead of a guessed number. Trend series (2015–2024) come from the same
indicators. The 20 countries hold 5.10 billion people (62% of the world)
and $86.41 trillion of GDP (2024).

## Run it locally

```sh
node serve.ts
# open http://localhost:8080
```

## How the entry works

`main.ts` (Node 22, standard library only) copies `app/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-frontend.ts` (unchanged from the kit).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Submission steps (for the parent)

1. Create a **public** GitHub repo (e.g. `makefun-national-statistics`) and
   push these files to `main` via the browser-upload route. Upload
   `.makefun/owner.json` via **“Add file > Upload files”**, never the web
   editor (the editor appends a newline → 58 bytes, breaking the exact
   57-byte claim file).
2. Build the transcript bundle with the kit CLI (bundle is REQUIRED for
   this bounty; the kit is at `~/workspace/makefun-ns-kit/`).
3. Submit on https://make.fun/bounty/best-national-statistics-site-20261126-0539
   with the pushed commit SHA + the bundle. The submit needs the wallet
   signature — same blocker as the other entries.
4. Deadline: **2026-11-29 12:39 +07** (2026-11-29T05:39:00Z). Prize: $50,
   10 paid places × $5 each.

## License

MIT — see `LICENSE`.
