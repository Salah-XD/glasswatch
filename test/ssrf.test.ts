import { describe, it, expect } from "vitest";
import { isPrivateIp, assertUrlIsPublic, SsrfError } from "../src/util/ssrf.js";

describe("isPrivateIp", () => {
  it("flags loopback, private, link-local, metadata, unspecified", () => {
    for (const ip of ["127.0.0.1", "10.0.0.5", "192.168.1.1", "172.16.0.1", "169.254.169.254", "0.0.0.0", "::1"]) {
      expect(isPrivateIp(ip)).toBe(true);
    }
  });
  it("flags IPv4-mapped IPv6 loopback", () => {
    expect(isPrivateIp("::ffff:127.0.0.1")).toBe(true);
  });
  it("allows public addresses", () => {
    expect(isPrivateIp("8.8.8.8")).toBe(false);
    expect(isPrivateIp("1.1.1.1")).toBe(false);
  });
  it("treats unparseable as unsafe", () => {
    expect(isPrivateIp("garbage")).toBe(true);
  });
});

describe("assertUrlIsPublic", () => {
  it("rejects non-http(s) schemes", async () => {
    await expect(assertUrlIsPublic("file:///etc/passwd")).rejects.toBeInstanceOf(SsrfError);
    await expect(assertUrlIsPublic("ftp://example.com")).rejects.toBeInstanceOf(SsrfError);
  });
  it("rejects localhost and private IP literals", async () => {
    await expect(assertUrlIsPublic("http://localhost/")).rejects.toBeInstanceOf(SsrfError);
    await expect(assertUrlIsPublic("http://127.0.0.1/")).rejects.toBeInstanceOf(SsrfError);
    await expect(assertUrlIsPublic("http://169.254.169.254/latest/meta-data")).rejects.toBeInstanceOf(SsrfError);
  });
  it("rejects invalid URLs", async () => {
    await expect(assertUrlIsPublic("http://")).rejects.toBeInstanceOf(SsrfError);
  });
  it("allows a public IP literal", async () => {
    await expect(assertUrlIsPublic("http://8.8.8.8/")).resolves.toBeUndefined();
  });
  it("rejects IPv6-literal and trailing-dot and credentialed private targets", async () => {
    await expect(assertUrlIsPublic("http://localhost./")).rejects.toBeInstanceOf(SsrfError);
    await expect(assertUrlIsPublic("http://[::1]/")).rejects.toBeInstanceOf(SsrfError);
    await expect(assertUrlIsPublic("http://[fe80::1]/")).rejects.toBeInstanceOf(SsrfError);
    await expect(assertUrlIsPublic("http://[::ffff:127.0.0.1]/")).rejects.toBeInstanceOf(SsrfError);
    await expect(assertUrlIsPublic("http://example.com@192.168.1.1/")).rejects.toBeInstanceOf(SsrfError);
  });

  it("allows a public IPv6 literal", async () => {
    await expect(assertUrlIsPublic("http://[2600::1]/")).resolves.toBeUndefined();
  });
});
