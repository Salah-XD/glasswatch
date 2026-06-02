import { describe, it, expect } from "vitest";
import { detectTrackers } from "../src/detectors/trackers.js";

describe("detectTrackers", () => {
  it("returns third-party domains that are known trackers", () => {
    const result = detectTrackers(["doubleclick.net", "other.com", "hotjar.com"]);
    expect(result).toEqual(["doubleclick.net", "hotjar.com"]);
  });
  it("returns empty when none match", () => {
    expect(detectTrackers(["example.com"])).toEqual([]);
  });
});
