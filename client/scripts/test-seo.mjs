// Guards the SEO setup. Runs after the build (npm run build) against dist/ and the
// sources, so a route added without metadata, a sitemap that lists a private page, or
// a catch-all rewrite that brings back soft 404s fails the build.
// Run alone with: npm run test:seo (after a build).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => fs.readFileSync(path.join(root, ...p), "utf8");
const dist = (...p) => path.join(root, "dist", ...p);

const manifest = read("src/data/seo.ts");
const routeEntries = [...manifest.matchAll(/page\(\s*"(\/[^"]*)"[\s\S]*?\)(?:,|\s*;)/g)].map((m) => m[1]);
const manifestPaths = new Set(routeEntries.filter((p) => p !== "/404"));
// appDevelopmentSeo is declared separately and then listed in routes.
manifestPaths.add("/web-app-landing");

const appPaths = [...read("src/App.tsx").matchAll(/<Route path="([^"]+)"/g)].map((m) => m[1]).filter((p) => p !== "*");

test("every client route has metadata and a generated HTML file", () => {
  assert.ok(appPaths.length > 5, "found the routes in App.tsx");
  for (const p of appPaths) {
    assert.ok(manifestPaths.has(p), `${p} is routed in App.tsx but missing from src/data/seo.ts`);
    const file = p === "/" ? dist("index.html") : dist(p, "index.html");
    assert.ok(fs.existsSync(file), `dist has no HTML file for ${p}`);
  }
  for (const p of manifestPaths) assert.ok(appPaths.includes(p), `${p} is in seo.ts but not routed in App.tsx`);
});

test("sitemap is XML and lists only indexable routes", () => {
  const xml = fs.readFileSync(dist("sitemap.xml"), "utf8");
  assert.match(xml, /^<\?xml/);
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 5);
  for (const loc of locs) {
    const p = new URL(loc).pathname;
    assert.ok(manifestPaths.has(p), `sitemap lists unknown route ${p}`);
    const html = fs.readFileSync(p === "/" ? dist("index.html") : dist(p, "index.html"), "utf8");
    assert.ok(!/name="robots"[^>]*noindex/.test(html), `${p} is noindex but in the sitemap`);
    assert.ok(html.includes(`<link rel="canonical" href="${loc}"`), `${p} canonical does not match its sitemap URL`);
  }
  for (const bad of ["/admin", "/invoice", "/confirm", "/unsubscribe"]) {
    assert.ok(!locs.some((l) => new URL(l).pathname.startsWith(bad)), `sitemap lists ${bad}`);
  }
});

test("each page has exactly one title, description and canonical or noindex", () => {
  for (const p of appPaths) {
    const html = fs.readFileSync(p === "/" ? dist("index.html") : dist(p, "index.html"), "utf8");
    assert.equal((html.match(/<title>/g) || []).length, 1, `${p}: titles`);
    assert.equal((html.match(/name="description"/g) || []).length, 1, `${p}: descriptions`);
    assert.equal((html.match(/rel="canonical"/g) || []).length + (html.match(/name="robots"/g) || []).length, 1, `${p}: canonical/robots`);
    assert.equal((html.match(/property="og:title"/g) || []).length, 1, `${p}: og:title`);
  }
});

test("public pages carry real content in the HTML before JavaScript runs", () => {
  for (const p of ["/", "/apps", "/pricing", "/web-app-landing", "/quote", "/privacy-policy", "/terms-of-service"]) {
    const html = fs.readFileSync(p === "/" ? dist("index.html") : dist(p, "index.html"), "utf8");
    assert.match(html, /<h1[\s>]/, `${p} has no <h1> in the HTML`);
    assert.ok(html.replace(/<[^>]+>/g, " ").split(/\s+/).length > 50, `${p} has little text in the HTML`);
  }
});

test("robots.txt declares the sitemap", () => {
  assert.match(read("public/robots.txt"), /^Sitemap: https:\/\/www\.apsoluts\.com\/sitemap\.xml$/m);
});

test("no catch-all rewrite to index.html, so unknown paths get a real 404", () => {
  for (const f of ["vercel.json", path.join("..", "vercel.json")]) {
    const rewrites = JSON.parse(fs.readFileSync(path.join(root, f), "utf8")).rewrites;
    for (const r of rewrites) assert.ok(!/index\.html$/.test(r.destination), `${f}: ${r.source} rewrites to ${r.destination}`);
  }
  assert.ok(fs.existsSync(dist("404.html")), "dist/404.html is missing");
});

test("home and pricing link to the development landing page in their HTML", () => {
  for (const p of ["/", "/pricing"]) {
    const html = fs.readFileSync(p === "/" ? dist("index.html") : dist(p, "index.html"), "utf8");
    assert.match(html, /<a [^>]*href="\/web-app-landing"/, `${p} has no link to /web-app-landing`);
  }
});

test("public routes redirect their trailing-slash twin to the canonical path", () => {
  for (const f of ["vercel.json", path.join("..", "vercel.json")]) {
    const redirects = JSON.parse(fs.readFileSync(path.join(root, f), "utf8")).redirects;
    const indexable = [...fs.readFileSync(dist("sitemap.xml"), "utf8").matchAll(/<loc>https?:\/\/[^/<]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
    for (const p of indexable) {
      if (p === "/") continue;
      const r = redirects.find((x) => x.source === `${p}/`);
      assert.ok(r && r.destination === p && r.permanent, `${f}: ${p}/ does not redirect to ${p}`);
    }
  }
});
