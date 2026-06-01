import { getDomain } from "tldts";
import type { Party } from "../types.js";

export function registrableDomain(url: string): string | null {
  try {
    return getDomain(url) ?? null;
  } catch {
    return null;
  }
}

export function classifyParty(targetUrl: string, otherUrl: string): Party {
  const a = registrableDomain(targetUrl);
  const b = registrableDomain(otherUrl);
  if (!a || !b) return "3rd";
  return a === b ? "1st" : "3rd";
}
