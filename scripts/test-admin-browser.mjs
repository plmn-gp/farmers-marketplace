// Isolated browser integration test. The fake identity provider never runs in production.
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

let role = "owner";
let active = true;
const requests = [];
const revisions = [];
const user = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "admin@example.test",
  aud: "authenticated",
  role: "authenticated",
  created_at: "2026-01-01T00:00:00Z",
};
const token = [
  Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString(
    "base64url",
  ),
  Buffer.from(
    JSON.stringify({
      sub: user.id,
      role: "authenticated",
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  ).toString("base64url"),
  "test-signature",
].join(".");
const provider = createServer(async (req, res) => {
  requests.push(
    `${req.method} ${new URL(req.url, "http://localhost").pathname}`,
  );
  res.setHeader("content-type", "application/json");
  if (req.url.startsWith("/auth/v1/token")) {
    let body = "";
    for await (const chunk of req) body += chunk;
    if (JSON.parse(body).password !== "test-password") {
      res.writeHead(400);
      return res.end(
        JSON.stringify({
          error: "invalid_grant",
          error_description: "Invalid credentials",
        }),
      );
    }
    return res.end(
      JSON.stringify({
        access_token: token,
        refresh_token: "test-refresh",
        expires_in: 3600,
        token_type: "bearer",
        user,
      }),
    );
  }
  if (req.url.startsWith("/auth/v1/user")) return res.end(JSON.stringify(user));
  if (req.url.startsWith("/auth/v1/logout")) return res.end("{}");
  if (req.url.startsWith("/rest/v1/atlas_staff"))
    return res.end(JSON.stringify([{ role, active }]));
  if (req.url.startsWith("/rest/v1/atlas_revisions")) {
    if (req.method === "POST") {
      let raw = "";
      for await (const chunk of req) raw += chunk;
      const input = JSON.parse(raw);
      if (input.payload.baseRevision !== (revisions[0]?.id || null)) {
        res.writeHead(409);
        return res.end(
          JSON.stringify({ code: "40001", message: "Content changed" }),
        );
      }
      const row = {
        ...input,
        id: `00000000-0000-4000-8000-${String(revisions.length + 1).padStart(12, "0")}`,
      };
      revisions.unshift(row);
      res.writeHead(201);
      return res.end(JSON.stringify(row));
    }
    const query = new URL(req.url, "http://localhost").searchParams;
    let rows = revisions.filter(
      (r) => !query.has("id") || query.get("id") === `eq.${r.id}`,
    );
    if (query.get("limit")) rows = rows.slice(0, Number(query.get("limit")));
    res.setHeader("content-range", `0-0/${rows.length}`);
    return res.end(JSON.stringify(rows));
  }
  if (req.url.startsWith("/rest/v1/atlas_audit")) return res.end("[]");
  res.writeHead(404);
  res.end("{}");
});
provider.listen(8791, "127.0.0.1");
await once(provider, "listening");
const app = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "--port",
    "3107",
    "--hostname",
    "127.0.0.1",
  ],
  {
    env: {
      ...process.env,
      ATLAS_SUPABASE_URL: "http://127.0.0.1:8791",
      ATLAS_SUPABASE_PUBLISHABLE_KEY: "test-publishable-key",
    },
    stdio: ["ignore", "pipe", "pipe"],
  },
);
let logs = "";
app.stdout.on("data", (b) => (logs += b));
app.stderr.on("data", (b) => (logs += b));
let browser;
let page;
try {
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch("http://127.0.0.1:3107/api/release")).ok) break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  context.setDefaultTimeout(20000);
  context.setDefaultNavigationTimeout(30000);
  page = await context.newPage();
  await page.goto("http://127.0.0.1:3107/admin/datasets");
  await page.waitForURL("**/admin/login");
  await page.getByLabel("Служебен имейл").fill(user.email);
  await page.getByLabel("Парола", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Вход", exact: true }).click();
  await page.getByRole("alert").waitFor();
  await page.waitForFunction(
    () => document.querySelector("form button")?.disabled === false,
  );
  await page.getByLabel("Служебен имейл").fill(user.email);
  await page.getByLabel("Парола", { exact: true }).fill("test-password");
  await page.getByRole("button", { name: "Вход", exact: true }).click();
  await page.waitForURL("**/admin");
  await page.getByRole("heading", { name: "Табло", exact: true }).waitFor();
  await page.goto("http://127.0.0.1:3107/admin/content");
  await page
    .getByLabel("Заглавие над картата", { exact: true })
    .fill("Тестова чернова");
  await page.getByLabel("Причина за промяната").fill("Browser verification");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Изход", exact: true }).click();
  assert.ok(page.url().endsWith("/admin/content"));
  await page
    .getByRole("button", { name: "Запази чернова", exact: true })
    .click();
  await page
    .getByRole("status")
    .filter({ hasText: "Черновата е записана" })
    .waitFor();
  const previewHref = await page
    .locator("a.admin-preview-link")
    .getAttribute("href");
  const preview = await context.newPage();
  await preview.goto(`http://127.0.0.1:3107${previewHref}`);
  await preview
    .getByRole("heading", { name: "Тестова чернова", exact: false })
    .waitFor();
  await preview.goto("http://127.0.0.1:3107/agri-data");
  await preview
    .getByRole("heading", { name: "Къде отглеждаме", exact: false })
    .waitFor();
  assert.equal(
    await preview
      .getByRole("heading", { name: "Тестова чернова", exact: false })
      .count(),
    0,
  );
  await preview.goto("http://127.0.0.1:3107/admin/content");
  const firstRevision = await page
    .locator('input[name="baseRevision"]')
    .inputValue();
  await page
    .getByLabel("Заглавие над картата", { exact: true })
    .fill("Нова чернова");
  await page.getByLabel("Причина за промяната").fill("Newer revision");
  await page
    .getByRole("button", { name: "Запази чернова", exact: true })
    .click();
  await page.waitForFunction(
    (previous) =>
      document.querySelector('input[name="baseRevision"]')?.value !== previous,
    firstRevision,
  );
  await page
    .getByRole("status")
    .filter({ hasText: "Черновата е записана" })
    .waitFor();
  await preview
    .getByLabel("Заглавие над картата", { exact: true })
    .fill("Остаряла чернова");
  await preview.getByLabel("Причина за промяната").fill("Stale editor");
  await preview
    .getByRole("button", { name: "Запази чернова", exact: true })
    .click();
  await preview
    .getByRole("alert")
    .filter({ hasText: "Друг редактор" })
    .waitFor();
  assert.equal(revisions.length, 2);
  await preview.close();
  await page.goto("http://127.0.0.1:3107/admin/themes");
  const beforeThemes = await page
    .locator('input[name="baseRevision"]')
    .inputValue();
  await page.locator('input[name="title:zelenchuci"]').fill("Зеленчуци тест");
  await page.locator('input[name="visible:lozarstvo"]').uncheck();
  await page.locator('select[name="order:zelenchuci"]').selectOption("2");
  await page.locator('select[name="order:ovoshtarstvo"]').selectOption("1");
  await page
    .getByLabel("Причина за промяната")
    .fill("Theme preview verification");
  await page
    .getByRole("button", { name: "Запази чернова", exact: true })
    .click();
  await page.waitForFunction(
    (previous) =>
      document.querySelector('input[name="baseRevision"]')?.value !== previous,
    beforeThemes,
  );
  const themesPreview = await context.newPage();
  await themesPreview.goto(
    `http://127.0.0.1:3107${await page.locator("a.admin-preview-link").getAttribute("href")}`,
  );
  await themesPreview.locator("#temi").waitFor();
  assert.ok(
    (
      await themesPreview.locator("#temi a").first().getAttribute("href")
    ).includes("ovoshtarstvo"),
  );
  assert.equal(
    await themesPreview.locator('#temi a[href*="lozarstvo"]').count(),
    0,
  );
  await themesPreview.close();
  await page.reload();
  assert.equal(
    await page.locator('input[name="title:zelenchuci"]').inputValue(),
    "Зеленчуци тест",
  );
  await page.goto("http://127.0.0.1:3107/admin");
  await page.getByRole("heading", { name: "Табло", exact: true }).waitFor();
  await mkdir(".scratch/atlas-admin/evidence", { recursive: true });
  await page.screenshot({
    path: ".scratch/atlas-admin/evidence/dashboard-desktop.png",
    fullPage: true,
  });
  await page.goto("http://127.0.0.1:3107/admin/datasets?q=2025");
  await page.getByRole("table").waitFor();
  assert.equal(await page.locator("tbody tr").count(), 6);
  role = "editor";
  await page.goto("http://127.0.0.1:3107/admin/users");
  await page.waitForURL("**/admin?denied=1");
  assert.equal(
    await page.locator('.admin-sidebar a[href="/admin/users"]').count(),
    0,
  );
  role = "viewer";
  await page.goto("http://127.0.0.1:3107/admin/content");
  assert.equal(
    await page
      .getByRole("button", { name: "Запази чернова", exact: true })
      .isDisabled(),
    true,
  );
  active = false;
  await page.goto("http://127.0.0.1:3107/admin/datasets");
  await page.waitForURL("**/admin/login?reason=access");
  await page.goto(`http://127.0.0.1:3107${previewHref}`);
  await page.waitForURL("**/admin/login?reason=access");
  active = true;
  role = "owner";
  await page.goto("http://127.0.0.1:3107/admin");
  await page.setViewportSize({ width: 393, height: 851 });
  await page.locator(".admin-mobile-nav summary").click();
  await page.locator('.admin-mobile-nav a[href="/admin/sources"]').click();
  await page.getByRole("heading", { name: "Източници", exact: true }).waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({
    path: ".scratch/atlas-admin/evidence/sources-mobile.png",
    fullPage: true,
  });
  await page.goto("http://127.0.0.1:3107/admin");
  await page.getByRole("heading", { name: "Табло", exact: true }).waitFor();
  await page.screenshot({
    path: ".scratch/atlas-admin/evidence/dashboard-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Изход", exact: true }).click();
  await page.waitForURL("**/admin/login");
  await page.goto("http://127.0.0.1:3107/admin/history");
  await page.waitForURL("**/admin/login");
  await page.goto("http://127.0.0.1:3107/agri-data");
  await page
    .getByRole("heading", { name: "Къде отглеждаме", exact: false })
    .waitFor();
  console.log(
    "Passed browser checks: sign-in/access, saved content drafts, private preview, unchanged public homepage, stale-edit conflict, catalogue, mobile navigation, logout and public atlas. Provider was mocked; live Supabase RLS remains a separate check.",
  );
} catch (error) {
  if (page)
    console.error(
      "Browser state",
      page.url(),
      await page
        .locator("body")
        .innerText()
        .catch(() => "unavailable"),
    );
  console.error("Provider requests", requests);
  console.error(
    "Stored draft titles",
    revisions.map((r) => r.payload.document.headline),
  );
  if (browser)
    for (const context of browser.contexts())
      for (const openPage of context.pages()) {
        console.error(
          "Open page",
          openPage.url(),
          await openPage
            .locator("body")
            .innerText()
            .catch(() => "unavailable"),
        );
      }
  console.error(logs.slice(-6000));
  throw error;
} finally {
  await browser?.close();
  if (process.platform === "win32") {
    const cleanup = spawn("taskkill", ["/PID", String(app.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    await once(cleanup, "exit");
  } else app.kill();
  provider.closeAllConnections();
  provider.close();
}
