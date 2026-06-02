import { createServer, type Server } from "node:http";

// Globals are set by /static/app.js (an external script allowed by the CSP).
// Inline scripts are intentionally absent: the CSP header "default-src 'self'" blocks
// inline scripts in Chromium, so any globals the test needs must come from external files.
const HTML = `<!doctype html>
<html>
<head>
  <meta name="generator" content="TestStack 1.0">
  <script src="/static/app.js"></script>
</head>
<body>
  <h1>Fixture page</h1>
  <script src="/static/vendor.js"></script>
</body>
</html>`;

export interface Fixture {
  server: Server;
  url: string;
  close: () => Promise<void>;
}

export async function startFixtureServer(): Promise<Fixture> {
  const server = createServer((req, res) => {
    if (req.url === "/static/app.js") {
      res.writeHead(200, { "content-type": "application/javascript" });
      // Set globals that tests assert on. External scripts are allowed by the CSP.
      res.end("window.__TEST_GLOBAL__ = true; window.jQuery = { fn: { jquery: '1.11.0' } };");
      return;
    }
    if (req.url === "/static/vendor.js") {
      res.writeHead(200, { "content-type": "application/javascript" });
      res.end("console.log('vendor');");
      return;
    }
    res.writeHead(200, {
      "content-type": "text/html",
      "content-security-policy": "default-src 'self'",
      "x-content-type-options": "nosniff",
    });
    res.end(HTML);
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("no port");
  const url = `http://127.0.0.1:${address.port}/`;

  return {
    server,
    url,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

// A page that never reaches network-idle: a script polls an endpoint on a short
// interval forever, so there is never a 500ms-quiet window. Reproduces the class
// of real-world sites (analytics beacons, live dashboards) where a `networkidle`
// wait would hang until the navigation timeout.
const BUSY_HTML = `<!doctype html>
<html>
<head><script src="/static/busy.js"></script></head>
<body><h1>Busy page</h1></body>
</html>`;

export async function startBusyFixtureServer(): Promise<Fixture> {
  const server = createServer((req, res) => {
    if (req.url === "/static/busy.js") {
      res.writeHead(200, { "content-type": "application/javascript" });
      res.end("setInterval(function(){ fetch('/ping').catch(function(){}); }, 150);");
      return;
    }
    if (req.url === "/ping") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("pong");
      return;
    }
    res.writeHead(200, {
      "content-type": "text/html",
      "content-security-policy": "default-src 'self'",
    });
    res.end(BUSY_HTML);
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("no port");
  const url = `http://127.0.0.1:${address.port}/`;

  return {
    server,
    url,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
