import { describe, it, expect } from "vitest";
import { computeGrade, type GradeSignals } from "../src/detectors/grade.js";
import type { HeaderGrade } from "../src/types.js";

const allHeadersPresent: HeaderGrade[] = [
  { name: "content-security-policy", value: "x", status: "present" },
  { name: "strict-transport-security", value: "x", status: "present" },
  { name: "x-frame-options", value: "x", status: "present" },
  { name: "x-content-type-options", value: "nosniff", status: "present" },
  { name: "referrer-policy", value: "x", status: "present" },
  { name: "permissions-policy", value: "x", status: "present" },
];

function signals(overrides: Partial<GradeSignals> = {}): GradeSignals {
  return {
    headers: allHeadersPresent,
    thirdPartyDomainCount: 0,
    vulnerabilities: [],
    insecureCookieCount: 0,
    thirdPartyScriptsWithoutSri: 0,
    ...overrides,
  };
}

describe("computeGrade", () => {
  it("gives a clean site an A with score 100 and no factors", () => {
    const g = computeGrade(signals());
    expect(g.letter).toBe("A");
    expect(g.score).toBe(100);
    expect(g.factors).toEqual([]);
  });

  it("deducts for a missing CSP and records the factor", () => {
    const headers = allHeadersPresent.map((h) =>
      h.name === "content-security-policy" ? { ...h, status: "absent" as const } : h
    );
    const g = computeGrade(signals({ headers }));
    expect(g.score).toBe(80);
    expect(g.factors.map((f) => f.id)).toContain("csp-missing");
  });

  it("never scores below 0 and grades F when severely deducted", () => {
    const g = computeGrade(
      signals({
        headers: allHeadersPresent.map((h) => ({ ...h, status: "absent" as const })),
        vulnerabilities: [
          { library: "jquery", version: "1.0", severity: "high", advisoryId: "X" },
          { library: "lodash", version: "1.0", severity: "high", advisoryId: "Y" },
        ],
        thirdPartyDomainCount: 40,
      })
    );
    expect(g.score).toBeGreaterThanOrEqual(0);
    expect(g.letter).toBe("F");
  });
});
