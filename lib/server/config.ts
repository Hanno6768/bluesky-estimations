import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isIPv4 } from "node:net";
import { join, resolve } from "node:path";

export function localDataDir() {
  return resolve(/*turbopackIgnore: true*/ process.env.LOCAL_DATA_DIR || ".local");
}

/** A bundled production build must opt in explicitly, e.g. a local Playwright run. */
export function localMode() {
  return (
    !process.env.VERCEL &&
    !process.env.DATABASE_URL &&
    !process.env.DATABASE_URL_UNPOOLED &&
    (process.env.NODE_ENV !== "production" || process.env.LOCAL_DEVELOPMENT === "1")
  );
}

export function appOrigin(): string {
  const address =
    process.env.BETTER_AUTH_URL ||
    (localMode() ? `http://localhost:${process.env.PORT || 3000}` : "");
  if (!address) throw new Error("Set BETTER_AUTH_URL to the public HTTPS origin.");
  const url = new URL(address);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  // A Wi-Fi preview must explicitly name one private host and use its own local data.
  // Never derive the trusted origin from an incoming request.
  const lanPreview =
    localMode() &&
    process.env.LOCAL_DEVELOPMENT === "1" &&
    process.env.LOCAL_LAN_PREVIEW === url.hostname &&
    localDataDir() === resolve(".local/lan-preview") &&
    isIPv4(url.hostname) &&
    /^(?:10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)/.test(url.hostname);
  if (
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password ||
    (localMode() && !loopback && !lanPreview) ||
    (url.protocol !== "https:" &&
      !(url.protocol === "http:" && (loopback || lanPreview) && !process.env.VERCEL))
  ) {
    throw new Error("BETTER_AUTH_URL must be an HTTPS origin or an approved local address.");
  }
  return url.origin;
}

// Generate once per local development database. Never use a shared default secret.
export function authSecret(): string {
  const configured = process.env.BETTER_AUTH_SECRET;
  if (configured && configured.trim().length >= 32) return configured;
  if (configured || !localMode()) {
    throw new Error("Set BETTER_AUTH_SECRET to a random secret of at least 32 characters.");
  }
  const directory = localDataDir();
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const filename = join(directory, "auth-secret");
  try {
    writeFileSync(filename, randomBytes(48).toString("base64url"), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  const secret = readFileSync(filename, "utf8").trim();
  if (secret.length < 32) throw new Error("Invalid local auth secret.");
  return secret;
}

export function googleEnabled() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}
