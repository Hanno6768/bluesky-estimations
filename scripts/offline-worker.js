/* Keep the offline cache limited to immutable assets and guest-only documents.
   No API response, project data, RSC stream or authenticated HTML is cached. */
const prefix = "sky-site-";
const name = prefix + "__RELEASE__";
const asset = (url) =>
  url.origin === self.location.origin &&
  (/^\/_next\/static\//.test(url.pathname) ||
    /^\/(art|brand)\/[^/]+\.(svg|png|webp|avif)$/.test(url.pathname));
let preparing;
async function fetchAsset(cache, url) {
  const found = await cache.match(url);
  if (found) return found;
  const response = await fetch(url, { credentials: "omit" });
  if (response.ok && response.type === "basic" && !response.redirected)
    await cache.put(url, response.clone());
  return response;
}
async function warmGuest() {
  const cache = await caches.open(name);
  const assets = new Set([
    "/brand/mark.svg",
    "/brand/favicon.svg",
    ...["en", "ar"].flatMap((locale) =>
      ["light", "dark"].map((theme) => "/brand/compact-" + locale + "-" + theme + ".svg"),
    ),
    "/brand/icon-192.png",
    "/brand/icon-512.png",
    ...["concrete", "building", "plastering", "painting", "tiling"].map(
      (k) => "/art/" + k + ".svg",
    ),
  ]);
  const pages = await Promise.all(
    ["en", "ar"].map(async (locale) => {
      const url = "/" + locale + "/quick";
      const page = await fetch(url, {
        credentials: "omit",
        cache: "no-store",
        headers: { Accept: "text/html" },
      });
      if (!page.ok || page.redirected || !page.headers.get("Content-Type")?.includes("text/html"))
        throw new Error("Guest page unavailable");
      const html = await page.clone().text();
      if (!html.includes('data-offline="guest"')) throw new Error("Unexpected account document");
      for (const match of html.matchAll(
        /(?:\/|\b)_next\/static\/[a-zA-Z0-9._%/\-\[\]()]+?\.(?:js|woff2|css)(?:\?[^"'<>\\\s]+)?/g,
      )) {
        const file = new URL(match[0], self.location.origin);
        if (asset(file)) assets.add(file.href);
      }
      return { url, page };
    }),
  );
  await Promise.all(
    [...assets].map(async (url) => {
      const response = await fetchAsset(cache, url);
      if (!response.ok) throw new Error("Missing offline asset");
      if (response.ok && response.headers.get("Content-Type")?.includes("text/css")) {
        const css = await response.text();
        const fonts = [...css.matchAll(/url\(["']?([^)'"\s]+\.woff2)["']?\)/g)].map(
          (m) => new URL(m[1], response.url),
        );
        await Promise.all(fonts.filter(asset).map((u) => fetchAsset(cache, u.href)));
      }
    }),
  );
  for (const { url, page } of pages) await cache.put(url, page);
}
function prepare() {
  if (!preparing)
    preparing = warmGuest().finally(() => {
      preparing = undefined;
    });
  return preparing;
}
self.addEventListener("install", (event) =>
  event.waitUntil(prepare().then(() => self.skipWaiting())),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(prefix) && key !== name)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (asset(url)) {
    event.respondWith(
      caches
        .open(name)
        .then((cache) => fetchAsset(cache, req.url))
        .catch(() => fetch(req)),
    );
    return;
  }
  if (req.mode !== "navigate") return;
  const match = url.pathname.match(/^\/(en|ar)\/quick\/?$/);
  if (match)
    event.respondWith(
      fetch(req).catch(async () => {
        const page = await caches.match("/" + match[1] + "/quick");
        if (page) return page;
        return Response.error();
      }),
    );
  else if (/^\/(?:en|ar)?\/?$/.test(url.pathname)) {
    event.respondWith(
      fetch(req).catch(() =>
        Response.redirect(url.origin + (url.pathname.startsWith("/ar") ? "/ar" : "/en") + "/quick"),
      ),
    );
  }
});
