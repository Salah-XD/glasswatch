import semver from "semver";
import type { LibraryEntry, RawCapture, VulnEntry } from "../types.js";
import vulnDb from "../../data/known-vulns.json";

interface VulnRule {
  name: string;
  range: string;
  severity: string;
  advisoryId: string;
}

const RULES = vulnDb as VulnRule[];

export function detectLibraries(raw: RawCapture): {
  libraries: LibraryEntry[];
  vulnerabilities: VulnEntry[];
} {
  const libraries: LibraryEntry[] = Object.entries(raw.libraryVersions).map(([name, version]) => ({
    name,
    version: version || null,
  }));

  const vulnerabilities: VulnEntry[] = [];
  for (const lib of libraries) {
    if (!lib.version) continue;
    const coerced = semver.coerce(lib.version);
    if (!coerced) continue;
    for (const rule of RULES) {
      if (rule.name === lib.name && semver.satisfies(coerced, rule.range)) {
        vulnerabilities.push({
          library: lib.name,
          version: lib.version,
          severity: rule.severity,
          advisoryId: rule.advisoryId,
        });
      }
    }
  }

  return { libraries, vulnerabilities };
}
