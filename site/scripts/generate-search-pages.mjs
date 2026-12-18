import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { build } from "vite";
import { pathToFileURL } from "node:url";

const catalog = JSON.parse(await readFile("src/generated/catalog.json", "utf8"));
const outDir = "node_modules/.tmp/reading-view";
await build({
  configFile: false, publicDir: false,
  esbuild: { jsx: "automatic" },
  build: {
    ssr: "src/render.tsx", outDir, emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: "render.mjs", inlineDynamicImports: true } },
  },
});
const { render: renderBody } = await import(pathToFileURL(path.resolve(outDir, "render.mjs")));

const origin = "https://truth.terra-classic.money";
const pages = JSON.parse(await readFile("src/page-metadata.json", "utf8"));
const template = await readFile("dist/index.html", "utf8");
const escapeHtml = (value) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

async function render(page) {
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
  const entry = catalog[page.path];
  const schema = JSON.stringify(entry.schema).replaceAll("<", "\\u003c");
  html = replace(html, /<\/head>/, `  <link rel="alternate" type="application/json" href="${entry.file}" />
    <script id="dataset-schema" type="application/ld+json">${schema}</script>
    <noscript><style>
      button, input, select, .mobile-header { display: none !important }
      @media (max-width: 767px) {
        aside.hidden { display: block }
        aside.hidden nav { display: grid; grid-template-columns: repeat(2, 1fr) }
        aside.hidden nav > div:not(:has(a)), aside.hidden > div:last-child { display: none }
      }
    </style></noscript>
  </head>`);
  const body = await renderBody(page.path);
  return replace(html, /<div id="root"><\/div>/, `<div id="root">${body}</div>`);
}

// The root redirects in the app to the first dashboard, so it declares that
// dashboard as canonical. Every dashboard also has its own HTTP 200 entry.
for (const page of pages) {
  const directory = path.join("dist", page.path);
  await mkdir(directory, { recursive: true });
  const html = await render(page);
  if (page === pages[0]) await writeFile("dist/index.html", html);
  await writeFile(path.join(directory, "index.html"), html);
}
const urls = pages.map(({ path: route }) => `  <url><loc>${origin}${route}</loc><lastmod>${catalog[route].modified}</lastmod></url>`).join("\n");
await writeFile("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
console.log(`Generated ${pages.length} dashboard pages and sitemap URLs.`);
