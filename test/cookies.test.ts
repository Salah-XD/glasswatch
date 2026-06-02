import { describe, it, expect } from "vitest";
import { detectCookies } from "../src/detectors/cookies.js";
import { makeRaw } from "./fixtures/raw.js";

describe("detectCookies", () => {
  it("maps cookies and classifies party by domain", () => {
    const raw = makeRaw({
      finalUrl: "https://example.com/",
      cookies: [
        { name: "sid", domain: ".example.com", httpOnly: true, secure: true, sameSite: "Lax" },
        { name: "_ga", domain: ".doubleclick.net", httpOnly: false, secure: false, sameSite: "None" },
      ],
    });
    const result = detectCookies(raw);
    expect(result[0]).toMatchObject({ name: "sid", party: "1st", secure: true });
    expect(result[1]).toMatchObject({ name: "_ga", party: "3rd", secure: false });
  });
});
