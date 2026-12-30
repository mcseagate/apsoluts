// Vibe (vibe.co) streaming-TV ad pixel. It is third-party code that can read whatever is
// on the page, address included, so it is loaded only where that is harmless:
//
//   - on the live site, not on previews or localhost;
//   - on public pages. A tab that was opened on any other page never loads it, because
//     /invoice, /confirm and /unsubscribe carry a secret token in the URL;
//   - not for browsers sending Global Privacy Control;
//   - not in a browser holding an admin sign-in, whose screens list customer details.
//
// The privacy policy describes this. Keep the two in step.

const PIXEL_ID = "YZHh5E";
const SCRIPT_URL = "https://s.vibe.co/vbpx.js";
const LIVE_HOSTS = ["www.apsoluts.com", "apsoluts.com"];
const ADMIN_TOKEN_KEY = "apsoluts_admin_token";

type Vbpx = {
  (...args: unknown[]): void;
  process?: (...args: unknown[]) => void;
  queue: unknown[];
  b: number;
};

export type PixelWindow = {
  vbpx?: Vbpx;
  location: { hostname: string };
  navigator: { globalPrivacyControl?: boolean };
  localStorage: { getItem(key: string): string | null };
  document: Pick<Document, "createElement" | "head">;
};

// Vibe's snippet, unrolled: a stub that queues calls until vbpx.js arrives.
const load = (win: PixelWindow) => {
  const stub = function () {
    // vbpx.js reads the queued `arguments` objects, so they are passed on as they are.
    // eslint-disable-next-line prefer-rest-params
    if (stub.process) Reflect.apply(stub.process, stub, arguments);
    // eslint-disable-next-line prefer-rest-params
    else stub.queue.push(arguments);
  } as Vbpx;
  stub.queue = [];
  stub.b = Date.now();
  win.vbpx = stub;

  const script = win.document.createElement("script");
  script.async = true;
  script.src = SCRIPT_URL;
  win.document.head.appendChild(script);

  stub("init", PIXEL_ID);
};

// One tracker per tab. `isPublic` says whether a path may be measured.
export const createPixel = (isPublic: (path: string) => boolean) => {
  let blocked: boolean | undefined; // decided by the first page the tab shows
  let lastPath = "";

  return (win: PixelWindow, path: string) => {
    blocked ??= !isPublic(path);
    if (blocked || !isPublic(path) || path === lastPath) return;
    if (!LIVE_HOSTS.includes(win.location.hostname)) return;
    if (win.navigator.globalPrivacyControl) return;
    try {
      if (win.localStorage.getItem(ADMIN_TOKEN_KEY)) return;
    } catch {
      // Storage can be unavailable (strict privacy modes); then there is no admin sign-in.
    }

    lastPath = path;
    if (!win.vbpx) load(win);
    win.vbpx!("event", "page_view");
  };
};
