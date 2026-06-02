import type { NetworkEntry, RawCapture } from "../types.js";
import { classifyParty, registrableDomain } from "../util/domains.js";

export function detectNetwork(raw: RawCapture): {
  thirdPartyDomains: string[];
  requests: NetworkEntry[];
} {
  const requests: NetworkEntry[] = raw.requests.map((r) => ({
    url: r.url,
    method: r.method,
    resourceType: r.resourceType,
    domain: registrableDomain(r.url) ?? "",
    party: classifyParty(raw.finalUrl, r.url),
  }));

  const thirdPartyDomains = [
    ...new Set(requests.filter((r) => r.party === "3rd" && r.domain).map((r) => r.domain)),
  ].sort();

  return { thirdPartyDomains, requests };
}
