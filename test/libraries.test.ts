import { describe, it, expect } from "vitest";
import { detectLibraries } from "../src/detectors/libraries.js";
import { makeRaw } from "./fixtures/raw.js";

describe("detectLibraries", () => {
  it("lists libraries from versions and flags known-vulnerable ones", () => {
    const raw = makeRaw({ libraryVersions: { jquery: "1.11.0", react: "18.2.0" } });
    const { libraries, vulnerabilities } = detectLibraries(raw);
    expect(libraries).toEqual(
      expect.arrayContaining([
        { name: "jquery", version: "1.11.0" },
        { name: "react", version: "18.2.0" },
      ])
    );
    expect(vulnerabilities).toEqual([
      { library: "jquery", version: "1.11.0", severity: "medium", advisoryId: "CVE-2020-11022" },
    ]);
  });

  it("reports no vulnerabilities for up-to-date versions", () => {
    const raw = makeRaw({ libraryVersions: { jquery: "3.7.1" } });
    expect(detectLibraries(raw).vulnerabilities).toEqual([]);
  });
});
