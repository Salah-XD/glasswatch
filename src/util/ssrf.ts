import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";

export class SsrfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfError";
  }
}

const BLOCKED_HOSTNAMES = new Set(["localhost", "localhost.", "localhost.localdomain", ""]);

/** True if the IP is anything other than a public unicast address (or is unparseable). */
export function isPrivateIp(ip: string): boolean {
  let addr: ipaddr.IPv4 | ipaddr.IPv6;
  try {
    addr = ipaddr.parse(ip);
  } catch {
    return true; // unparseable -> treat as unsafe
  }
  if (addr.kind() === "ipv6") {
    const v6 = addr as ipaddr.IPv6;
    if (v6.isIPv4MappedAddress()) {
      return isPrivateIp(v6.toIPv4Address().toString());
    }
  }
  return addr.range() !== "unicast";
}

export async function assertUrlIsPublic(rawUrl: string): Promise<void> {
  let u: URL;
  try {
    u = new URL(rawUrl);
  } catch {
    throw new SsrfError("Invalid URL");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new SsrfError("Only http(s) URLs are allowed");
  }
  const host = u.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(host)) {
    throw new SsrfError("Host is not allowed");
  }
  const ipLiteral = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  if (ipaddr.isValid(ipLiteral)) {
    if (isPrivateIp(ipLiteral)) throw new SsrfError("Target resolves to a non-public address");
    return;
  }
  let results: Array<{ address: string }>;
  try {
    results = await lookup(host, { all: true });
  } catch {
    throw new SsrfError("Host did not resolve");
  }
  if (results.length === 0) throw new SsrfError("Host did not resolve");
  for (const r of results) {
    if (isPrivateIp(r.address)) {
      throw new SsrfError("Target resolves to a non-public address");
    }
  }
}
