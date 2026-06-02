import { describe, it, expect } from "vitest";
import { assemble } from "../src/scan.js";
import { makeRaw } from "./fixtures/raw.js";
import { SCHEMA_VERSION } from "../src/types.js";
import { startFixtureServer, startBusyFixtureServer } from "./fixtures/server.js";
import { scan } from "../src/scan.js";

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

describe("scan (integration, real browser)", () => {
  it("scans a local fixture page and returns a populated ScanResult", async () => {
    const fixture = await startFixtureServer();
    try {
      const result = await scan(fixture.url, { enforceSsrfGuard: false });
      expect(result.finalUrl).toContain("127.0.0.1");
      expect(result.headers.find((h) => h.name === "content-security-policy")?.status).toBe("present");
      expect(result.scripts.length).toBeGreaterThanOrEqual(2);
      expect(result.libraries.some((l) => l.name === "jquery" && l.version === "1.11.0")).toBe(true);
      expect(result.vulnerabilities.some((v) => v.library === "jquery")).toBe(true);
      expect(["A", "B", "C", "D", "F"]).toContain(result.grade.letter);
      expect(result.errors).toEqual([]);
    } finally {
      await fixture.close();
    }
  });

  it("rejects private targets when the SSRF guard is enforced", async () => {
    await expect(scan("http://127.0.0.1/", { enforceSsrfGuard: true })).rejects.toThrow();
  });

  it("does not report a timeout when the page never reaches network-idle", async () => {
    const fixture = await startBusyFixtureServer();
    try {
      const result = await scan(fixture.url, {
        enforceSsrfGuard: false,
        timeoutMs: 5_000,
        settleMs: 1_500,
      });
      // The page never idles; the scan must still complete cleanly with the main
      // document captured, not fail with a navigation timeout.
      expect(result.errors.some((e) => /timeout/i.test(e))).toBe(false);
      expect(result.finalUrl).toContain("127.0.0.1");
      expect(result.headers.find((h) => h.name === "content-security-policy")?.status).toBe("present");
    } finally {
      await fixture.close();
    }
  });
});
