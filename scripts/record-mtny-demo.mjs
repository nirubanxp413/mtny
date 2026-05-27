/**
 * Records mtny demo per scripts/DEMO-SPEC.md
 * Requires: dev server, Playwright, ffmpeg, Chrome + CanvasDrawElement
 */
import { chromium } from "playwright";
import { mkdir, readdir, copyFile } from "node:fs/promises";
import path from "node:path";
import { execSync } from "node:child_process";

const BASE = process.env.MTNY_URL ?? "http://127.0.0.1:5173/";
const OUT_DIR = process.env.ARTIFACT_DIR ?? "/opt/cursor/artifacts";
const VIDEO_WEBM = path.join(OUT_DIR, "mtny-demo.webm");
const VIDEO_MP4 = path.join(OUT_DIR, "mtny-demo.mp4");
const PAUSE = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForSlidePainted(page) {
  for (let i = 0; i < 30; i++) {
    const ok = await page.evaluate(() => {
      const canvas = document.querySelector("[data-testid=mtny-canvas]");
      if (!canvas?.hasAttribute("layoutsubtree")) return false;
      const el = document.querySelector("[data-mtny-id]");
      if (!el || el.offsetWidth < 10) return false;
      const ctx = canvas.getContext("2d");
      const dpr = window.devicePixelRatio || 1;
      const x = Math.round(150 * dpr);
      const y = Math.round(150 * dpr);
      const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
      // Text block background is white
      return r > 250 && g > 250 && b > 250;
    });
    if (ok) return true;
    await page.evaluate(() => {
      document.querySelector("[data-testid=mtny-canvas]")?.requestPaint?.();
    });
    await PAUSE(200);
  }
  throw new Error("Slide did not paint — check layoutsubtree attribute and CanvasDrawElement flag");
}

await mkdir(OUT_DIR, { recursive: true });
await mkdir(path.join(OUT_DIR, "pw-videos"), { recursive: true });

const browser = await chromium.launch({
  headless: true,
  channel: "chrome",
  args: [
    "--enable-features=CanvasDrawElement",
    "--no-sandbox",
    "--disable-dev-shm-usage",
  ],
});

const context = await browser.newContext({
  viewport: { width: 1440, height: 920 },
  recordVideo: {
    dir: path.join(OUT_DIR, "pw-videos"),
    size: { width: 1440, height: 920 },
  },
});

const page = await context.newPage();
const log = [];

await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("tab", { name: /mtny/i }).click().catch(() => {});

const unsupported = await page.locator(".mtny-unsupported").count();
if (unsupported > 0) {
  throw new Error("HTML-in-Canvas API not available in this browser");
}

await waitForSlidePainted(page);
log.push("slide painted");
await PAUSE(3500);

// --- Beat 2: Add text and type ---
await page.getByTestId("add-text").click();
await PAUSE(1000);
await waitForSlidePainted(page);
await page.keyboard.type("Hello from mtny", { delay: 80 });
await PAUSE(1200);

// --- Beat 4: Drag the new text block (still selected) ---
const dragText = page.getByTestId("mtny-drag-handle").first();
if (await dragText.count()) {
  const box = await dragText.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 140, box.y + 60, { steps: 20 });
    await page.mouse.up();
  }
}
await PAUSE(1800);

// --- Beat 3: Add table, edit cell, resize column ---
await page.getByTestId("add-table").click();
await PAUSE(1200);
const tableCell = page.locator(".mtny-table td").last();
await tableCell.click();
await PAUSE(300);
await page.keyboard.type("Demo", { delay: 70 });
await PAUSE(500);
const colHandle = page.locator(".mtny-table-resize-col").first();
if (await colHandle.count()) {
  const box = await colHandle.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y + box.height / 2, { steps: 10 });
    await page.mouse.up();
  }
}
await PAUSE(1000);

// --- Beat 5: Shape + label ---
await page.getByTestId("add-shape").click();
await PAUSE(1000);
const shape = page.locator(".mtny-shape").last();
await shape.dblclick();
await PAUSE(400);
await page.keyboard.type("Shape label", { delay: 70 });
await PAUSE(1500);

// --- Beat 6–7: Chart + p5 ---
await page.getByTestId("add-chart").click();
await PAUSE(1500);
await page.getByTestId("add-p5").click();
await PAUSE(3500);

// --- Beat 8: Z-forward ---
await page.getByRole("button", { name: "Forward" }).click();
await PAUSE(600);

await page.evaluate(() => {
  document.querySelector("[data-testid=mtny-canvas]")?.requestPaint?.();
});
await PAUSE(3500);

await page.screenshot({ path: path.join(OUT_DIR, "mtny-demo-screenshot.png") });
log.push("screenshot saved");

const video = page.video();
await page.close();
await context.close();
await browser.close();

if (video) {
  try {
    await video.saveAs(VIDEO_WEBM);
  } catch {
    const files = await readdir(path.join(OUT_DIR, "pw-videos"));
    const webm = files.filter((f) => f.endsWith(".webm")).sort().pop();
    if (webm) await copyFile(path.join(OUT_DIR, "pw-videos", webm), VIDEO_WEBM);
  }
  execSync(
    `ffmpeg -y -i "${VIDEO_WEBM}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${VIDEO_MP4}"`,
    { stdio: "inherit" },
  );
  log.push(`video: ${VIDEO_MP4}`);
}

console.log(JSON.stringify({ ok: true, log }, null, 2));
