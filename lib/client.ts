/** Let a workspace with unsaved edits veto programmatic navigation. */
export function allowNavigation() {
  return window.dispatchEvent(new Event("sky-navigate", { cancelable: true }));
}
export class RequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly retryAt?: Date,
  ) {
    super(code);
  }
}
export async function request<T>(
  url: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(url, {
    method,
    signal,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code =
      data && typeof data === "object" && "code" in data && typeof data.code === "string"
        ? data.code
        : "REQUEST_FAILED";
    const wait = response.status === 429 ? Number(response.headers.get("Retry-After")) : 0;
    const retryAt =
      Number.isSafeInteger(wait) && wait > 0 && wait <= 86400
        ? new Date((Math.ceil(Date.now() / 1000) + wait) * 1000)
        : undefined;
    throw new RequestError(response.status, code, retryAt);
  }
  return data as T;
}
export function errorKey(error: unknown) {
  if (error instanceof RequestError) {
    if (error.status === 401) return "common.session";
    if (error.status === 429) return "common.rate";
    if (error.code === "VERSION_CONFLICT") return "projects.conflict";
    if (error.code === "LAST_ADMIN") return "settings.lastAdmin";
    if (error.status === 404) return "projects.missing";
    if (error.code === "ACCOUNT_SUSPENDED") return "auth.suspended";
  }
  return "common.network";
}

export function remember(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem("sky-" + key);
    else sessionStorage.setItem("sky-" + key, value);
  } catch {
    /* The active form still works in a private window. */
  }
}
export function recall(key: string) {
  try {
    return sessionStorage.getItem("sky-" + key);
  } catch {
    return null;
  }
}
export function clearDeviceDrafts() {
  try {
    for (const key of Object.keys(sessionStorage))
      if (key.startsWith("sky-")) sessionStorage.removeItem(key);
    localStorage.removeItem("sky-offer");
  } catch {
    /* Browser storage is disabled. */
  }
}
