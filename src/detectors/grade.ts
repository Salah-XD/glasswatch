import type { GradeFactor, GradeResult, HeaderGrade, VulnEntry } from "../types.js";

export interface GradeSignals {
  headers: HeaderGrade[];
  thirdPartyDomainCount: number;
  vulnerabilities: VulnEntry[];
  insecureCookieCount: number;
  thirdPartyScriptsWithoutSri: number;
}

export function computeGrade(s: GradeSignals): GradeResult {
  const factors: GradeFactor[] = [];
  const find = (name: string) => s.headers.find((h) => h.name === name);

  const csp = find("content-security-policy");
  if (csp?.status === "absent") factors.push({ id: "csp-missing", label: "No Content-Security-Policy", impact: 20 });
  else if (csp?.status === "weak") factors.push({ id: "csp-weak", label: "Weak CSP (unsafe-inline/eval)", impact: 10 });

  const hsts = find("strict-transport-security");
  if (hsts && hsts.status !== "present") factors.push({ id: "hsts", label: "Missing or weak HSTS", impact: 8 });

  if (s.vulnerabilities.length > 0) {
    factors.push({
      id: "vulns",
      label: `${s.vulnerabilities.length} known-vulnerable library version(s)`,
      impact: Math.min(30, s.vulnerabilities.length * 15),
    });
  }

  if (s.thirdPartyDomainCount > 10) {
    factors.push({
      id: "many-3p",
      label: `High third-party count (${s.thirdPartyDomainCount})`,
      impact: Math.min(15, s.thirdPartyDomainCount - 10),
    });
  }

  if (s.insecureCookieCount > 0) {
    factors.push({
      id: "cookies",
      label: `${s.insecureCookieCount} insecure cookie(s)`,
      impact: Math.min(10, s.insecureCookieCount * 3),
    });
  }

  if (s.thirdPartyScriptsWithoutSri > 0) {
    factors.push({
      id: "sri",
      label: `${s.thirdPartyScriptsWithoutSri} third-party script(s) without SRI`,
      impact: Math.min(15, s.thirdPartyScriptsWithoutSri * 3),
    });
  }

  const deduction = factors.reduce((sum, f) => sum + f.impact, 0);
  const score = Math.max(0, 100 - deduction);
  const letter = score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";
  return { letter, score, factors };
}
