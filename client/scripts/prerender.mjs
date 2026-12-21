// After `vite build` (client) and `vite build --ssr` (src/entry-server.tsx), writes the
// final static site into dist/:
//   - one index.html per route in src/data/seo.ts, with that route's <head> tags and,
//     for public pages, its server-rendered content in #root;
//   - sitemap.xml listing the indexable routes.
// Vercel serves a real file before any rewrite, and vercel.json has no catch-all, so
// every path without a file here is a genuine 404 (public/404.html).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const ssr = await import(pathToFileURL(path.join(root, "dist-ssr", "entry-server.js")).href);
const { routes, headTags, organizationJsonLd, canonicalUrl, SITE_ORIGIN, render } = ssr;

const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");

// Tags the template carries by hand; each route's own set replaces them.
const strip = [
  /<title>[\s\S]*?<\/title>\s*/,
  /<meta\s+name="description"[^>]*>\s*/,
  /<meta\s+name="robots"[^>]*>\s*/,
  /<link\s+rel="canonical"[^>]*>\s*/,
  /<meta\s+property="og:[^"]*"[^>]*>\s*/g,
  /<meta\s+name="twitter:[^"]*"[^>]*>\s*/g,
];

const rootDiv = '<div id="root"></div>';
if (!template.includes(rootDiv)) throw new Error('dist/index.html has no empty <div id="root"></div>');

const page = (route) => {
  let html = template;
  for (const re of strip) html = html.replace(re, "");
  let head = headTags(route);
  if (route.path === "/") {
    head += `\n  <script type="application/ld+json">${JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c")}</script>`;
  }
  html = html.replace("</head>", `  ${head}\n</head>`);
  if (route.indexable) {
    const body = render(route.path);
    if (!body || body.length < 500) throw new Error(`prerender of ${route.path} produced almost no HTML`);
    html = html.replace(rootDiv, `<div id="root">${body}</div>`);
  }
  return html;
};

for (const route of routes) {
  const html = page(route);
  const file = route.path === "/" ? path.join(dist, "index.html") : path.join(dist, route.path, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  console.log(`prerender ${route.indexable ? "page   " : "shell  "} ${route.path}`);
}

const urls = routes.filter((r) => r.indexable).map((r) => `  <url><loc>${canonicalUrl(r)}</loc></url>`);
fs.writeFileSync(
  path.join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
);
console.log(`sitemap ${urls.length} urls (${SITE_ORIGIN})`);
