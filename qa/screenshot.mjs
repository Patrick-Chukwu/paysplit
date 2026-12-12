/**
 * Screenshots every screen at the viewport widths the design exports use, so
 * they can be compared side by side with the frames in design/.
 *
 * Run against a production server (`pnpm build && pnpm start`):
 *   npx -y -p playwright@1 -c "node qa/screenshot.mjs"
 *   npx -y -p playwright@1 -c "node qa/screenshot.mjs sign-in dashboard"   (only shots whose name matches)
 *
 * Uses the installed Google Chrome, so Playwright does not need to download a browser.
 * Signed-in shots log in through /sign-in with TEST_USER_EMAIL and TEST_USER_PASSWORD
 * from .env.local. The values are never printed.
 */
import { readFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const outDir = join(here, "shots");
const authFile = join(here, ".auth-state.json");
const baseUrl = process.env.QA_BASE_URL ?? "http://localhost:3000";

/** npx puts the playwright package's .bin on PATH; resolve the package from there. */
function loadPlaywright() {
  const binDir = (process.env.PATH ?? "").split(":").find((p) => existsSync(join(p, "playwright")) && p.endsWith(".bin"));
  if (!binDir) throw new Error("Run through `npx -p playwright` so the package is on PATH.");
  return createRequire(join(binDir, "..", "noop.js"))("playwright");
}

function readEnvLocal() {
  const env = {};
  for (const line of readFileSync(join(root, ".env.local"), "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

/** Viewports taken from the design exports: desktop frames are 1440 wide, mobile frames 390x844. */
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

/**
 * One entry per screen and state. `auth` shots run in the signed-in context.
 * `before` runs after load and before the screenshot, for opening dialogs and similar.
 */
const SHOTS = [
  { name: "landing", path: "/", auth: false },
  { name: "sign-in", path: "/sign-in", auth: false },
  { name: "sign-up", path: "/sign-up", auth: false },
  { name: "forgot-password", path: "/forgot-password", auth: false },
  { name: "dashboard", path: "/dashboard", auth: true },
  { name: "split-rules", path: "/split-rules", auth: true },
  { name: "split-rules-new", path: "/split-rules/new", auth: true },
  { name: "destinations-wallets", path: "/destinations", auth: true },
  { name: "destinations-beneficiaries", path: "/destinations?tab=beneficiaries", auth: true },
  {
    name: "wallet-create-dialog",
    path: "/destinations",
    auth: true,
    before: async (page) => {
      await page.getByRole("button", { name: /create wallet/i }).first().click();
      await page.getByRole("dialog").waitFor();
    },
  },
  {
    name: "wallet-detail",
    path: "/destinations",
    auth: true,
    before: async (page) => {
      const link = page.locator('a[href^="/destinations/wallets/"]').first();
      await link.waitFor({ timeout: 10000 });
      await link.click();
      await page.waitForURL(/\/destinations\/wallets\//);
      await page.waitForLoadState("networkidle");
    },
  },
  { name: "transactions", path: "/transactions", auth: true },
  { name: "settings", path: "/settings", auth: true },
  { name: "settings-profile", path: "/settings/profile", auth: true },
  { name: "settings-security", path: "/settings/security", auth: true },
  { name: "settings-notifications", path: "/settings/notifications", auth: true },
  { name: "settings-salary-account", path: "/settings/salary-account", auth: true },
  { name: "notifications", path: "/notifications", auth: true },
  { name: "onboarding", path: "/onboarding", auth: true },
];

async function signIn(browser, env) {
  if (!env.TEST_USER_EMAIL || !env.TEST_USER_PASSWORD) {
    throw new Error("TEST_USER_EMAIL and TEST_USER_PASSWORD must be set in .env.local.");
  }
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/sign-in`);
  await page.getByLabel("Email").fill(env.TEST_USER_EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(env.TEST_USER_PASSWORD);
  await page.getByRole("button", { name: /^log ?in$/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-in"), { timeout: 30000 });
  await context.storageState({ path: authFile });
  await context.close();
}

async function main() {
  const filters = process.argv.slice(2);
  const shots = filters.length ? SHOTS.filter((s) => filters.some((f) => s.name.includes(f))) : SHOTS;
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ channel: "chrome" });
  mkdirSync(outDir, { recursive: true });

  if (shots.some((s) => s.auth)) await signIn(browser, readEnvLocal());

  for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
    const contexts = {
      anon: await browser.newContext({ viewport, deviceScaleFactor: 1 }),
      auth: await browser.newContext({ viewport, deviceScaleFactor: 1, storageState: existsSync(authFile) ? authFile : undefined }),
    };
    for (const shot of shots) {
      const page = await contexts[shot.auth ? "auth" : "anon"].newPage();
      const file = join(outDir, `${shot.name}--${vpName}.png`);
      try {
        await page.goto(`${baseUrl}${shot.path}`, { waitUntil: "networkidle" });
        if (shot.before) await shot.before(page);
        // Let skeletons resolve and fonts settle before capturing.
        await page.waitForFunction(() => !document.querySelector('[data-slot="skeleton"]'), null, { timeout: 15000 }).catch(() => {});
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(600);
        await page.screenshot({ path: file, fullPage: true, animations: "disabled" });
        console.log(`ok   ${shot.name}--${vpName}  ${page.url().replace(baseUrl, "")}`);
      } catch (error) {
        console.log(`fail ${shot.name}--${vpName}: ${error.message.split("\n")[0]}`);
      } finally {
        await page.close();
      }
    }
    await contexts.anon.close();
    await contexts.auth.close();
  }
  await browser.close();
}

await main();
