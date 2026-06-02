# glasswatch

Outside-in client-side scan engine. Point it at a URL and get a structured report of what runs on the page and how risky it is — scripts and their origins, third-party network destinations, security headers, cookies and trackers, known-vulnerable libraries, tech stack, and an A–F risk grade.

Part of the **Glasswatch** project. Apache-2.0.

## CLI

```bash
npx glasswatch https://example.com
```

Prints a JSON `ScanResult`.

## Library

```ts
import { scan } from "glasswatch";

const result = await scan("https://example.com", { enforceSsrfGuard: true });
console.log(result.grade.letter, result.trackers);
```

> **Security:** when scanning untrusted, user-supplied URLs on shared infrastructure, always pass `{ enforceSsrfGuard: true }` to refuse private/loopback/metadata targets.

## Detection rules

The seed datasets in `data/` (`trackers.json`, `known-vulns.json`, `fingerprints.json`) are intentionally small and community-maintainable. Contributions that expand coverage are welcome.
