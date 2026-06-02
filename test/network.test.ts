import { describe, it, expect } from "vitest";
import { detectNetwork } from "../src/detectors/network.js";
import { makeRaw } from "./fixtures/raw.js";

describe("detectNetwork", () => {
  it("classifies requests and lists unique sorted third-party domains", () => {
    const raw = makeRaw({
      finalUrl: "https://example.com/",
      requests: [
        { url: "https://example.com/api", method: "GET", resourceType: "fetch" },
        { url: "https://cdn.other.com/a.js", method: "GET", resourceType: "script" },
        { url: "https://b.tracker.com/p", method: "POST", resourceType: "xhr" },
        { url: "https://www.other.com/b.js", method: "GET", resourceType: "script" },
      ],
    });
    const { thirdPartyDomains, requests } = detectNetwork(raw);
    expect(requests[0].party).toBe("1st");
    expect(requests[1].party).toBe("3rd");
    expect(thirdPartyDomains).toEqual(["other.com", "tracker.com"]); // unique + sorted
  });
});
