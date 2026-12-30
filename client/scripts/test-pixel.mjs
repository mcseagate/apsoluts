// The advertising pixel (src/lib/pixel.ts) must never load where the page holds a secret
// or customer details. Run with `npm run test:pixel` (needs Node 22.18 or newer).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createPixel } from "../src/lib/pixel.ts";

const PUBLIC = ["/", "/pricing", "/quote"];
const isPublic = (p) => PUBLIC.includes(p);

const fakeWindow = ({ hostname = "www.apsoluts.com", gpc, admin = false } = {}) => {
  const scripts = [];
  return {
    scripts,
    location: { hostname },
    navigator: { globalPrivacyControl: gpc },
    localStorage: { getItem: () => (admin ? "token" : null) },
    document: { createElement: () => ({}), head: { appendChild: (el) => scripts.push(el) } },
  };
};
const calls = (win) => (win.vbpx?.queue ?? []).map((args) => Array.from(args));

test("loads once and counts each public page, including ones reached without a reload", () => {
  const win = fakeWindow();
  const track = createPixel(isPublic);
  for (const p of ["/", "/", "/pricing", "/quote"]) track(win, p);
  assert.deepEqual(win.scripts.map((s) => [s.src, s.async]), [["https://s.vibe.co/vbpx.js", true]]);
  assert.deepEqual(calls(win), [["init", "YZHh5E"], ...Array(3).fill(["event", "page_view"])]);
});

test("a tab opened on a private page never loads it, even after moving to a public one", () => {
  for (const landing of ["/invoice", "/confirm", "/unsubscribe", "/admin/billing"]) {
    const win = fakeWindow();
    const track = createPixel(isPublic);
    track(win, landing);
    track(win, "/");
    assert.equal(win.scripts.length, 0, landing);
  }
});

test("no page view for a private page reached from a public one", () => {
  const win = fakeWindow();
  const track = createPixel(isPublic);
  track(win, "/");
  track(win, "/admin/subscribers");
  assert.equal(calls(win).filter((c) => c[0] === "event").length, 1);
});

test("not loaded off the live site, with Global Privacy Control, or for a signed-in admin", () => {
  for (const options of [{ hostname: "localhost" }, { hostname: "x.vercel.app" }, { gpc: true }, { admin: true }]) {
    const win = fakeWindow(options);
    createPixel(isPublic)(win, "/");
    assert.equal(win.scripts.length, 0, JSON.stringify(options));
  }
});
