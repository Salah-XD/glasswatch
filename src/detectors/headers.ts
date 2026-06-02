import type { HeaderGrade, HeaderStatus } from "../types.js";

interface Policy {
  name: string;
  weakIf?: (value: string) => boolean;
}

const POLICIES: Policy[] = [
  { name: "content-security-policy", weakIf: (v) => /unsafe-inline|unsafe-eval/i.test(v) },
  {
    name: "strict-transport-security",
    weakIf: (v) => {
      const m = v.match(/max-age=(\d+)/i);
      return !m || Number(m[1]) < 15552000; // < 180 days
    },
  },
  { name: "x-frame-options" },
  { name: "x-content-type-options", weakIf: (v) => v.trim().toLowerCase() !== "nosniff" },
  { name: "referrer-policy" },
  { name: "permissions-policy" },
];

export function gradeHeaders(headers: Record<string, string>): HeaderGrade[] {
  const lower: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) lower[k.toLowerCase()] = v;

  return POLICIES.map(({ name, weakIf }) => {
    const value = lower[name] ?? null;
    let status: HeaderStatus;
    if (value === null) status = "absent";
    else if (weakIf && weakIf(value)) status = "weak";
    else status = "present";
    return { name, value, status };
  });
}
