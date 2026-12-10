import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { preview } from "vite";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const screenshots = mkdtempSync(join(tmpdir(), "skillcheck-ui-labs-"));
const manifest = JSON.parse(readFileSync(join(root, "dist", ".vite", "manifest.json"), "utf8"));
const routes = [
  { slug: "ui", name: "SkillCheck UI", entry: "src/pages/Gallery.tsx" },
  { slug: "chakra", name: "Chakra UI", entry: "src/pages/ChakraDemo.tsx" },
  { slug: "mui", name: "Material UI", entry: "src/pages/MuiDemo.tsx" },
];
const themeNames = { light: "light", dark: "dark" };
const server = await preview({ root, preview: { host: "127.0.0.1", port: 0, strictPort: true } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;

async function checkAxe(page, label) {
  const violations = await page.evaluate(async () => (await window.axe.run()).violations.map(({ id, nodes }) => ({
    id, targets: nodes.map(({ target }) => target),
  })));
  assert.deepEqual(violations, [], label);
}

async function assertFocused(page, control) {
  const handle = await control.elementHandle();
  await page.waitForFunction((node) => document.activeElement === node, handle);
  await handle.dispose();
}

async function checkChallenge(page, route, theme) {
  const reference = page.locator(".lab-reference");
  const field = reference.getByRole("textbox", { name: "Tu nombre" });
  const consent = reference.getByRole("checkbox", { name: "Acepto participar en esta simulación." });
  const start = reference.getByRole("button", { name: "Comenzar" });
  const setConsent = async (checked) => {
    if ((await consent.isChecked()) !== checked) {
      await consent.focus();
      await page.keyboard.press("Space");
    }
    assert.equal(await consent.isChecked(), checked);
  };

  await field.fill("");
  await setConsent(false);
  assert.equal(await start.isDisabled(), true, "start requires both inputs");
  await field.fill(" ");
  await field.press("Tab");
  await reference.getByText("Escribe un nombre para continuar.", { exact: true }).waitFor();
  assert.equal(await field.getAttribute("aria-invalid"), "true");
  await setConsent(true);
  assert.equal(await start.isDisabled(), true, "whitespace is invalid");
  await field.fill("Ada");
  await setConsent(false);
  assert.equal(await start.isDisabled(), true, "consent is required");
  await setConsent(true);
  assert.equal(await start.isEnabled(), true);

  await field.press("Enter");
  const dialog = page.getByRole("dialog", { name: "¿Comenzar el reto?" });
  const cancel = dialog.getByRole("button", { name: "Cancelar" });
  const confirm = dialog.getByRole("button", { name: "Confirmar" });
  await dialog.waitFor();
  await assertFocused(page, cancel);
  if (route === "mui") {
    assert.ok(await page.locator(".lab-masthead").evaluate((element) => Boolean(element.closest("[aria-hidden=true]"))));
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).overflow), "hidden");
  }
  await page.keyboard.press("Tab");
  await assertFocused(page, confirm);
  await page.keyboard.press("Tab");
  await assertFocused(page, cancel);
  await page.keyboard.press("Shift+Tab");
  await assertFocused(page, confirm);
  await checkAxe(page, `${route} ${theme} open dialog at 360 px`);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await assertFocused(page, start);

  await page.keyboard.press("Enter");
  await dialog.waitFor();
  await cancel.click();
  await dialog.waitFor({ state: "hidden" });
  await assertFocused(page, start);
  await start.click();
  await confirm.click();
  await dialog.waitFor({ state: "hidden" });
  await assertFocused(page, start);
  const success = reference.getByRole("status").filter({ hasText: "Simulación iniciada." });
  await success.waitFor();
  await page.keyboard.press("Tab");
  const dismiss = reference.getByRole("button", { name: "Cerrar notificación" });
  await assertFocused(page, dismiss);
  await page.keyboard.press("Enter");
  await success.waitFor({ state: "hidden" });
  await assertFocused(page, start);
}

let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.UI_LABS_BROWSER || undefined,
    headless: true,
    args: ["--disable-gpu", "--disable-software-rasterizer"],
  });
  console.log(`Chromium ${browser.version()}`);

  for (const { slug, name, entry } of routes) {
    const page = await browser.newPage({ viewport: { width: 360, height: 840 }, colorScheme: "light", reducedMotion: "reduce" });
    page.setDefaultTimeout(6000);
    const errors = [];
    const requested = new Set();
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${message.text()} (${message.location().url})`);
    });
    page.on("request", (request) => requested.add(new URL(request.url()).pathname));
    await page.goto(`${base}#/${slug}`);
    await page.getByRole("heading", { level: 1, name }).waitFor();
    assert.equal(await page.getByRole("navigation").getByRole("link", { name }).getAttribute("aria-current"), "page");
    assert.ok(requested.has(`/${manifest[entry].file}`), `entry requested for ${slug}`);
    for (const other of routes.filter((route) => route.slug !== slug)) {
      assert.equal(requested.has(`/${manifest[other.entry].file}`), false, `lazy route ${other.slug} stays unloaded`);
    }
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const theme = page.getByLabel("Tema");
    await page.emulateMedia({ colorScheme: "dark" });
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await page.waitForFunction(() => document.documentElement.dataset.theme === "light");

    for (const [scheme, value] of Object.entries(themeNames)) {
      await theme.selectOption(value);
      await page.waitForFunction((expected) => document.documentElement.dataset.theme === expected, scheme);
      const renderedSurface = await page.locator(".lab-reference").evaluate((element) => getComputedStyle(element).backgroundColor);
      assert.equal(renderedSurface, scheme === "light" ? "rgb(255, 255, 255)" : "rgb(33, 24, 60)", `${slug} renders the active surface`);
      for (const width of [360, 768, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${slug} ${scheme} at ${width}px`);
        await checkAxe(page, `${slug} ${scheme} at ${width}px`);
        if (width === 360) await checkChallenge(page, slug, scheme);
        if (width === 1280) {
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          await page.screenshot({ path: join(screenshots, `${slug}-${scheme}.png`) });
        }
      }
    }

    if (slug === "ui") {
      await page.getByRole("button", { name: "Alternar carga" }).click();
      const spinner = page.locator(".lab-catalog .sc-ui-spinner").last();
      assert.equal(await spinner.evaluate((node) => getComputedStyle(node).animationName), "none");
      await page.getByRole("navigation").getByRole("link", { name: "Material UI" }).click();
      await page.waitForURL("**/#/mui");
      await page.goBack();
      await page.getByRole("heading", { level: 1, name }).waitFor();
    }
    assert.deepEqual(errors, [], `console and runtime errors in ${slug}`);
    console.log(`${slug}: 3 widths × 2 themes, keyboard flow in both themes, 8 axe scans with zero violations.`);
    await page.close();
  }

  const routing = await browser.newPage();
  await routing.goto(base);
  await routing.waitForURL("**/#/ui");
  await routing.goto(`${base}#/unknown`);
  await routing.getByRole("heading", { name: "Ruta desconocida" }).waitFor();
  await routing.getByRole("link", { name: "Volver a la galería" }).click();
  await routing.waitForURL("**/#/ui");
  console.log(`Default, unknown and back navigation passed. Screenshots: ${screenshots}`);
} finally {
  await browser?.close();
  await new Promise((done) => server.httpServer.close(done));
}
