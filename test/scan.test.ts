import { describe, it, expect } from "vitest";
import { assemble } from "../src/scan.js";
import { makeRaw } from "./fixtures/raw.js";
import { SCHEMA_VERSION } from "../src/types.js";

describe("assemble", () => {
  it("builds a complete ScanResult from a RawCapture", () => {
    const raw = makeRaw({
      finalUrl: "https://example.com/",
      mainResponseHeaders: { "content-security-policy": "default-src 'self'" },
      scripts: [{ url: "https://cdn.other.com/x.js", inline: false, content: null, sri: false }],
      requests: [{ url: "https://www.doubleclick.net/p", method: "GET", resourceType: "script" }],
      libraryVersions: { jquery: "1.11.0" },
    });
    const result = assemble(raw);
    expect(result.schemaVersion).toBe(SCHEMA_VERSION);
    expect(result.finalUrl).toBe("https://example.com/");
    expect(result.trackers).toContain("doubleclick.net");
    expect(result.vulnerabilities[0].library).toBe("jquery");
    expect(result.scripts).toHaveLength(1);
    expect(result.grade.letter).toMatch(/[A-F]/);
    // a 3rd-party script without SRI should be reflected in grade factors
    expect(result.grade.factors.some((f) => f.id === "sri")).toBe(true);
  });
});
