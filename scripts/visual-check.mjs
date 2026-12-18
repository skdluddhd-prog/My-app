import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const outputDirectory = resolve("artifacts/visual");
await mkdir(outputDirectory, { recursive: true });

const externallyProvidedBaseUrl = process.env.BASE_URL?.trim();
const localBaseUrl = "http://127.0.0.1:4173";
let previewServer;
let serverOutput = "";
let browser;

async function waitForLocalPreview(url, timeoutMs = 60_000) {
  const startedAt = Date.now();
  let lastError = "The Vite preview server has not responded yet.";

  while (Date.now() - startedAt < timeoutMs) {
    if (previewServer && previewServer.exitCode !== null) {
      throw new Error(`Vite preview server exited early. Output:\n${serverOutput}`);
    }

    try {
      const response = await fetch(url, { redirect: "manual" });
      if (response.ok || (response.status >= 300 && response.status < 400)) return;
      lastError = `Vite preview returned HTTP ${response.status}.`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }

    await delay(1_000);
  }

  throw new Error(`Timed out waiting for Vite preview: ${lastError}\n${serverOutput}`);
}

async function checkViewport({ name, width, height, baseUrl }) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: "reduce"
  });
  const pageErrors = [];
  page.setDefaultTimeout(15_000);
  page.setDefaultNavigationTimeout(30_000);
  page.on("pageerror", error => pageErrors.push(error.message));

  try {
    console.log("[" + name + "] Opening " + baseUrl);
    const response = await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
    assert.ok(response, `${name}: navigation returned no HTTP response.`);
    assert.ok(response.status() < 400, `${name}: page returned HTTP ${response.status()}.`);

    const heading = page.getByRole("heading", { name: "A better place to build." });
    await heading.waitFor({ state: "visible", timeout: 15_000 });
    console.log("[" + name + "] Main heading is visible");

    const overviewButton = page.getByRole("button", { name: /Overview/ });
    await overviewButton.waitFor({ state: "visible", timeout: 15_000 });
    await overviewButton.click({ timeout: 15_000 });
    await heading.waitFor({ state: "visible", timeout: 15_000 });
    console.log("[" + name + "] Overview interaction passed");

    const featureHeading = page.getByRole("heading", { name: "Small, clear boundaries.", exact: true });
    await featureHeading.waitFor({ state: "visible", timeout: 15_000 });
    await page.locator(".loading").waitFor({ state: "detached", timeout: 15_000 }).catch(error => {
      throw new Error(name + ": feature module stayed in its loading state: " + error.message);
    });
    console.log("[" + name + "] Overview feature content is visible");

    const layout = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      title: document.title
    }));

    assert.ok(
      layout.documentWidth <= layout.viewportWidth + 1,
      `${name}: horizontal overflow detected (${layout.documentWidth}px content in a ${layout.viewportWidth}px viewport).`
    );
    assert.equal(pageErrors.length, 0, `${name}: browser runtime errors: ${pageErrors.join("; ")}`);

    const screenshotPath = resolve(outputDirectory, `my-app-${name}.png`);
    console.log("[" + name + "] Capturing screenshot");
    await page.screenshot({
      path: screenshotPath,
      fullPage: true,
      animations: "disabled",
      timeout: 20_000
    });
    console.log("[" + name + "] Screenshot saved");

    console.log(JSON.stringify({
      viewport: name,
      url: baseUrl,
      status: response.status(),
      title: layout.title,
      viewportWidth: layout.viewportWidth,
      documentWidth: layout.documentWidth,
      pageErrors,
      screenshot: screenshotPath
    }, null, 2));
  } finally {
    await page.close();
  }
}

try {
  const baseUrl = externallyProvidedBaseUrl || localBaseUrl;
  console.log("Visual-check target: " + baseUrl);

  if (!externallyProvidedBaseUrl) {
    previewServer = spawn(
      process.execPath,
      [resolve("node_modules/vite/bin/vite.js"), "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
    previewServer.stdout.setEncoding("utf8");
    previewServer.stderr.setEncoding("utf8");
    previewServer.stdout.on("data", chunk => { serverOutput += chunk; });
    previewServer.stderr.on("data", chunk => { serverOutput += chunk; });
    await waitForLocalPreview(localBaseUrl);
  }

  browser = await chromium.launch({ headless: true });
  await checkViewport({ name: "desktop", width: 1440, height: 1000, baseUrl });
  await checkViewport({ name: "mobile", width: 390, height: 844, baseUrl });
  console.log("Browser checks passed. Desktop and mobile screenshots were captured.");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  if (previewServer && previewServer.exitCode === null) {
    const waitForExit = () => new Promise(resolvePromise => {
      if (previewServer.exitCode !== null) {
        resolvePromise();
      } else {
        previewServer.once("exit", resolvePromise);
      }
    });
    const gracefulExit = waitForExit();
    previewServer.kill("SIGTERM");
    await Promise.race([gracefulExit, delay(3_000)]);
    if (previewServer.exitCode === null) {
      const forcedExit = waitForExit();
      previewServer.kill("SIGKILL");
      await Promise.race([forcedExit, delay(2_000)]);
    }
  }
}
