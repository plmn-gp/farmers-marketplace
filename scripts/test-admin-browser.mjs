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
    res.setHeader("content-range", "0-0/0");
    return res.end("[]");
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
  await page.waitForFunction(() => document.querySelector("form button")?.disabled === false);
  await page.getByLabel("Служебен имейл").fill(user.email);
  await page.getByLabel("Парола", { exact: true }).fill("test-password");
  await page.getByRole("button", { name: "Вход", exact: true }).click();
  await page.waitForURL("**/admin");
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
  active = false;
  await page.goto("http://127.0.0.1:3107/admin/datasets");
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
    "Passed browser checks: signed-out redirect, invalid login, dashboard, catalogue filter, role denial, inactive membership, mobile navigation/overflow, logout and public atlas. Provider was mocked; live Supabase RLS remains a separate check.",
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
