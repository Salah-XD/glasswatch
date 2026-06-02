import type { RawCapture, ScanResult } from "./types.js";
import { SCHEMA_VERSION } from "./types.js";
import { detectScripts } from "./detectors/scripts.js";
import { detectNetwork } from "./detectors/network.js";
import { gradeHeaders } from "./detectors/headers.js";
import { detectCookies } from "./detectors/cookies.js";
import { detectTrackers } from "./detectors/trackers.js";
import { detectLibraries } from "./detectors/libraries.js";
import { detectTech } from "./detectors/techstack.js";
import { computeGrade } from "./detectors/grade.js";
import { chromium, type Browser } from "playwright";
import { assertUrlIsPublic } from "./util/ssrf.js";
import type { RawCookie, RawRequest, RawResponse, RawScript } from "./types.js";

export interface ScanOptions {
  /** Hard cap for the initial navigation (page load). Default 45s. */
  timeoutMs?: number;
  /**
   * After the document loads, how long to keep capturing while waiting for the
   * network to go quiet. Best-effort: many real sites (analytics beacons, live
   * dashboards) never reach network-idle, so this is a bounded window, not a
   * requirement — when it elapses the scan proceeds with what it captured.
   * Default 8s.
   */
  settleMs?: number;
  /** When true, refuse to scan private/loopback/metadata targets. Hosted deployments MUST pass true. */
  enforceSsrfGuard?: boolean;
}

// The list of window globals we probe for tech-stack/library fingerprinting.
const CANDIDATE_GLOBALS = [
  "React",
  "__REACT_DEVTOOLS_GLOBAL_HOOK__",
  "Vue",
  "__VUE__",
  "__NEXT_DATA__",
  "jQuery",
  "Shopify",
  "angular",
];

export async function scan(url: string, opts: ScanOptions = {}): Promise<ScanResult> {
  // NOTE: assertUrlIsPublic is a best-effort pre-check. The browser performs its own
  // DNS resolution at fetch time (TOCTOU window), so hosted deployments MUST also apply
  // network-level egress filtering (block RFC-1918/link-local from the worker network).
  if (opts.enforceSsrfGuard) {
    await assertUrlIsPublic(url);
  }
  const raw = await capture(url, opts);
  return assemble(raw);
}

async function capture(url: string, opts: ScanOptions): Promise<RawCapture> {
  const timeoutMs = opts.timeoutMs ?? 45_000;
  const settleMs = opts.settleMs ?? 8_000;
  const scannedAt = new Date().toISOString();
  const errors: string[] = [];
  const requests: RawRequest[] = [];
  const responses: RawResponse[] = [];

  let browser: Browser | null = null;
  let finalUrl = url;
  let mainStatus = 0;
  let mainResponseHeaders: Record<string, string> = {};

  try {
    browser = await chromium.launch({ args: ["--no-sandbox"] });
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on("request", (req) => {
      requests.push({ url: req.url(), method: req.method(), resourceType: req.resourceType() });
    });
    page.on("response", (res) => {
      responses.push({ url: res.url(), status: res.status(), headers: res.headers() });
    });

    // Wait only for the document to load (reliable), not for network-idle (which
    // many real sites never reach because of long-polling/beacons — that would
    // hang until timeoutMs and report a spurious navigation error).
    const mainResponse = await page.goto(url, { waitUntil: "domcontentloaded", timeout: timeoutMs }).catch((e) => {
      errors.push(`navigation: ${(e as Error).message}`);
      return null;
    });

    if (mainResponse) {
      finalUrl = page.url();
      mainStatus = mainResponse.status();
      mainResponseHeaders = mainResponse.headers();

      // Then give third-party scripts/requests a bounded window to fire so the
      // inventory is complete. Best-effort: if the page never idles we just stop
      // after settleMs — not an error.
      await page.waitForLoadState("networkidle", { timeout: settleMs }).catch(() => {});
    }

    const scripts: RawScript[] = await page
      .$$eval("script", (els) =>
        els.map((el) => {
          const src = el.getAttribute("src");
          return {
            url: src ? new URL(src, document.baseURI).href : null,
            inline: !src,
            content: src ? null : el.textContent,
            sri: el.hasAttribute("integrity"),
          };
        })
      )
      .catch((e) => {
        errors.push(`scripts eval: ${(e as Error).message}`);
        return [] as RawScript[];
      });

    // page.evaluate passes a compiled function + a static argument array into the isolated
    // browser context via Playwright's serialization. CANDIDATE_GLOBALS is a hardcoded
    // constant — no user input flows here. This is the standard Playwright pattern; safe.
    const probe = await page
      .evaluate((candidates: string[]) => {
        const w = window as unknown as Record<string, unknown>;
        const present = candidates.filter((name) => typeof w[name] !== "undefined");
        const versions: Record<string, string> = {};
        try {
          const jq = w["jQuery"] as { fn?: { jquery?: unknown } } | undefined;
          if (jq?.fn?.jquery) versions["jquery"] = String(jq.fn.jquery);
        } catch {}
        try {
          const React = w["React"] as { version?: unknown } | undefined;
          if (React?.version) versions["react"] = String(React.version);
        } catch {}
        try {
          const Vue = w["Vue"] as { version?: unknown } | undefined;
          if (Vue?.version) versions["vue"] = String(Vue.version);
        } catch {}
        try {
          const ng = w["angular"] as { version?: { full?: unknown } } | undefined;
          if (ng?.version?.full) versions["angular"] = String(ng.version.full);
        } catch {}
        const metaEl = document.querySelector('meta[name="generator"]');
        const gen = metaEl ? metaEl.getAttribute("content") : null;
        return { present, versions, gen };
      }, CANDIDATE_GLOBALS)
      .catch((e) => {
        errors.push(`probe eval: ${(e as Error).message}`);
        return { present: [] as string[], versions: {} as Record<string, string>, gen: null };
      });

    const cookies: RawCookie[] = (await context.cookies().catch(() => [])).map((c) => ({
      name: c.name,
      domain: c.domain,
      httpOnly: c.httpOnly,
      secure: c.secure,
      sameSite: String(c.sameSite),
    }));

    await context.close();

    return {
      url,
      finalUrl,
      scannedAt,
      mainStatus,
      mainResponseHeaders,
      requests,
      responses,
      scripts,
      cookies,
      globals: probe.present,
      libraryVersions: probe.versions,
      metaGenerator: probe.gen,
      errors,
    };
  } catch (e) {
    errors.push(`capture: ${(e as Error).message}`);
    return {
      url,
      finalUrl,
      scannedAt,
      mainStatus,
      mainResponseHeaders,
      requests,
      responses,
      scripts: [],
      cookies: [],
      globals: [],
      libraryVersions: {},
      metaGenerator: null,
      errors,
    };
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

export function assemble(raw: RawCapture): ScanResult {
  const scripts = detectScripts(raw);
  const network = detectNetwork(raw);
  const headers = gradeHeaders(raw.mainResponseHeaders);
  const cookies = detectCookies(raw);
  const trackers = detectTrackers(network.thirdPartyDomains);
  const { libraries, vulnerabilities } = detectLibraries(raw);
  const techStack = detectTech(raw);

  const grade = computeGrade({
    headers,
    thirdPartyDomainCount: network.thirdPartyDomains.length,
    vulnerabilities,
    insecureCookieCount: cookies.filter((c) => !c.secure).length,
    thirdPartyScriptsWithoutSri: scripts.filter((s) => s.party === "3rd" && s.url && !s.sri).length,
  });

  return {
    schemaVersion: SCHEMA_VERSION,
    url: raw.url,
    finalUrl: raw.finalUrl,
    scannedAt: raw.scannedAt,
    scripts,
    network,
    headers,
    cookies,
    trackers,
    libraries,
    vulnerabilities,
    techStack,
    grade,
    errors: raw.errors,
  };
}
