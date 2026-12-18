import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const origin = "https://truth.terra-classic.money";
const pages = JSON.parse(await readFile("src/page-metadata.json", "utf8"));
const template = await readFile("dist/index.html", "utf8");
const escapeHtml = (value) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function render(page) {
  const url = origin + page.path;
  const replace = (html, pattern, replacement) => {
    if (!pattern.test(html)) throw new Error(`Missing metadata in built HTML: ${pattern}`);
    return html.replace(pattern, () => replacement);
  };
  let html = replace(template, /<title>[^<]*<\/title>/, `<title>${escapeHtml(page.title)}</title>`);
  html = replace(html, /<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${url}" />`);
  for (const [key, value] of [
    ['name="description"', page.description],
    ['property="og:title"', page.title],
    ['property="og:description"', page.description],
    ['property="og:url"', url],
    ['name="twitter:title"', page.title],
    ['name="twitter:description"', page.description],
  ]) {
    const pattern = new RegExp(`<meta\\s+${key}\\s+content="[^"]*"\\s*\\/>`);
    html = replace(html, pattern, `<meta ${key} content="${escapeHtml(value)}" />`);
  }
  return html;
}

// The root redirects in the app to the first dashboard, so it declares that
// dashboard as canonical. Every dashboard also has its own HTTP 200 entry.
await writeFile("dist/index.html", render(pages[0]));
for (const page of pages) {
  const directory = path.join("dist", page.path);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, "index.html"), render(page));
}
const urls = pages.map(({ path: route }) => `  <url><loc>${origin}${route}</loc></url>`).join("\n");
await writeFile("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
console.log(`Generated ${pages.length} dashboard pages and sitemap URLs.`);
