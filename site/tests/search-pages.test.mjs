import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

const origin = "https://truth.terra-classic.money";
const pages = JSON.parse(await readFile("src/page-metadata.json", "utf8"));
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const escapeHtml = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

test("every dashboard route has one sitemap URL and its own matching HTML metadata", async () => {
  const app = await readFile("src/App.tsx", "utf8");
  const routes = [...app.matchAll(/<Route\s+path="(\/[^"]+)"/g)].map((m) => `${m[1].replace(/\/+$/, "")}/`);
  assert.deepEqual(new Set(pages.map((page) => page.path)), new Set(routes));
  assert.equal(new Set(pages.map((page) => page.title)).size, pages.length);
  assert.equal(new Set(pages.map((page) => page.description)).size, pages.length);
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(listed, pages.map((page) => origin + page.path));
  for (const page of pages) {
    const html = await readFile(path.join("dist", page.path, "index.html"), "utf8");
    const url = origin + page.path;
    assert.ok(html.includes(`<title>${escapeHtml(page.title)}</title>`), page.path);
    assert.ok(html.includes(`<link rel="canonical" href="${url}" />`), page.path);
    assert.ok(html.includes(`<meta name="description" content="${escapeHtml(page.description)}" />`), page.path);
    assert.ok(html.includes(`<meta property="og:url" content="${url}" />`), page.path);
    assert.match(html, /<script type="module"[^>]+src="\/assets\//);
    assert.doesNotMatch(html, /noindex/i);
  }
});

test("root points search engines to the default dashboard", async () => {
  const html = await readFile("dist/index.html", "utf8");
  assert.ok(html.includes(`<link rel="canonical" href="${origin}${pages[0].path}" />`));
});

const json = async file => JSON.parse(await readFile(file, "utf8"));
const dataset = name => json(`dist/data/${name}.json`);
const snapshot = name => json(`src/data/snapshots/${name}.snapshot.json`);

test("script-free documents, discovery files and datasets agree on every route", async () => {
  const directory = await readFile("dist/llms.txt", "utf8");
  const home = await readFile("dist/index.html", "utf8");
  assert.equal(home, await readFile("dist/active-wallets/index.html", "utf8"));
  for (const page of pages) {
    const html = await readFile(path.join("dist", page.path, "index.html"), "utf8");
    const body = html.split("<body>")[1];
    assert.equal(body.match(/<h1\b/g)?.length, 1, page.path);
    for (const element of ["main", "nav", "table", "caption", "time"]) {
      assert.ok(body.includes("<" + element), page.path + element);
    }
    assert.ok(home.includes(`href="${page.path}"`));
    const scripts = [...html.matchAll(/<script [^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)];
    assert.equal(scripts.length, 1);
    const schema = JSON.parse(scripts[0][1]);
    const entity = schema.mainEntity;
    assert.equal(entity["@type"], "Dataset");
    assert.equal(schema.url, origin + page.path);
    assert.equal(entity.url, schema.url);
    assert.match(schema.dateModified, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(sitemap.includes(`<loc>${schema.url}</loc><lastmod>${schema.dateModified}</lastmod>`));
    const url = new URL(entity.distribution.contentUrl);
    assert.equal(url.origin, origin);
    assert.ok(directory.includes(url.href) && directory.includes(schema.url));
    assert.ok(body.includes(`href="${url.pathname}" download`));
    assert.ok(html.includes(`type="application/json" href="${url.pathname}"`));
    const data = await json(path.join("dist", url.pathname));
    assert.equal(data.canonical, schema.url);
    assert.equal(data.metric, entity.variableMeasured);
    assert.ok(entity.temporalCoverage.endsWith(data.coverage.end));
    assert.ok(body.includes(data.compiledOn));
    assert.doesNotMatch(JSON.stringify(data), /localhost:|\/Users\/|apiBase|api_paths|"\.\.\."/);
    assert.doesNotMatch(body, /Table note placeholder|\bNaN\b|\bInvalid Date\b/);
  }
});

test("series use the actual measurement period and retain uncertainty", async () => {
  const wallets = await dataset("active-wallets");
  const points = (await snapshot("active-wallets")).data.series.mawTotal.points;
  assert.deepEqual(wallets.records, points.map(({ periodEnd, v }) => ({ periodEnd, uniqueAddresses: v })));
  assert.equal(wallets.records.find(r => r.periodEnd === "2025-02-28").uniqueAddresses, 29705);
  const dex = await dataset("dex-volume");
  assert.equal(dex.coverage.end, dex.records.daily.at(-1).periodStart);
  for (const period of ["daily", "monthly"]) {
    const source = (await snapshot("dex-volume")).data.periods[period];
    assert.deepEqual(dex.records[period].map(row => row.periodStart), source.dates);
    for (const row of dex.records[period]) {
      assert.equal(row.totalUsd, Object.values(row.byVenueUsd).reduce((a, b) => a + b, 0));
    }
  }
  const apr = await dataset("staking-apr");
  assert.ok(apr.records.archived.filter(r => r.status === "excluded").every(r => r.value === null));
  assert.equal(apr.records.reference.value, (await snapshot("staking-apr")).data.currentObservation.apr);
  const viewed = await dataset("cmc-most-viewed-rank");
  assert.equal(viewed.records.reference.capturedAt, null);
  assert.ok(viewed.records.reference.addedAt);
  const volume = await dataset("volume");
  assert.equal(volume.records.reduce((n, r) => n + r.observations, 0),
    (await snapshot("lunc-volume")).data.series.volume24hUsd.points.length);
});

test("governance exports retain source records while the HTML keeps a bounded sample", async () => {
  const raw = name => json(`src/data/snapshots/governance/terra-classic-governance-${name}.json`);
  const proposals = (await dataset("governance-proposals")).records;
  const source = (await raw("proposals")).payload.rows;
  const byId = new Map(proposals.map(row => [row.id, row]));
  assert.equal(byId.size, source.length);
  assert.equal(byId.get(12213).status, "Passed");
  for (const row of source) {
    const item = byId.get(row.id);
    assert.equal(item.endDate, row.endDate);
    assert.deepEqual(item.distribution, row.distribution);
    assert.equal(item.status, row.status);
    if (item.votes) assert.ok(Math.abs(item.yesPct - item.distribution.yes * 100 / item.votes) < 0.01);
  }
  const html = await readFile("dist/governance/proposals/index.html", "utf8");
  assert.equal(html.match(/<tr id="proposal-/g)?.length, Math.min(12, proposals.length));
  for (const w of ["1y", "2y"]) {
    const validators = (await dataset("governance-validators")).records[w];
    assert.deepEqual(validators.rows.map(r => r.key), (await raw("validators-" + w)).payload.rows.map(r => r.key));
    const participation = (await dataset("governance-participation")).records[w];
    assert.equal(participation.validators.length, participation.eligibleValidators);
    assert.equal(participation.proposals, (await raw("participation-" + w)).payload.kpis.totals.P);
  }
});
