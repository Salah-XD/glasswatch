import type { RawCapture, TechEntry } from "../types.js";
import fingerprints from "../../data/fingerprints.json";

interface Fingerprint {
  name: string;
  category: string;
  globals?: string[];
  scriptUrl?: string;
  meta?: string;
}

const FINGERPRINTS = fingerprints as unknown as Fingerprint[];

export function detectTech(raw: RawCapture): TechEntry[] {
  const globalSet = new Set(raw.globals);
  const scriptUrls = raw.requests.map((r) => r.url);
  const results: TechEntry[] = [];

  for (const fp of FINGERPRINTS) {
    let signals = 0;
    let possible = 0;

    if (fp.globals) {
      possible++;
      if (fp.globals.some((g) => globalSet.has(g))) signals++;
    }
    if (fp.scriptUrl) {
      possible++;
      if (scriptUrls.some((u) => u.includes(fp.scriptUrl!))) signals++;
    }
    if (fp.meta) {
      possible++;
      if (raw.metaGenerator?.includes(fp.meta)) signals++;
    }

    if (signals > 0 && possible > 0) {
      results.push({
        name: fp.name,
        category: fp.category,
        confidence: Math.round((signals / possible) * 100) / 100,
      });
    }
  }

  return results;
}
