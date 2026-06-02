import type { RawCapture, ScanResult } from "./types.js";
import { SCHEMA_VERSION } from "./types.js";
import { detectScripts } from "./detectors/scripts.js";
import { detectNetwork } from "./detectors/network.js";
import { gradeHeaders } from "./detectors/headers.js";
import { detectCookies } from "./detectors/cookies.js";
import { detectTrackers } from "./detectors/trackers.js";
import { detectLibraries } from "./detectors/libraries.js";
import { detectTech } from "./detectors/techstack.js";
import { computeGrade } from "./detectors/grade.js";

export function assemble(raw: RawCapture): ScanResult {
  const scripts = detectScripts(raw);
  const network = detectNetwork(raw);
  const headers = gradeHeaders(raw.mainResponseHeaders);
  const cookies = detectCookies(raw);
  const trackers = detectTrackers(network.thirdPartyDomains);
  const { libraries, vulnerabilities } = detectLibraries(raw);
  const techStack = detectTech(raw);

  const grade = computeGrade({
    headers,
    thirdPartyDomainCount: network.thirdPartyDomains.length,
    vulnerabilities,
    insecureCookieCount: cookies.filter((c) => !c.secure).length,
    thirdPartyScriptsWithoutSri: scripts.filter((s) => s.party === "3rd" && s.url && !s.sri).length,
  });

  return {
    schemaVersion: SCHEMA_VERSION,
    url: raw.url,
    finalUrl: raw.finalUrl,
    scannedAt: raw.scannedAt,
    scripts,
    network,
    headers,
    cookies,
    trackers,
    libraries,
    vulnerabilities,
    techStack,
    grade,
    errors: raw.errors,
  };
}
