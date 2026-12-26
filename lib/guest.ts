import { inputSchema, type CalcInput } from "./calc";
import { recall, remember } from "./client";

// Keep only a valid input for a verification link that may open in a different tab.
const KEY = "sky-offer";
const MAX_AGE = 2 * 60 * 60 * 1000;
export function offerCalculation(input: CalcInput | null) {
  const value = input ? JSON.stringify({ input, expires: Date.now() + MAX_AGE }) : null;
  remember("offer", value);
  try {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
  } catch {
    /* Same-tab recovery still works. */
  }
}
export function offeredCalculation(): CalcInput | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = recall("offer");
  }
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    const parsed = inputSchema.safeParse(value.input);
    if (parsed.success && typeof value.expires === "number" && value.expires > Date.now())
      return parsed.data;
  } catch {
    /* Discard unsupported or expired browser data. */
  }
  offerCalculation(null);
  return null;
}
