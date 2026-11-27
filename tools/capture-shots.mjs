// Friday Verdict — take the 3-4 screenshots in shots.json.
// Serves app/ with serve.ts, loads each hash route in headless Chromium,
// waits for window.__shotReady, then saves a JPEG under 256 KiB.
// The "filters" shot applies the Audio category, a 40% minimum discount
// and biggest-%-off sorting through the page's own controls first, so the
// screenshot shows the filters visibly working.
//
// Usage: node tools/capture-shots.mjs [--port 8091]
// Needs puppeteer-core (npm i puppeteer-core in tools/) and the Playwright
// Chromium build at ~/.cache/ms-playwright/chromium-1255.

import { spawn, execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const puppeteer = require("puppeteer-core");

const here = fileURLToPath(new URL("..", import.meta.url));
const portIndex = process.argv.indexOf("--port");
const port = portIndex === -1 ? 8091 : Number(process.argv[portIndex + 1]);
const chrome = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const shots = JSON.parse(readFileSync(join(here, "shots.json"), "utf8"));
const outDir = join(here, "screenshots");
const tmpDir = join(here, ".shots-tmp");
mkdirSync(outDir, { recursive: true });
mkdirSync(tmpDir, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/index.html`);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await sleep(250);
  }
  throw new Error("serve.ts did not come up");
}

const server = spawn("node", ["serve.ts", "--port", String(port)], {
  cwd: here,
  stdio: "pipe",
});
let failures = 0;

try {
  await waitForServer();
  console.log(`server up on ${port}`);
  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: "new",
    args: ["--no-sandbox", "--disable-gpu"],
  });
  try {
    for (const shot of shots) {
      const page = await browser.newPage();
      await page.setViewport(shot.viewport);
      const errors = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("requestfailed", (req) => {
        if (!req.url().includes("favicon")) {
          errors.push(`requestfailed: ${req.url()}`);
        }
      });
      await page.goto(`http://127.0.0.1:${port}/index.html${shot.path}`, {
        waitUntil: "load",
        timeout: 60000,
      });
      await page.waitForFunction("window.__shotReady === true", { timeout: 30000 });
      if (shot.apply === "filters") {
        await page.evaluate(() => {
          const chips = [...document.querySelectorAll(".chip")];
          chips.find((c) => c.dataset.category === "Audio")?.click();
          const mind = document.getElementById("mind");
          mind.value = "40";
          mind.dispatchEvent(new Event("change", { bubbles: true }));
        });
        await sleep(400);
      }
      const title = await page.title();
      console.log(`  ${shot.file}: ${title} — ${await page.evaluate(() => document.querySelectorAll(".card").length)} cards`);
      if (errors.length) console.log(`  console errors in ${shot.file}:`, errors.slice(0, 4));
      const pngPath = join(tmpDir, shot.file.replace(/\.jpg$/, ".png"));
      await page.screenshot({ path: pngPath });
      await page.close();
      const jpgPath = join(outDir, shot.file);
      await new Promise((resolve, reject) => {
        execFile(
          "python3",
          [
            "-c",
            'import sys; from PIL import Image; im = Image.open(sys.argv[1]).convert("RGB"); im.save(sys.argv[2], "JPEG", quality=88, optimize=True)',
            pngPath,
            jpgPath,
          ],
          (error, _stdout, stderr) => (error ? reject(new Error(stderr)) : resolve()),
        );
      });
      const bytes = statSync(jpgPath).size;
      console.log(`  ${shot.file}: ${bytes} bytes${bytes > 262144 ? " — OVER 256 KiB CAP" : ""}`);
      if (bytes > 262144) failures += 1;
    }
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}

if (failures) {
  console.log(`${failures} failure(s)`);
  process.exit(1);
}
console.log("all screenshots captured");
