import { describe, it, expect } from "vitest";
import { registrableDomain, classifyParty } from "../src/util/domains.js";

describe("registrableDomain", () => {
  it("extracts eTLD+1", () => {
    expect(registrableDomain("https://www.example.co.uk/path")).toBe("example.co.uk");
    expect(registrableDomain("https://cdn.shopify.com/a.js")).toBe("shopify.com");
  });
  it("returns null for IPs and invalid input", () => {
    expect(registrableDomain("http://127.0.0.1:3000")).toBeNull();
    expect(registrableDomain("not a url")).toBeNull();
  });
});

describe("classifyParty", () => {
  it("marks same registrable domain as 1st party", () => {
    expect(classifyParty("https://shop.example.com", "https://api.example.com/x")).toBe("1st");
  });
  it("marks different registrable domain as 3rd party", () => {
    expect(classifyParty("https://example.com", "https://cdn.other.com/x.js")).toBe("3rd");
  });
  it("defaults to 3rd party when either side is unresolvable", () => {
    expect(classifyParty("http://127.0.0.1", "https://example.com")).toBe("3rd");
  });
});
