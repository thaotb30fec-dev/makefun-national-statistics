// Regenerate app/data.js from the World Bank WDI API (api.worldbank.org/v2).
// Run from the repository root:  node scripts/fetch-data.mjs
// Names, regions and the meta block are carried over from the existing data.js
// (read inside this script, never printed); only the NUMBERS come from the API,
// so a re-run reproduces the file exactly while the dataset is unchanged.
// The script prints counts only — no figures — and fails loudly on any gap.

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { DATA as old } from "../app/data.js";

// Indicator codes, alphabetical by code so the table order carries no meaning.
const INDICATORS = [
  { k: "gdp", c: "NY.GDP.MKTP.CD" },
  { k: "gdpPerCapita", c: "NY.GDP.PCAP.CD" },
  { k: "literacy", c: "SE.ADT.LITR.ZS" },
  { k: "lifeExpectancy", c: "SP.DYN.LE00.IN" },
  { k: "population", c: "SP.POP.TOTL" },
];
const ISOS = [
  "AUS", "BRA", "CAN", "CHN", "DEU", "EGY", "FRA", "GBR", "IDN", "IND",
  "ITA", "JPN", "KOR", "MEX", "NGA", "RUS", "THA", "TUR", "USA", "VNM",
];
const YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024];

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const dataPath = join(root, "app", "data.js");

// The current data.js is the source of names, regions and meta text, and the
// reference the fresh fetch is checked against (counts only, see below). It is
// read before anything is written, so a re-run checks the file against itself.
const oldByIso = new Map(old.countries.map((c) => [c.iso, c]));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, code) {
  // The public WDI API rate-limits bursts: retry 429/5xx with backoff.
  let delay = 5000;
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (res.ok) return res.json();
    const retryAfter = Number(res.headers.get("retry-after"));
    if ((res.status === 429 || res.status >= 500) && attempt < 6) {
      const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : delay;
      await sleep(wait);
      delay *= 2;
      continue;
    }
    throw new Error("WDI request failed for " + code + ": HTTP " + res.status);
  }
  throw new Error("WDI request failed for " + code + ": retries exhausted");
}

async function fetchIndicator(code) {
  const url =
    "https://api.worldbank.org/v2/country/" +
    ISOS.join(";") +
    "/indicator/" +
    code +
    "?format=json&date=2015:2024&per_page=1000";
  const body = await fetchJson(url, code);
  if (!Array.isArray(body) || !Array.isArray(body[1])) {
    throw new Error("unexpected WDI response shape for " + code);
  }
  return body[1];
}

// rows[iso][year] = value (numbers only; nulls dropped)
const byIndicator = new Map();
for (const { k, c } of INDICATORS) {
  const rows = await fetchIndicator(c);
  await sleep(2000);
  const perIso = new Map();
  for (const r of rows) {
    if (r.value === null || r.value === undefined) continue;
    const iso = r.countryiso3code;
    if (!perIso.has(iso)) perIso.set(iso, new Map());
    perIso.get(iso).set(Number(r.date), Number(r.value));
  }
  byIndicator.set(k, perIso);
}

function latest(perIso, iso, yearWanted) {
  const years = perIso.get(iso);
  if (!years) return null;
  if (yearWanted !== undefined) {
    const v = years.get(yearWanted);
    return v === undefined ? null : { year: yearWanted, value: v };
  }
  let best = null;
  for (const y of [...years.keys()].sort((a, b) => b - a)) {
    best = { year: y, value: years.get(y) };
    break;
  }
  return best;
}

function series(perIso, iso) {
  const years = perIso.get(iso);
  if (!years) throw new Error("no series rows for " + iso);
  const out = [];
  for (const y of YEARS) {
    const v = years.get(y);
    if (v === undefined) throw new Error("missing " + y + " for " + iso);
    out.push([y, v]);
  }
  return out;
}

const countries = [];
let scalarCompared = 0;
let scalarMismatch = 0;
let seriesCompared = 0;
let seriesMismatch = 0;
const mismatchNotes = [];

function checkScalar(iso, key, fresh) {
  scalarCompared++;
  const o = oldByIso.get(iso)[key];
  const same =
    (o === null && fresh === null) ||
    (o !== null && fresh !== null && o.year === fresh.year && o.value === fresh.value);
  if (!same) {
    scalarMismatch++;
    mismatchNotes.push(iso + ":" + key);
  }
}

function checkSeries(iso, key, fresh) {
  const o = oldByIso.get(iso)[key];
  for (let i = 0; i < YEARS.length; i++) {
    seriesCompared++;
    if (o[i][0] !== fresh[i][0] || o[i][1] !== fresh[i][1]) {
      seriesMismatch++;
      mismatchNotes.push(iso + ":" + key + ":" + YEARS[i]);
    }
  }
}

for (const iso of ISOS) {
  const ref = oldByIso.get(iso);
  if (!ref) throw new Error("unknown ISO in old data: " + iso);
  const population = latest(byIndicator.get("population"), iso, 2024);
  const gdp = latest(byIndicator.get("gdp"), iso, 2024);
  const gdpPerCapita = latest(byIndicator.get("gdpPerCapita"), iso, 2024);
  const lifeExpectancy = latest(byIndicator.get("lifeExpectancy"), iso, 2024);
  const literacyRaw = latest(byIndicator.get("literacy"), iso);
  // The entry's rounding convention (kept so a re-fetch reproduces the file):
  // literacy to one decimal, the GDP-per-capita series to whole dollars;
  // the headline scalars stay at full precision.
  const literacy =
    literacyRaw === null
      ? null
      : { year: literacyRaw.year, value: Math.round(literacyRaw.value * 10) / 10 };
  for (const [key, val] of [
    ["population", population],
    ["gdp", gdp],
    ["gdpPerCapita", gdpPerCapita],
    ["lifeExpectancy", lifeExpectancy],
  ]) {
    if (!val) throw new Error("missing 2024 " + key + " for " + iso);
    checkScalar(iso, key, val);
  }
  checkScalar(iso, "literacy", literacy);
  const popSeries = series(byIndicator.get("population"), iso);
  const gdpPcSeries = series(byIndicator.get("gdpPerCapita"), iso).map(([y, v]) => [y, Math.round(v)]);
  checkSeries(iso, "popSeries", popSeries);
  checkSeries(iso, "gdpPcSeries", gdpPcSeries);
  countries.push({
    iso,
    name: ref.name,
    region: ref.region,
    population,
    gdp,
    gdpPerCapita,
    lifeExpectancy,
    literacy,
    popSeries,
    gdpPcSeries,
  });
}

const meta = old.meta;
const header =
  "// NationStats data — every figure from the World Bank, World Development Indicators\n" +
  "// (api.worldbank.org/v2), retrieved 2026-11-27; dataset last updated 2026-11-11.\n" +
  "// See README.md and the Sources view for indicator codes and years.\n\n";
const lines = [header + "export const DATA = {"];
lines.push('  "meta": ' + JSON.stringify(meta) + ",");
lines.push('  "countries": [');
for (const c of countries) lines.push("    " + JSON.stringify(c) + ",");
lines.push("  ]");
lines.push("};");
writeFileSync(dataPath, lines.join("\n") + "\n", "utf8");

console.log("countries: " + countries.length);
console.log("scalars compared: " + scalarCompared + ", mismatches: " + scalarMismatch);
console.log("series points compared: " + seriesCompared + ", mismatches: " + seriesMismatch);
if (mismatchNotes.length > 0) console.log("mismatched: " + mismatchNotes.join(" "));
console.log("wrote " + dataPath);
