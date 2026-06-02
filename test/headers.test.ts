import { describe, it, expect } from "vitest";
import { gradeHeaders } from "../src/detectors/headers.js";

describe("gradeHeaders", () => {
  it("marks present, weak, and absent headers", () => {
    const result = gradeHeaders({
      "content-security-policy": "default-src 'self'",
      "strict-transport-security": "max-age=63072000",
      "x-content-type-options": "sniff", // wrong value -> weak
    });
    const byName = Object.fromEntries(result.map((h) => [h.name, h.status]));
    expect(byName["content-security-policy"]).toBe("present");
    expect(byName["strict-transport-security"]).toBe("present");
    expect(byName["x-content-type-options"]).toBe("weak");
    expect(byName["x-frame-options"]).toBe("absent");
    expect(byName["referrer-policy"]).toBe("absent");
    expect(byName["permissions-policy"]).toBe("absent");
  });

  it("marks CSP with unsafe-inline as weak", () => {
    const result = gradeHeaders({ "content-security-policy": "default-src 'self' 'unsafe-inline'" });
    expect(result.find((h) => h.name === "content-security-policy")?.status).toBe("weak");
  });
});
