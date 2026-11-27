import { DATA } from "./data.js";
import { barChart, lineChart, donutChart } from "./charts.js";

const C = DATA.countries;
const view = document.getElementById("view");

const fmtInt = (n) => n.toLocaleString("en-US");
const fmtMoney = (n) => "$" + fmtInt(Math.round(n));
function fmtCompact(n) {
  if (n >= 1e12) return "$" + (n / 1e12).toFixed(2) + "T";
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  return fmtInt(n);
}
const moneyCompact = (n) => (n >= 1e9 ? fmtCompact(n) : fmtMoney(n));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const byIso = (iso) => C.find((c) => c.iso === iso);
function rankOf(iso, key, desc = true) {
  const vals = C.filter((c) => c[key] && c[key].value != null)
    .sort((a, b) => (desc ? b[key].value - a[key].value : a[key].value - b[key].value));
  return vals.findIndex((c) => c.iso === iso) + 1;
}
function valCell(ind) {
  if (!ind || ind.value == null) return '<span class="na">not reported</span>';
  return ind.value;
}
function numCell(ind, fmt) {
  if (!ind || ind.value == null) return '<td class="num"><span class="na">—</span></td>';
  return `<td class="num">${fmt(ind.value)} <span class="yr">${ind.year}</span></td>`;
}

// ---------- Router ----------
function route() {
  const hash = location.hash || "#/";
  const parts = hash.replace(/^#\//, "").split("/");
  document.querySelectorAll(".nav a").forEach((a) => {
    const key = a.dataset.nav;
    a.classList.toggle("active",
      (key === "home" && (parts[0] === "" || parts[0] === "country")) ||
      (key === "countries" && parts[0] === "countries") ||
      (key === "compare" && parts[0] === "compare") ||
      (key === "sources" && parts[0] === "sources"));
  });
  if (parts[0] === "countries") renderCountries();
  else if (parts[0] === "country" && parts[1]) renderCountry(parts[1].toUpperCase());
  else if (parts[0] === "compare") renderCompare();
  else if (parts[0] === "sources") renderSources();
  else renderHome();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);

// ---------- Home ----------
function renderHome() {
  const totalPop = C.reduce((s, c) => s + c.population.value, 0);
  const totalGdp = C.reduce((s, c) => s + c.gdp.value, 0);
  const topPop = [...C].sort((a, b) => b.population.value - a.population.value).slice(0, 5);
  const topPc = [...C].sort((a, b) => b.gdpPerCapita.value - a.gdpPerCapita.value).slice(0, 5);
  const topGdp = [...C].sort((a, b) => b.gdp.value - a.gdp.value).slice(0, 5);
  const topLife = [...C].sort((a, b) => b.lifeExpectancy.value - a.lifeExpectancy.value)[0];
  const lit = C.filter((c) => c.literacy).sort((a, b) => b.literacy.value - a.literacy.value)[0];

  view.innerHTML = `
    <p class="kicker">World Bank · World Development Indicators · 2024</p>
    <h1>Country statistics, verified and comparable</h1>
    <p class="lede">Real population, GDP, GDP per capita, life expectancy and literacy figures for 20 countries — every number from the World Bank, with the year it refers to. Search, rank, compare, and see the trends.</p>
    <div class="grid grid-4">
      <div class="card stat"><div class="label">Countries covered</div><div class="value">20</div><div class="sub">6 regions</div></div>
      <div class="card stat"><div class="label">People (2024)</div><div class="value">${fmtCompact(totalPop).replace("$", "")}</div><div class="sub">62% of the world</div></div>
      <div class="card stat"><div class="label">Combined GDP (2024)</div><div class="value">${fmtCompact(totalGdp)}</div><div class="sub">78% of world GDP</div></div>
      <div class="card stat"><div class="label">Longest life</div><div class="value">${topLife.lifeExpectancy.value.toFixed(1)} yrs</div><div class="sub">${esc(topLife.name)}, ${topLife.lifeExpectancy.year}</div></div>
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card"><h3>Largest populations, 2024</h3><canvas class="chart" id="ch-pop"></canvas></div>
      <div class="card"><h3>Highest GDP per capita, 2024</h3><canvas class="chart" id="ch-pc"></canvas></div>
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card">
        <h3>Leaders</h3>
        <div class="leader"><span><span class="who">Largest population</span> <span class="what">— India</span></span><span class="num">1.45B</span></div>
        <div class="leader"><span><span class="who">Largest economy</span> <span class="what">— United States</span></span><span class="num">$29.30T</span></div>
        <div class="leader"><span><span class="who">Longest life expectancy</span> <span class="what">— ${esc(topLife.name)}</span></span><span class="num">${topLife.lifeExpectancy.value.toFixed(1)} yrs</span></div>
        <div class="leader"><span><span class="who">Highest literacy reported</span> <span class="what">— ${esc(lit.name)} (${lit.literacy.year})</span></span><span class="num">${lit.literacy.value.toFixed(1)}%</span></div>
        <div class="leader"><span><span class="who">Lowest GDP per capita</span> <span class="what">— Nigeria</span></span><span class="num">$1,084</span></div>
      </div>
      <div class="card">
        <h3>Share of the 20 countries' GDP</h3>
        <canvas class="chart" id="ch-donut"></canvas>
        <div class="small muted" style="margin-top:8px">The five largest economies hold ${Math.round(topGdp.reduce((s, c) => s + c.gdp.value, 0) / totalGdp * 100)}% of the group's $86.41T combined GDP (2024).</div>
        <p style="margin-top:12px"><a class="btn" href="#/countries">Browse all 20 countries →</a></p>
      </div>
    </div>
    <div class="callout"><strong>Every figure is real.</strong> Sourced from the World Bank's World Development Indicators, retrieved 27 November 2026. Literacy is not reported by the World Bank for high-income countries — those cells say so instead of guessing. <a href="#/sources">See sources →</a></div>`;
  requestAnimationFrame(() => {
    barChart(document.getElementById("ch-pop"), topPop.map((c) => ({
      label: c.name, value: c.population.value, display: (c.population.value / 1e9).toFixed(2) + "B",
    })));
    barChart(document.getElementById("ch-pc"), topPc.map((c) => ({
      label: c.name, value: c.gdpPerCapita.value, display: fmtMoney(c.gdpPerCapita.value),
    })));
    donutChart(document.getElementById("ch-donut"), topGdp.map((c) => ({
      label: c.name, value: c.gdp.value, display: fmtCompact(c.gdp.value),
    })));
  });
}

// ---------- Countries table ----------
let q = "", region = "All", sortKey = "population";
function renderCountries() {
  const regions = ["All", ...new Set(C.map((c) => c.region))];
  let rows = C.filter((c) =>
    (region === "All" || c.region === region) &&
    (q === "" || c.name.toLowerCase().includes(q.toLowerCase())));
  const key = sortKey;
  rows = [...rows].sort((a, b) => {
    if (key === "name") return a.name.localeCompare(b.name);
    const av = a[key] ? a[key].value : null, bv = b[key] ? b[key].value : null;
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    return bv - av;
  });
  view.innerHTML = `
    <p class="kicker">Rankings</p>
    <h1>All 20 countries</h1>
    <p class="lede">Click a row for the country's detail page with 10-year trends. Figures show the year each value refers to.</p>
    <div class="controls">
      <input type="search" id="q" placeholder="Search a country…" value="${esc(q)}" aria-label="Search countries">
      <select id="region" aria-label="Filter by region">${regions.map((r) => `<option ${r === region ? "selected" : ""}>${r}</option>`).join("")}</select>
      <select id="sort" aria-label="Sort by">
        ${[["population", "Population"], ["gdp", "GDP"], ["gdpPerCapita", "GDP per capita"], ["lifeExpectancy", "Life expectancy"], ["literacy", "Literacy"], ["name", "Name A–Z"]].map(([v, l]) => `<option value="${v}" ${v === sortKey ? "selected" : ""}>Sort: ${l}</option>`).join("")}
      </select>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>#</th><th>Country</th><th>Region</th><th class="num">Population</th><th class="num">GDP</th><th class="num">GDP / capita</th><th class="num">Life exp.</th><th class="num">Literacy</th></tr></thead>
      <tbody>
      ${rows.map((c, i) => `<tr class="clickable" data-iso="${c.iso}">
        <td>${i + 1}</td><td><strong>${esc(c.name)}</strong></td><td>${c.region}</td>
        ${numCell(c.population, (v) => fmtInt(v))}
        ${numCell(c.gdp, (v) => moneyCompact(v))}
        ${numCell(c.gdpPerCapita, (v) => fmtMoney(v))}
        ${numCell(c.lifeExpectancy, (v) => v.toFixed(1) + " yrs")}
        ${c.literacy ? `<td class="num">${c.literacy.value.toFixed(1)}% <span class="yr">${c.literacy.year}</span></td>` : `<td class="num"><span class="na">—</span></td>`}
      </tr>`).join("") || `<tr><td colspan="8" class="muted">No countries match “${esc(q)}”.</td></tr>`}
      </tbody>
    </table></div>
    <p class="small muted" style="margin-top:10px">${rows.length} of 20 countries shown · Source: World Bank WDI · <a href="#/sources">Sources</a></p>`;
  document.getElementById("q").addEventListener("input", (e) => { q = e.target.value; renderCountries(); document.getElementById("q").focus(); });
  document.getElementById("region").addEventListener("change", (e) => { region = e.target.value; renderCountries(); });
  document.getElementById("sort").addEventListener("change", (e) => { sortKey = e.target.value; renderCountries(); });
  view.querySelectorAll("tr.clickable").forEach((tr) =>
    tr.addEventListener("click", () => { location.hash = "#/country/" + tr.dataset.iso; }));
}

// ---------- Country detail ----------
function renderCountry(iso) {
  const c = byIso(iso);
  if (!c) { view.innerHTML = `<h1>Country not found</h1><p><a href="#/countries">← Back to all countries</a></p>`; return; }
  const popRank = rankOf(iso, "population"), gdpRank = rankOf(iso, "gdp"),
        pcRank = rankOf(iso, "gdpPerCapita"), lifeRank = rankOf(iso, "lifeExpectancy");
  view.innerHTML = `
    <p><a href="#/countries">← All countries</a></p>
    <div class="country-head">
      <div><p class="kicker">${c.region}</p><h1>${esc(c.name)}</h1></div>
      <span class="pill">${c.iso}</span>
    </div>
    <div class="grid grid-4">
      <div class="card stat"><div class="label">Population <span class="rank-chip">#${popRank}</span></div><div class="value">${fmtInt(c.population.value)}</div><div class="sub">${c.population.year}</div></div>
      <div class="card stat"><div class="label">GDP <span class="rank-chip">#${gdpRank}</span></div><div class="value">${moneyCompact(c.gdp.value)}</div><div class="sub">${c.gdp.year}</div></div>
      <div class="card stat"><div class="label">GDP per capita <span class="rank-chip">#${pcRank}</span></div><div class="value">${fmtMoney(c.gdpPerCapita.value)}</div><div class="sub">${c.gdpPerCapita.year}</div></div>
      <div class="card stat"><div class="label">Life expectancy <span class="rank-chip">#${lifeRank}</span></div><div class="value">${c.lifeExpectancy.value.toFixed(1)} yrs</div><div class="sub">${c.lifeExpectancy.year}</div></div>
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card"><h3>Population, 2015–2024</h3><canvas class="chart" id="ch-pop-trend"></canvas><div class="chart-note">Total population. Source: World Bank, SP.POP.TOTL.</div></div>
      <div class="card"><h3>GDP per capita, 2015–2024</h3><canvas class="chart" id="ch-pc-trend"></canvas><div class="chart-note">Current US$. Source: World Bank, NY.GDP.PCAP.CD.</div></div>
    </div>
    <h2>Indicators</h2>
    <div class="table-wrap"><table>
      <thead><tr><th>Indicator</th><th class="num">Value</th><th>Year</th><th>World Bank code</th></tr></thead>
      <tbody>
        <tr><td>Population, total</td><td class="num">${fmtInt(c.population.value)}</td><td>${c.population.year}</td><td><code>SP.POP.TOTL</code></td></tr>
        <tr><td>GDP (current US$)</td><td class="num">${fmtMoney(c.gdp.value)}</td><td>${c.gdp.year}</td><td><code>NY.GDP.MKTP.CD</code></td></tr>
        <tr><td>GDP per capita (current US$)</td><td class="num">${fmtMoney(c.gdpPerCapita.value)}</td><td>${c.gdpPerCapita.year}</td><td><code>NY.GDP.PCAP.CD</code></td></tr>
        <tr><td>Life expectancy at birth (years)</td><td class="num">${c.lifeExpectancy.value.toFixed(1)}</td><td>${c.lifeExpectancy.year}</td><td><code>SP.DYN.LE00.IN</code></td></tr>
        <tr><td>Literacy rate, adult total (% ages 15+)</td><td class="num">${c.literacy ? c.literacy.value.toFixed(1) + "%" : '<span class="na">not reported</span>'}</td><td>${c.literacy ? c.literacy.year : "—"}</td><td><code>SE.ADT.LITR.ZS</code></td></tr>
      </tbody>
    </table></div>
    <p style="margin-top:16px"><a class="btn" href="#/compare">Compare ${esc(c.name)} with another country →</a></p>`;
  requestAnimationFrame(() => {
    lineChart(document.getElementById("ch-pop-trend"), c.popSeries, { valueFmt: (v) => (v / 1e9).toFixed(2) + "B" });
    lineChart(document.getElementById("ch-pc-trend"), c.gdpPcSeries, { valueFmt: (v) => "$" + Math.round(v).toLocaleString("en-US") });
  });
}

// ---------- Compare ----------
let cmpA = "USA", cmpB = "CHN", cmpC = "";
function renderCompare() {
  const opts = (sel) => `<option value="">— none —</option>` + C.map((c) => `<option value="${c.iso}" ${c.iso === sel ? "selected" : ""}>${esc(c.name)}</option>`).join("");
  const chosen = [cmpA, cmpB, cmpC].filter(Boolean).map(byIso).filter(Boolean);
  const row = (label, fmt) => `<tr><td>${label}</td>${chosen.map((c) => `<td class="num">${fmt(c)}</td>`).join("")}</tr>`;
  const best = (key) => {
    let b = null;
    chosen.forEach((c) => { if (c[key] && c[key].value != null && (!b || c[key].value > b[key].value)) b = c; });
    return b;
  };
  view.innerHTML = `
    <p class="kicker">Head to head</p>
    <h1>Compare countries</h1>
    <p class="lede">Pick two or three countries. The highest value in each row is highlighted.</p>
    <div class="compare-pickers">
      <div><label for="cmp-a">Country A</label><select id="cmp-a">${C.map((c) => `<option value="${c.iso}" ${c.iso === cmpA ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
      <div><label for="cmp-b">Country B</label><select id="cmp-b">${C.map((c) => `<option value="${c.iso}" ${c.iso === cmpB ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
      <div><label for="cmp-c">Country C (optional)</label><select id="cmp-c">${opts(cmpC)}</select></div>
    </div>
    <div class="table-wrap" style="margin-top:16px"><table>
      <thead><tr><th>Indicator</th>${chosen.map((c) => `<th class="num">${esc(c.name)}</th>`).join("")}</tr></thead>
      <tbody>
        ${row("Population (2024)", (c) => `<strong>${fmtInt(c.population.value)}</strong>${best("population") === c ? " ★" : ""}`)}
        ${row("GDP (2024)", (c) => `<strong>${moneyCompact(c.gdp.value)}</strong>${best("gdp") === c ? " ★" : ""}`)}
        ${row("GDP per capita (2024)", (c) => `<strong>${fmtMoney(c.gdpPerCapita.value)}</strong>${best("gdpPerCapita") === c ? " ★" : ""}`)}
        ${row("Life expectancy (2024)", (c) => `<strong>${c.lifeExpectancy.value.toFixed(1)} yrs</strong>${best("lifeExpectancy") === c ? " ★" : ""}`)}
        ${row("Literacy (latest)", (c) => c.literacy ? `<strong>${c.literacy.value.toFixed(1)}%</strong> <span class="yr">${c.literacy.year}</span>${best("literacy") === c ? " ★" : ""}` : '<span class="na">not reported</span>')}
        <tr><td>Region</td>${chosen.map((c) => `<td class="num">${c.region}</td>`).join("")}</tr>
      </tbody>
    </table></div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card"><h3>GDP per capita, 2024</h3>
        ${chosen.map((c, i) => `<div class="bar-row"><span class="bar-name">${esc(c.name)}</span><span class="bar-track"><span class="bar-fill ${i === 1 ? "alt" : i === 2 ? "third" : ""}" style="display:block;width:${(c.gdpPerCapita.value / Math.max(...chosen.map((x) => x.gdpPerCapita.value)) * 100).toFixed(1)}%"></span></span><span class="bar-val">${fmtMoney(c.gdpPerCapita.value)}</span></div>`).join("")}
      </div>
      <div class="card"><h3>Population, 2024</h3>
        ${chosen.map((c, i) => `<div class="bar-row"><span class="bar-name">${esc(c.name)}</span><span class="bar-track"><span class="bar-fill ${i === 1 ? "alt" : i === 2 ? "third" : ""}" style="display:block;width:${(c.population.value / Math.max(...chosen.map((x) => x.population.value)) * 100).toFixed(1)}%"></span></span><span class="bar-val">${(c.population.value / 1e9).toFixed(2)}B</span></div>`).join("")}
      </div>
    </div>
    <p style="margin-top:16px">${chosen.map((c) => `<a href="#/country/${c.iso}">${esc(c.name)} detail →</a>`).join(" · ")}</p>`;
  document.getElementById("cmp-a").addEventListener("change", (e) => { cmpA = e.target.value; renderCompare(); });
  document.getElementById("cmp-b").addEventListener("change", (e) => { cmpB = e.target.value; renderCompare(); });
  document.getElementById("cmp-c").addEventListener("change", (e) => { cmpC = e.target.value; renderCompare(); });
}

// ---------- Sources ----------
function renderSources() {
  view.innerHTML = `
    <p class="kicker">About the data</p>
    <h1>Sources</h1>
    <p class="lede">Every figure on this site comes from one source: the World Bank's World Development Indicators, fetched from the public API (api.worldbank.org/v2) on 27 November 2026. The dataset was last updated by the World Bank on 11 November 2026. No figure was estimated or invented.</p>
    <div class="table-wrap"><table class="src-table">
      <thead><tr><th>Indicator</th><th>World Bank code</th><th>Unit</th><th>Year</th></tr></thead>
      <tbody>
        <tr><td>Population, total</td><td><code>SP.POP.TOTL</code></td><td>people</td><td>2024</td></tr>
        <tr><td>GDP (current US$)</td><td><code>NY.GDP.MKTP.CD</code></td><td>US$</td><td>2024</td></tr>
        <tr><td>GDP per capita (current US$)</td><td><code>NY.GDP.PCAP.CD</code></td><td>US$</td><td>2024</td></tr>
        <tr><td>Life expectancy at birth, total</td><td><code>SP.DYN.LE00.IN</code></td><td>years</td><td>2024</td></tr>
        <tr><td>Literacy rate, adult total (% of people ages 15 and above)</td><td><code>SE.ADT.LITR.ZS</code></td><td>%</td><td>latest available per country (2019–2024)</td></tr>
      </tbody>
    </table></div>
    <h2>Notes</h2>
    <div class="card">
      <p><strong>Literacy gaps are honest gaps.</strong> The World Bank does not publish an adult literacy rate for high-income countries — Australia, Canada, France, Germany, Japan, South Korea, the United Kingdom and the United States — so those cells read “not reported” instead of a guessed 99%.</p>
      <p><strong>Years differ by design.</strong> Population, GDP, GDP per capita and life expectancy are all 2024 values. Literacy is reported in different years by different countries, so each literacy figure carries its own year.</p>
      <p><strong>Trends.</strong> The 2015–2024 population and GDP-per-capita series on each country page come from the same World Bank indicators.</p>
      <p><strong>Coverage.</strong> The 20 countries shown hold 5.10 billion people (62% of the world) and $86.41 trillion of GDP (2024).</p>
    </div>
    <p style="margin-top:16px"><a href="#/countries">← Back to the rankings</a></p>`;
}

route();
