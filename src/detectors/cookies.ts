import type { CookieEntry, RawCapture } from "../types.js";
import { classifyParty } from "../util/domains.js";

export function detectCookies(raw: RawCapture): CookieEntry[] {
  return raw.cookies.map((c) => {
    const bareDomain = c.domain.replace(/^\./, "");
    return {
      name: c.name,
      domain: c.domain,
      party: classifyParty(raw.finalUrl, `https://${bareDomain}`),
      httpOnly: c.httpOnly,
      secure: c.secure,
      sameSite: c.sameSite,
    };
  });
}
