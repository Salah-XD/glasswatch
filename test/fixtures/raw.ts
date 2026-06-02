import type { RawCapture } from "../../src/types.js";

export function makeRaw(overrides: Partial<RawCapture> = {}): RawCapture {
  return {
    url: "https://shop.example.com/",
    finalUrl: "https://shop.example.com/",
    scannedAt: "2026-06-02T00:00:00.000Z",
    mainStatus: 200,
    mainResponseHeaders: {},
    requests: [],
    responses: [],
    scripts: [],
    cookies: [],
    globals: [],
    libraryVersions: {},
    metaGenerator: null,
    errors: [],
    ...overrides,
  };
}
