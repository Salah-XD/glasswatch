#!/usr/bin/env node
import { scan } from "./scan.js";

async function main(): Promise<void> {
  const url = process.argv[2];
  if (!url) {
    console.error("Usage: glasswatch-scan <url>");
    process.exit(1);
  }
  try {
    const result = await scan(url, { enforceSsrfGuard: false });
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    process.exit(0);
  } catch (e) {
    console.error(`Scan failed: ${(e as Error).message}`);
    process.exit(1);
  }
}

void main();
