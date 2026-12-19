import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const outputDirectory = resolve("artifacts/visual");
await mkdir(outputDirectory, { recursive: true });

const suppliedBaseUrl = process.env.BASE_URL?.trim();
const localBaseUrl = "http://127.0.0.1:4173";
let previewServer;
let serverOutput = "";
let browser;

async function waitForLocalPreview(url, timeoutMs = 30_000) {
  const startedAt = Date.now();
  let lastError = "The local preview server has not responded yet.";

  while (Date.now() - startedAt < timeoutMs) {
    if (previewServer && previewServer.exitCode !== null) {
      throw new Error("Vite preview server exited early. Output:\n" + serverOutput);
    }

    try {
      const response = await fetch(url, { redirect: "manual" });
      if (response.ok || (response.status >= 300 && response.status < 400)) return;
      lastError = "Vite preview returned HTTP " + response.status + ".";
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }

    await delay(500);
  }

  throw new Error("Timed out waiting for Vite preview: " + lastError + "\n" + serverOutput);
}

async function screenshot(page, name, fullPage = true) {
  const path = resolve(outputDirectory, name + ".png");
  await page.screenshot({ path, fullPage, animations: "disabled", timeout: 15_000 });
  console.log("Screenshot saved: " + path);
}

async function checkViewport({ name, width, height, baseUrl }) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: "reduce"
  });
  page.setDefaultTimeout(10_000);
  page.setDefaultNavigationTimeout(20_000);
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  try {
    console.log("[" + name + "] Opening " + baseUrl);
    const response = await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });
    assert.ok(response, name + ": navigation returned no HTTP response.");
    assert.ok(response.status() < 400, name + ": HTTP " + response.status());

    await page.getByRole("heading", { name: "Hello, Creator." }).waitFor({ state: "visible" });
    await page.getByText("No projects yet", { exact: true }).waitFor({ state: "visible" });
    await page.getByRole("button", { name: /New Project/ }).waitFor({ state: "visible" });
    console.log("[" + name + "] Home content is visible");

    const homeLayout = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth
    }));
    assert.ok(
      homeLayout.documentWidth <= homeLayout.viewportWidth + 1,
      name + ": Home has horizontal overflow (" + homeLayout.documentWidth + "px in " + homeLayout.viewportWidth + "px viewport)."
    );
    await screenshot(page, "my-app-" + name + "-home");

    await page.getByRole("button", { name: /Game Creator/ }).click();
    const gameDialog = page.getByRole("dialog", { name: "Create a project" });
    await gameDialog.waitFor({ state: "visible" });
    assert.equal(
      await gameDialog.getByLabel("Project type").inputValue(),
      "game",
      name + ": Game Creator did not preselect the Game project type."
    );
    await gameDialog.getByRole("button", { name: "Cancel" }).click();
    assert.deepEqual(
      await page.evaluate(() => JSON.parse(window.localStorage.getItem("universal-creation-studio.projects.v1") ?? "[]")),
      [],
      name + ": cancelling the Game Creator dialog unexpectedly saved a project."
    );

    await page.getByRole("button", { name: /New Project/ }).click();
    const dialog = page.getByRole("dialog", { name: "Create a project" });
    await dialog.waitFor({ state: "visible" });
    await screenshot(page, "my-app-" + name + "-create-project", false);

    await dialog.getByRole("button", { name: "Create Project", exact: true }).click();
    await dialog.getByRole("alert").waitFor({ state: "visible" });
    await screenshot(page, "my-app-" + name + "-create-project-validation", false);

    await dialog.getByLabel("Project name").fill("  My Visual Test Website  ");
    await dialog.getByLabel("Project type").selectOption("website");
    assert.equal(await dialog.getByRole("alert").count(), 0, name + ": the form error did not clear after editing.");
    await dialog.getByRole("button", { name: "Create Project", exact: true }).click();

    await page.getByRole("heading", { name: "Projects", exact: true }).waitFor({ state: "visible" });
    await page.getByText("My Visual Test Website", { exact: true }).waitFor({ state: "visible" });
    await page.getByRole("status").getByText(/saved in this browser/).waitFor({ state: "visible" });
    console.log("[" + name + "] Creating a project and listing it passed");

    const projectsLayout = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth
    }));
    assert.ok(
      projectsLayout.documentWidth <= projectsLayout.viewportWidth + 1,
      name + ": Projects has horizontal overflow (" + projectsLayout.documentWidth + "px in " + projectsLayout.viewportWidth + "px viewport)."
    );
    await screenshot(page, "my-app-" + name + "-projects");

    await page.reload({ waitUntil: "domcontentloaded", timeout: 20_000 });
    await page.getByRole("heading", { name: "Hello, Creator." }).waitFor({ state: "visible" });
    await page.getByRole("button", { name: /Open Project/ }).click();
    await page.getByRole("heading", { name: "Projects", exact: true }).waitFor({ state: "visible" });
    await page.getByText("My Visual Test Website", { exact: true }).waitFor({ state: "visible" });
    console.log("[" + name + "] Project persisted after reload");

    const persistedProjects = await page.evaluate(
      () => JSON.parse(window.localStorage.getItem("universal-creation-studio.projects.v1") ?? "[]")
    );
    assert.equal(persistedProjects.length, 1, name + ": expected exactly one persisted project.");
    assert.equal(persistedProjects[0].name, "My Visual Test Website", name + ": project name was not trimmed.");
    assert.equal(persistedProjects[0].kind, "website", name + ": project type was not persisted correctly.");

    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Delete My Visual Test Website" }).click();
    await page.getByText("My Visual Test Website", { exact: true }).waitFor({ state: "detached" });
    await page.getByText("No projects yet", { exact: true }).waitFor({ state: "visible" });
    await page.waitForFunction(() => {
      try {
        return JSON.parse(window.localStorage.getItem("universal-creation-studio.projects.v1") ?? "[]").length === 0;
      } catch {
        return false;
      }
    });
    console.log("[" + name + "] Delete confirmation and persisted deletion passed");

    assert.equal(pageErrors.length, 0, name + ": browser errors: " + pageErrors.join("; "));
    console.log(JSON.stringify({
      viewport: name,
      status: response.status(),
      viewportWidth: width,
      pageErrors,
      gameCreatorTypeSelection: "passed",
      emptyNameValidation: "passed",
      projectCreation: "passed",
      persistenceAfterReload: "passed",
      deletionConfirmation: "passed"
    }, null, 2));
  } finally {
    await page.close();
  }
}

try {
  const baseUrl = suppliedBaseUrl || localBaseUrl;
  console.log("Visual-check target: " + baseUrl);

  if (!suppliedBaseUrl) {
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
  console.log("Home, project creation, persistence, and desktop/mobile screenshot checks passed.");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  if (previewServer && previewServer.exitCode === null) {
    const waitForExit = () => new Promise(resolvePromise => {
      if (previewServer.exitCode !== null) resolvePromise();
      else previewServer.once("exit", resolvePromise);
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
