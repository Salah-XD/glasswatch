import { createHash } from "node:crypto";
import type { RawCapture, ScriptEntry } from "../types.js";
import { classifyParty } from "../util/domains.js";

export function detectScripts(raw: RawCapture): ScriptEntry[] {
  return raw.scripts.map((s) => {
    let origin: string | null = null;
    if (s.url) {
      try {
        origin = new URL(s.url).origin;
      } catch {
        origin = null;
      }
    }
    return {
      url: s.url,
      inline: s.inline,
      origin,
      party: s.url ? classifyParty(raw.finalUrl, s.url) : "1st",
      sri: s.sri,
      hash: s.content ? createHash("sha256").update(s.content).digest("hex") : null,
    };
  });
}
