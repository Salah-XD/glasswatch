# Security Policy

## Reporting a vulnerability

Please **do not** open a public issue for security vulnerabilities.

Report privately via GitHub's **[Report a vulnerability](https://github.com/Salah-XD/glasswatch/security/advisories/new)** (Security → Advisories), which opens a private advisory. We aim to acknowledge within 72 hours and to coordinate a fix and disclosure timeline with you.

## Supported versions

| Version | Supported |
|---------|-----------|
| 0.1.x   | ✅        |

This is pre-1.0 software; only the latest release receives security fixes.

## Operational security notes

This package drives a real headless browser against URLs you give it. Two things matter when you run it on infrastructure you care about — especially a hosted service that scans **user-supplied** URLs:

1. **Enable the SSRF guard.** By default the library does not enforce it (and the bundled `glasswatch-scan` CLI runs with it **off**, for local use). When scanning untrusted input, call the library with:

   ```ts
   await scan(url, { enforceSsrfGuard: true });
   ```

   This refuses non-`http(s)` schemes, `localhost`, and private/reserved/metadata IP ranges.

2. **The in-process guard is not sufficient on its own.** It is a best-effort pre-check: the browser performs its own DNS resolution at fetch time, leaving a TOCTOU window (e.g. DNS rebinding). Hosted deployments **must also** apply network-level egress filtering — block RFC-1918 / link-local / metadata destinations from the worker's network — so a rebind cannot reach internal services.

Treat any `ScanResult` as data captured from an untrusted page: it reflects what the target site served, not a vetted source.
