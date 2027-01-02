// Per-page search and social metadata, and the one list of client routes. Three
// consumers read it:
//   - the page itself (lib/useSeo.ts) sets it in the browser on every navigation,
//   - the build (scripts/prerender.mjs) writes an HTML file for EVERY route here, with
//     the route's tags in <head> and, for public pages, its content in <body>, and
//   - the sitemap is built from the routes marked indexable.
// Facebook's link preview, Bing and most other crawlers read the raw HTML and do not
// run JavaScript, so the single-page app's own tags would be all they saw.
//
// Vercel serves a real file before any rewrite and has no catch-all rewrite to
// index.html (see vercel.json), so a path NOT listed here is a genuine HTTP 404.
// Adding a <Route> in App.tsx therefore means adding it here too; scripts/test-seo.mjs
// fails the build if the two drift.

export const SITE_ORIGIN = "https://www.apsoluts.com";
export const SITE_NAME = "Apex Root Solutions LLC";
export const SHARE_IMAGE = `${SITE_ORIGIN}/share-card.png`;

export interface PageSeo {
  /** Route path, no trailing slash ("/" for the home page). */
  path: string;
  title: string;
  description: string;
  /** false = utility or private page: emitted with noindex and kept out of the sitemap. */
  indexable: boolean;
}

const page = (path: string, title: string, description: string, indexable = true): PageSeo => ({
  path,
  title,
  description,
  indexable,
});

export const appDevelopmentSeo = page(
  "/web-app-landing",
  "Web, Mobile & Windows App Development | Apex Root Solutions",
  "Custom web, iOS, Android and Windows apps built around how your business works. Agree scope and a price range before any code is written.",
);

export const routes: PageSeo[] = [
  page(
    "/",
    "Mobile, Web & Windows App Development | Apex Root Solutions",
    "Apex Root Solutions LLC in Cedar Hill, TX builds mobile, web and Windows applications for businesses and entrepreneurs. Book a free consultation.",
  ),
  page(
    "/apps",
    "Our Mobile Apps | Apex Root Solutions",
    "Mobile apps designed, built and published by Apex Root Solutions, with links to each on the App Store and Google Play.",
  ),
  page(
    "/pricing",
    "App & Website Development Pricing | Apex Root Solutions",
    "Typical price ranges for websites, web apps, mobile apps and backend work, with the scope behind each, so you can estimate a project before you ask for a quote.",
  ),
  appDevelopmentSeo,
  page(
    "/quote",
    "Request a Development Quote | Apex Root Solutions",
    "Describe your web, mobile or Windows project and what you need. Apex Root Solutions replies with an estimate and the next steps.",
  ),
  page(
    "/privacy-policy",
    "Privacy Policy | Apex Root Solutions",
    "How Apex Root Solutions LLC collects, uses and protects personal information on apsoluts.com.",
  ),
  page(
    "/terms-of-service",
    "Terms of Service | Apex Root Solutions",
    "The terms that apply to using apsoluts.com and to the services of Apex Root Solutions LLC.",
  ),
  // Utility and private pages: they must load (emails link to them) but must not be indexed.
  page("/unsubscribe", "Unsubscribe | Apex Root Solutions", "Unsubscribe from Apex Root Solutions emails.", false),
  page("/confirm", "Confirm subscription | Apex Root Solutions", "Confirm your Apex Root Solutions subscription.", false),
  page("/invoice", "Invoice | Apex Root Solutions", "View and pay an Apex Root Solutions invoice.", false),
  page("/admin/subscribers", "Subscribers | Apex Root Solutions", "Admin.", false),
  page("/admin/billing", "Billing | Apex Root Solutions", "Admin.", false),
  page("/admin/campaigns", "Campaigns | Apex Root Solutions", "Admin.", false),
];

/** Shown for any path that is not a route above (the server answers it with a real 404). */
export const notFoundSeo = page(
  "/404",
  "Page not found | Apex Root Solutions",
  "The page you were looking for does not exist.",
  false,
);

export const routeFor = (pathname: string): PageSeo => {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return routes.find((r) => r.path === clean) ?? notFoundSeo;
};

export const canonicalUrl = (p: PageSeo) => `${SITE_ORIGIN}${p.path}`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// The tags a page needs in <head>. Used by the build; the browser path sets the
// same values one by one. A noindex page gets robots and no canonical.
export function headTags(p: PageSeo): string {
  const url = canonicalUrl(p);
  return [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}" />`,
    p.indexable ? `<link rel="canonical" href="${url}" />` : `<meta name="robots" content="noindex, nofollow" />`,
    `<meta property="og:site_name" content="${esc(SITE_NAME)}" />`,
    `<meta property="og:title" content="${esc(p.title)}" />`,
    `<meta property="og:description" content="${esc(p.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SHARE_IMAGE}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(p.title)}" />`,
    `<meta name="twitter:description" content="${esc(p.description)}" />`,
    `<meta name="twitter:image" content="${SHARE_IMAGE}" />`,
  ].join("\n  ");
}

// Organization data for the home page. Only facts the site already states publicly
// (name, address, phone, email); no ratings, reviews or prices.
export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Apex Root Solutions LLC",
  url: `${SITE_ORIGIN}/`,
  logo: `${SITE_ORIGIN}/apex-logo.png`,
  email: "contact@apsoluts.com",
  telephone: "+1-310-849-6035",
  address: {
    "@type": "PostalAddress",
    streetAddress: "1732 Orlando Dr",
    addressLocality: "Cedar Hill",
    addressRegion: "TX",
    postalCode: "75104",
    addressCountry: "US",
  },
};
