// One publication pass for the HTML, client, structured data and public files.
// Only selected measurements and derived summaries leave the source snapshots.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const origin = "https://truth.terra-classic.money";
const read = file => JSON.parse(readFileSync(file, "utf8"));
const pages = read("src/page-metadata.json");
const snapshot = name => read(`src/data/snapshots/${name}.snapshot.json`);
const governance = name => read(`src/data/snapshots/governance/terra-classic-governance-${name}.json`);
const write = (file, value) => writeFileSync(file, JSON.stringify(value) + "\n");
const date = value => value.slice(0, 10);
const display = (value, monthly = false) => new Date(value).toLocaleDateString("en-GB", {
  day: monthly ? undefined : "numeric", month: "long", year: "numeric", timeZone: "UTC",
});
const number = value => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
const catalog = {};
mkdirSync("public/data", { recursive: true });
mkdirSync("src/generated", { recursive: true });

function publish(path, { start, end, compiled, metric, source, summary, note, columns, sample, records }) {
  const page = pages.find(item => item.path === path);
  const title = page.title.split(" | ")[0];
  const canonical = origin + path;
  const file = "/data/" + path.slice(1, -1).replaceAll("/", "-") + ".json";
  const compiledOn = date(compiled);
  // The reading view and dataset descriptions were first authored on this date.
  // Advance for editorial revisions, never just because the site was rebuilt.
  const modified = [compiledOn, "2026-12-18"].sort().at(-1);
  const coverage = { start, end };
  write("public" + file, { title, canonical, metric, source, coverage, compiledOn, note, records });
  const dataset = {
    "@type": "Dataset", "@id": canonical + "#dataset", name: title, url: canonical,
    description: [summary, note].join(" "), variableMeasured: metric,
    temporalCoverage: start === end ? end : start + "/" + end,
    dateModified: modified, creditText: source,
    creator: { "@type": "Organization", name: "Terra-Classic.money", url: "https://www.terra-classic.money/" },
    distribution: { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: origin + file },
  };
  const schema = {
    "@context": "https://schema.org", "@type": "WebPage", "@id": canonical + "#page",
    url: canonical, name: page.title, dateModified: modified, mainEntity: dataset,
    isPartOf: { "@type": "WebSite", "@id": origin + "/#website", name: "Truth Dashboard", url: origin + "/" },
  };
  catalog[path] = { file, modified, compiledOn, end, summary, note, source, columns, sample, schema };
}

{
  const { data, generatedAt, coverage } = snapshot("active-wallets");
  const records = data.series.mawTotal.points.map(({ periodEnd, v }) => ({ periodEnd, uniqueAddresses: v }));
  const last = records.at(-1);
  publish("/active-wallets/", {
    ...coverage, compiled: generatedAt, metric: "Monthly unique participating addresses", source: data.method.source,
    summary: `${number(last.uniqueAddresses)} active addresses in ${display(last.periodEnd, true)}.`,
    note: "Count each sender or recipient once per month. One person can control several addresses. Months without numeric results are omitted. Partial periods use only available months.",
    columns: ["Month", "Unique addresses"], sample: records.slice(-3).reverse().map(r => [display(r.periodEnd, true), number(r.uniqueAddresses)]), records,
  });
}

{
  const { data, generatedAt, coverage } = snapshot("lunc-volume");
  const points = data.series.volume24hUsd.points;
  const months = new Map();
  for (const { t, v } of points) {
    const key = t.slice(0, 7);
    if (!months.has(key)) months.set(key, []);
    months.get(key).push(v);
  }
  const records = Array.from(months, ([month, values]) => ({
    month, observations: values.length, mean24hUsd: values.reduce((a, b) => a + b, 0) / values.length,
  }));
  publish("/volume/", {
    ...coverage, compiled: generatedAt, source: "CoinGecko market_chart/range · Terra Classic", metric: "Mean 24-hour volume in USD by month",
    summary: `${points.length} daily readings through ${display(coverage.end)}.`,
    note: "The download averages rolling 24-hour USD observations by month across the full snapshot. Boundary months can be partial. These averages are not monthly turnover.",
    columns: ["Month", "Readings", "Mean 24h USD"], sample: records.slice(-3).reverse().map(r => [r.month, r.observations, number(r.mean24hUsd)]), records,
  });
}

{
  const { data, generatedAt } = snapshot("dex-volume");
  const { daily, monthly } = data.periods;
  function totals(period) {
    const venues = period.series.map(s => [s.label, new Map(s.points.map(p => [p.t, p.v]))]);
    return period.dates.map(t => {
      const byVenueUsd = Object.fromEntries(venues.map(([name, values]) => [name, values.get(t) ?? 0]));
      return { periodStart: t, totalUsd: Object.values(byVenueUsd).reduce((a, b) => a + b, 0), byVenueUsd };
    });
  }
  const records = { daily: totals(daily), monthly: totals(monthly) };
  const last = records.daily.at(-1);
  publish("/dex-volume/", {
    ...daily.coverage, compiled: generatedAt, metric: "Daily and monthly trading volume in USD by venue", source: "Terra Classic DEX and on-chain venue snapshots",
    summary: `$${number(last.totalUsd)} across venues on ${display(last.periodStart)}.`,
    note: "Zero means no recorded activity. Monthly totals use separate source partitions and may differ from summed daily readings. The last month may be partial.",
    columns: ["Day", "Volume USD"], sample: records.daily.slice(-3).reverse().map(r => [r.periodStart, number(r.totalUsd)]), records,
  });
}

for (const name of ["staking-apr", "cmc-ranking", "cmc-most-viewed-rank"]) {
  const { data, coverage, generatedAt } = snapshot(name);
  const apr = name === "staking-apr";
  const screenshot = name === "cmc-most-viewed-rank";
  const ref = data.currentObservation;
  const archived = data.observations.map(o => ({
    capturedAt: o.capturedAt, status: o.status, source: o.archiveUrl,
    value: o.status === (apr ? "apr_observed" : "rank_observed") ? (apr ? o.apr : o.rank) : null,
    ...(screenshot && o.captureTimestamp === "20210322090114" ? { excludedFromChart: true } : {}),
    ...(o.status === "apr_observed" ? { luncPercent: o.luncApr, ustcPercent: o.ustcApr } : {}),
  }));
  const observed = archived.filter(o => o.value !== null);
  const last = observed.at(-1);
  const reference = !ref ? null : screenshot ? { addedAt: ref.recordedAt, capturedAt: null, rank: ref.rank, source: "Undated screenshot" }
    : { observedDate: ref.observedDate, value: apr ? ref.apr : ref.rank, source: apr ? "User-provided APR reference" : ref.sourceUrl };
  publish("/" + name + "/", {
    start: coverage.start, end: screenshot || !ref ? date(last.capturedAt) : ref.observedDate, compiled: generatedAt,
    metric: apr ? "Displayed staking APR (%)" : screenshot ? "Most Viewed list position" : "Market capitalization rank",
    source: apr ? "Validator Info via Wayback Machine and a separate user reference" : "CoinMarketCap via Wayback Machine and " + (screenshot ? "a supplied screenshot" : "API asset 4172"),
    summary: !ref ? `Last archived reading of ${number(last.value)}${apr ? "%" : ""} on ${display(last.capturedAt)}.`
      : apr ? `${ref.apr}% on ${display(ref.observedDate)} (separate reference). Last valid archive reading was ${number(last.value)}% on ${display(last.capturedAt)}.`
      : screenshot ? `Rank ${last.value} on ${display(last.capturedAt)}. An undated screenshot added ${display(ref.recordedAt)} shows rank ${ref.rank}.`
      : `Market cap rank ${ref.rank} on ${display(ref.observedDate)} (API snapshot).`,
    note: "Historical readings only. Archive captures are irregular. Null means missing or excluded evidence. Separate references are excluded from archive statistics.",
    columns: ["Archive capture (UTC)", apr ? "APR %" : "Rank"], sample: observed.slice(-3).reverse().map(r => [r.capturedAt, number(r.value)]),
    records: { archived, reference },
  });
}

{
  const { data, coverage, generatedAt } = snapshot("expenditures");
  const { balancesWeekly, outflowsWeekly } = data.series;
  const last = balancesWeekly.at(-1);
  publish("/community-pool/", {
    ...coverage, compiled: generatedAt, metric: "Weekly balances in LUNC and USTC", source: "Terra Classic community pool balance and spend records",
    summary: `${number(last.lunc)} LUNC and ${number(last.ustc)} USTC on ${display(last.t)}.`,
    note: "Spend markers identify intervals between weekly balances. Mapped proposals are separate evidence. A net change alone cannot establish the purpose of an expenditure.",
    columns: ["Week", "LUNC", "USTC"], sample: balancesWeekly.slice(-3).reverse().map(r => [r.t, number(r.lunc), number(r.ustc)]),
    records: { balances: balancesWeekly.map(({ t, lunc, ustc }) => ({ date: t, lunc, ustc })),
      intervals: outflowsWeekly.map(({ markerTime, dropTime, lowConfidence, proposals }) => ({
        markerTime, dropTime, lowConfidence, proposals: proposals.map(({ title, denom, amount, spendTime }) => ({ title, denom, amount, spendTime })),
      })) },
  });
}

const govSource = "Validator.info indexer · Terra Classic governance export";
{
  const { payload, exported_at } = governance("proposals");
  const records = payload.rows.map(({ id, title, type, status, distribution, delegators, endDate, yesPct, noPct, abstainPct, vetoPct }) => ({
    id, title, type, status, distribution, delegators, endDate, yesPct, noPct, abstainPct, vetoPct,
    votes: Object.values(distribution).reduce((a, b) => a + b, 0),
  })).sort((a, b) => b.endDate.localeCompare(a.endDate));
  write("src/generated/proposals.json", records.map(({ id, title, type, status, delegators, endDate, yesPct, noPct, abstainPct, vetoPct }) =>
    ({ id, title, type, status, delegators, endDate, endDateMs: Date.parse(endDate), yesPct, noPct, abstainPct, vetoPct })));
  const end = date(records[0].endDate);
  publish("/governance/proposals/", {
    start: date(records.at(-1).endDate), end, compiled: exported_at, source: govSource, metric: "Proposal voting outcomes and vote counts",
    summary: `${number(records.length)} proposals with voting end dates through ${display(end)}.`,
    note: "Vote percentages use the recorded Yes, No, Abstain and Veto counts. When votes is zero, no vote share can be inferred. Delegators are a separate measure. The download includes every proposal regardless of filters.",
    columns: ["Proposal ID", "Status", "Voting ended (UTC)"], sample: records.slice(0, 3).map(r => [r.id, r.status, r.endDate]), records,
  });
}

const windows = ["1y", "2y"];
{
  const records = {}, client = {};
  for (const w of windows) {
    const { exported_at, payload: { kpis, tables, data } } = governance("participation-" + w);
    client[w] = { fetchedAt: data.fetchedAt, payload: { kpis: { metric_cards: kpis.metric_cards }, tables: { validators_over_60_non_participation: tables.validators_over_60_non_participation }, chartSeries: data.chartSeries } };
    records[w] = { exported_at, fetchedAt: data.fetchedAt, cutoff: data.windowCutoff, proposals: kpis.totals.P, eligibleValidators: kpis.totals.V,
      validators: data.validators.map(({ operatorAddress, moniker, counts, didNotVoteCount }) => ({ operatorAddress, moniker, counts, didNotVoteCount })) };
  }
  write("src/generated/participation.json", client);
  const one = records["1y"], two = records["2y"];
  publish("/governance/participation/", {
    start: date(two.cutoff), end: date(two.fetchedAt), compiled: two.exported_at, source: govSource, metric: "Validator votes and missed proposals by window",
    summary: `One year through ${display(one.fetchedAt)} · ${one.proposals} proposals. Two years through ${display(two.fetchedAt)} · ${two.proposals} proposals.`,
    note: "The eligible set differs by window. The displayed table selects validators exceeding 60% non-participation. The download includes both full sets.",
    columns: ["Window", "Validators", "Proposals"], sample: windows.map(w => [w, records[w].eligibleValidators, records[w].proposals]), records,
  });
}

{
  const records = {};
  for (const w of windows) {
    const { exported_at, payload } = governance("validators-" + w);
    records[w] = { exported_at, fetchedAt: payload.data.fetchedAt,
      rows: payload.rows.map(({ key, name, rank, votingPowerShare, delegators, incomeMonthlyUsd, didNotVote1y, didNotVote2y, yes, no, abstain, veto }) =>
        ({ key, name, rank: rank || null, votingPowerShare, delegators, incomeMonthlyUsd, didNotVote1y, didNotVote2y, yes, no, abstain, veto })) };
  }
  write("src/generated/validators.json", records);
  const first = records["1y"];
  const end = date(first.fetchedAt);
  publish("/governance/validators/", {
    start: end, end, compiled: first.exported_at, source: govSource, metric: "Validator voting power (%) and voting activity",
    summary: `${first.rows.length} validator records captured on ${display(end)}.`,
    note: "Each window uses its own snapshot. Key is the operator address. Null rank indicates no positive rank supplied. Income is monthly USD. Vote fields retain the source values.",
    columns: ["Validator", "Voting power (%)"], sample: first.rows.slice(0, 3).map(r => [r.name, number(r.votingPowerShare)]), records,
  });
}

{
  const { data, generatedAt, coverage } = snapshot("agora-activity");
  const supported = new Set(data.validators.flatMap(v =>
    v.matches.filter(m => m.confidence === "supported").map(m => m.userId)));
  const records = data.topics.map(t => {
    const posts = data.posts.filter(p => p.topicId === t.id && p.createdAt <= generatedAt);
    const external = posts.filter(p => p.postNumber > 1 && p.userId !== t.authorUserId);
    return { topicId: t.id, createdAt: t.createdAt, category: t.category, messages: posts.length,
      externalReplies: external.length, validatorReplies: external.filter(p => supported.has(p.userId)).length,
      source: "https://agora.terra-classic.io/t/" + t.id };
  });
  publish("/governance/agora/", {
    ...coverage, compiled: generatedAt, source: "Terra Classic Agora and columbus-5 at height " + data.chain.height, metric: "Public messages and validator replies per topic",
    summary: `${records.length} public topics and ${data.validators.length} bonded validators in the ${display(generatedAt)} snapshot.`,
    note: "The download counts captured messages per topic, including opening posts. Validator replies exclude the topic author and require supported account links. A missing identity link does not establish silence.",
    columns: ["Topic ID", "Created", "Messages"], sample: records.slice(0, 3).map(r => [r.topicId, date(r.createdAt), r.messages]), records,
  });
}

write("src/generated/catalog.json", catalog);
const links = pages.map(({ title, path }) => {
  const entry = catalog[path];
  return `- [${title.split(" | ")[0]}](${origin}${path}) — ${entry.schema.mainEntity.variableMeasured}. [JSON](${origin}${entry.file})`;
});
writeFileSync("public/llms.txt", [
  "# Truth Dashboard", "", "> Historical Terra Classic research. Cite the dashboard, observation date, unit and selected window. Compilation dates do not indicate live values.",
  "", "## Datasets", "", ...links, "",
].join("\n"));
