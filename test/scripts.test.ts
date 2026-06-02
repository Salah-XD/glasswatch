import { describe, it, expect } from "vitest";
import { detectScripts } from "../src/detectors/scripts.js";
import { makeRaw } from "./fixtures/raw.js";

describe("detectScripts", () => {
  it("classifies party, origin, sri, and hashes inline content", () => {
    const raw = makeRaw({
      finalUrl: "https://shop.example.com/",
      scripts: [
        { url: "https://shop.example.com/app.js", inline: false, content: null, sri: false },
        { url: "https://cdn.other.com/lib.js", inline: false, content: null, sri: true },
        { url: null, inline: true, content: "console.log(1)", sri: false },
      ],
    });
    const result = detectScripts(raw);
    expect(result[0]).toMatchObject({ party: "1st", origin: "https://shop.example.com", sri: false });
    expect(result[1]).toMatchObject({ party: "3rd", origin: "https://cdn.other.com", sri: true });
    expect(result[2].inline).toBe(true);
    expect(result[2].party).toBe("1st");
    expect(result[2].hash).toMatch(/^[a-f0-9]{64}$/); // sha256 hex of inline body
  });
});
