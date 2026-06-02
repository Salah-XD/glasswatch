import { describe, it, expect } from "vitest";
import { detectTech } from "../src/detectors/techstack.js";
import { makeRaw } from "./fixtures/raw.js";

describe("detectTech", () => {
  it("detects via globals and script URLs with confidence", () => {
    const raw = makeRaw({
      globals: ["React", "__REACT_DEVTOOLS_GLOBAL_HOOK__"],
      requests: [
        { url: "https://example.com/_next/static/x.js", method: "GET", resourceType: "script" },
        { url: "https://www.googletagmanager.com/gtm.js", method: "GET", resourceType: "script" },
      ],
    });
    const names = detectTech(raw).map((t) => t.name);
    expect(names).toContain("React");
    expect(names).toContain("Next.js");
    expect(names).toContain("Google Tag Manager");
    const react = detectTech(raw).find((t) => t.name === "React")!;
    expect(react.confidence).toBeGreaterThan(0);
    expect(react.confidence).toBeLessThanOrEqual(1);
  });

  it("detects via meta generator", () => {
    const raw = makeRaw({ metaGenerator: "WordPress 6.5" });
    expect(detectTech(raw).map((t) => t.name)).toContain("WordPress");
  });
});
