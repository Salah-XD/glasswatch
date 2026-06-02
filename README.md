# @glasswatch/collector

[![npm](https://img.shields.io/npm/v/@glasswatch/collector.svg)](https://www.npmjs.com/package/@glasswatch/collector)
[![CI](https://github.com/Salah-XD/glasswatch/actions/workflows/ci.yml/badge.svg)](https://github.com/Salah-XD/glasswatch/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](./LICENSE)
[![Node](https://img.shields.io/node/v/@glasswatch/collector.svg)](https://nodejs.org)

Outside-in, client-side scan engine. Point it at a URL and get a structured report of what runs on the page and how risky it is — scripts and their origins, third-party network destinations, security headers, cookies and trackers, known-vulnerable libraries, tech stack, and an A–F risk grade.

Nothing is installed on the target site: the collector loads the page in headless Chromium and observes it from the outside, the way a browser does. That makes it work on sites you *don't* own — your own, or a vendor's.

Part of the **Glasswatch** project. Apache-2.0.

## What it detects

| Detector | What you get |
|---|---|
| **Scripts** | Every script, its origin, 1st/3rd-party, whether it uses Subresource Integrity (SRI), and a content hash for inline scripts. |
| **Network** | All request destinations, aggregated into a third-party domain list. |
| **Headers** | CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy — each graded `present` / `weak` / `absent`. |
| **Cookies & trackers** | Cookie flags (`httpOnly` / `secure` / `sameSite`) and third-party domains matched against a known-tracker list. |
| **Vulnerable libraries** | Detected library versions matched against a known-vulnerability dataset. |
| **Tech stack** | Framework / CMS / analytics fingerprinting. |
| **Risk grade** | A transparent **A–F** score where every deduction is itemized — never a black box. |

## Requirements

- **Node.js ≥ 20.**
- **Chromium for Playwright.** The collector drives a headless Chromium browser, which is downloaded separately from the npm package. Run this once after installing (and on CI):

  ```bash
  npx playwright install chromium
  ```

  Without it, the first scan fails with a "browser not found" error.

## CLI

```bash
npx @glasswatch/collector https://example.com
```

Prints a JSON `ScanResult` to stdout:

```jsonc
{
  "schemaVersion": 1,
  "url": "https://example.com",
  "finalUrl": "https://example.com/",
  "scannedAt": "2026-06-02T07:50:15.811Z",
  "scripts": [
    { "url": "https://cdn.example-cdn.com/app.js", "inline": false,
      "origin": "https://cdn.example-cdn.com", "party": "3rd", "sri": false, "hash": null }
  ],
  "network": { "thirdPartyDomains": ["doubleclick.net", "google-analytics.com"], "requests": [/* … */] },
  "headers": [
    { "name": "content-security-policy", "value": null, "status": "absent" },
    { "name": "strict-transport-security", "value": "max-age=31536000", "status": "present" }
  ],
  "trackers": ["doubleclick.net", "google-analytics.com"],
  "libraries": [{ "name": "jquery", "version": "1.11.0" }],
  "vulnerabilities": [
    { "library": "jquery", "version": "1.11.0", "severity": "medium", "advisoryId": "CVE-2020-11022" }
  ],
  "techStack": [{ "name": "React", "category": "JavaScript framework", "confidence": 1 }],
  "grade": {
    "letter": "F",
    "score": 41,
    "factors": [
      { "id": "csp-missing", "label": "No Content-Security-Policy", "impact": 20 },
      { "id": "sri", "label": "39 third-party script(s) without SRI", "impact": 15 }
    ]
  },
  "errors": []
}
```

## Library

```ts
import { scan } from "@glasswatch/collector";

const result = await scan("https://example.com", { enforceSsrfGuard: true });
console.log(result.grade.letter, result.trackers);
```

### Options

| Option | Type | Default | Description |
|---|---|---|---|
| `timeoutMs` | `number` | `45000` | Hard cap for the initial page load. |
| `settleMs` | `number` | `8000` | After load, a bounded window to keep capturing while waiting for the network to go quiet. Best-effort: pages that never reach network-idle (analytics beacons, live dashboards) simply stop here — not an error. |
| `enforceSsrfGuard` | `boolean` | `false` | Refuse private / loopback / metadata targets. **Hosted services scanning untrusted URLs MUST set this to `true`** (see Security). |

The full `ScanResult` type is exported from the package.

## Security

> When scanning untrusted, user-supplied URLs on shared infrastructure, always pass `{ enforceSsrfGuard: true }` to refuse private/loopback/metadata targets.

The in-process guard is a best-effort pre-check; the browser does its own DNS at fetch time (a TOCTOU window). Hosted deployments **must also** apply network-level egress filtering on the worker. See [`SECURITY.md`](./SECURITY.md) for the full operational guidance and how to report a vulnerability.

## Detection rules

The seed datasets in `data/` (`trackers.json`, `known-vulns.json`, `fingerprints.json`) are intentionally small and community-maintainable. Contributions that expand coverage are welcome.
