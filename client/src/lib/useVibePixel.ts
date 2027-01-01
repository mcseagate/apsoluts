import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { routeFor } from "@/data/seo";
import { createPixel, type PixelWindow } from "@/lib/pixel";

// The public pages are the ones search engines may index (src/data/seo.ts).
const track = createPixel((path) => routeFor(path).indexable);

// Mounted once inside the router: one page view per public page, including pages reached
// without a reload.
export function useVibePixel() {
  const { pathname } = useLocation();
  useEffect(() => {
    track(window as unknown as PixelWindow, pathname);
  }, [pathname]);
}
