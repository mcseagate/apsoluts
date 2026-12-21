// Server-side entry used only by the build (scripts/prerender.mjs): turns a route into
// HTML so the page's headings, copy and links are in the file crawlers fetch, before
// any JavaScript runs. The browser still mounts the normal app over it (main.tsx).
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppRoutes } from "./App";

export function render(url: string): string {
  return renderToString(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <StaticRouter location={url}>
          <AppRoutes />
        </StaticRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

export { routes, notFoundSeo, headTags, organizationJsonLd, canonicalUrl, SITE_ORIGIN } from "./data/seo";
