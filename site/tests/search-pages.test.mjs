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
