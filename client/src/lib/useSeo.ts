import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { SHARE_IMAGE, SITE_NAME, canonicalUrl, routeFor, type PageSeo } from "@/data/seo";

const upsertMeta = (attr: "name" | "property", key: string, content: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

const removeTag = (selector: string) => document.head.querySelector(selector)?.remove();

// Sets the page's title, description, canonical or robots tag, and social tags. The
// static copy of these tags that crawlers read is written at build time from the same
// data, so this only has to keep them right as the visitor navigates. It sets values
// rather than restoring old ones: the next route sets its own.
export function applySeo(page: PageSeo) {
  const url = canonicalUrl(page);
  document.title = page.title;
  upsertMeta("name", "description", page.description);
  upsertMeta("property", "og:site_name", SITE_NAME);
  upsertMeta("property", "og:title", page.title);
  upsertMeta("property", "og:description", page.description);
  upsertMeta("property", "og:type", "website");
  upsertMeta("property", "og:url", url);
  upsertMeta("property", "og:image", SHARE_IMAGE);
  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", page.title);
  upsertMeta("name", "twitter:description", page.description);
  upsertMeta("name", "twitter:image", SHARE_IMAGE);

  if (page.indexable) {
    removeTag('meta[name="robots"]');
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = url;
  } else {
    removeTag('link[rel="canonical"]');
    upsertMeta("name", "robots", "noindex, nofollow");
  }
}

// Mounted once inside the router: looks up the current path in the route list
// (src/data/seo.ts) and applies its metadata, so no page has to set its own title.
export function useRouteSeo() {
  const { pathname } = useLocation();
  useEffect(() => {
    applySeo(routeFor(pathname));
  }, [pathname]);
}
