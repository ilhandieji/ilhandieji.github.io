// Run against the local Pages artifact served by npm run preview.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
const { repos } = JSON.parse(await readFile("dist/assets/data/repos.json"));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const base = "http://127.0.0.1:8247";
const errors = [];
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.route("https://**", (route) => route.abort());
  const go = (path) => page.goto(base + path);
  for (const path of [
    "/",
    "/fa/",
    "/projects/?project=everyclinic",
    "/fa/projects/?project=f1lab",
    "/pipboy/",
    "/fa/pipboy/",
  ]) {
    await go(path);
    if (path.includes("project"))
      await page.waitForSelector("details[open] .readme");
    if (path.includes("pipboy"))
      await page.waitForSelector(".figure .avatar:not([hidden])");
    for (const width of [320, 390, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({
        width,
        height: width === 1280 ? 720 : width < 700 ? 844 : 900,
      });
      const issues = await page.evaluate(async () => {
        await document.fonts.ready;
        const box = (s) => document.querySelector(s)?.getBoundingClientRect();
        const problems = [];
        if (document.documentElement.scrollWidth > innerWidth)
          problems.push("overflow");
        if (box(".avatar")?.height && box(".avatar").bottom > box("h1").top)
          problems.push("avatar collision");
        if (
          box(".hero") &&
          box(".stage").top < box(".hero").bottom - 4 &&
          innerWidth <= 800
        )
          problems.push("model");
        return problems;
      });
      assert.deepEqual(issues, [], path + " at " + width);
    }
  }
  await go("/");
  await page.keyboard.press("Control+k");
  await page.fill("dialog input", "fallout");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/pipboy/");
  await go("/#data/quests");
  await page.waitForURL("**/pipboy/#data/quests");
  await go("/fa/");
  await page.keyboard.press("Control+k");
  await page.fill("dialog input", "F1Lab");
  await page.keyboard.press("Enter");
  await page.waitForSelector('[data-id="f1lab"][open]');
  await page.click("[data-id=everyclinic] > summary");
  assert.equal(await page.locator("#list > details[open]").count(), 1);
  await page.goBack();
  await page.waitForSelector('[data-id="f1lab"][open]');
  await page.fill(".filters input", "relay");
  assert.equal(await page.locator("#list>details:visible").count(), 1);
  await page.fill(".filters input", "");
  await page.selectOption(".filters select:last-child", "true");
  assert.equal(
    await page.locator("#list>details:visible").count(),
    repos.filter((r) => r.archived).length,
  );
  const nojs = await browser.newPage({ javaScriptEnabled: false });
  await nojs.goto(base + "/");
  assert.ok(await nojs.locator("h1").isVisible());
  assert.equal(await nojs.locator(".feature").count(), 3);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto(base + "/");
  await page.waitForSelector(".rendered");
  await page.waitForTimeout(1100);
  await page.evaluate(() => window.scrollTo({ top: 840, behavior: "instant" }));
  await page.waitForTimeout(800);
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await page.waitForSelector(".signature.rendered");
  await page.waitForTimeout(900);
  await page.locator(".feature").first().click();
  await page.waitForSelector("[data-id=everyclinic][open]");
  await page.waitForTimeout(600);
  await page.locator('a[href="#everyclinic-architecture"]').first().click();
  await page.waitForURL("**#everyclinic-architecture");
  await page.waitForFunction(() => {
    const top = document.getElementById("everyclinic-architecture").getBoundingClientRect().top;
    return top >= 0 && top < 220;
  });
  await page.goBack();
  await page.goto(base + "/");
  await page.locator("#motion").click();
  assert.ok(
    await page
      .locator("html")
      .evaluate((el) => el.classList.contains("reduce")),
  );
  await page.reload();
  assert.ok(
    await page
      .locator("html")
      .evaluate((el) => el.classList.contains("reduce")),
  );
  await page.route("**/*.obj", (r) => r.abort());
  await page.reload();
  await page.waitForTimeout(300);
  assert.ok(await page.locator(".stage img").isVisible());
  await page.route("**/projects/", async (r) => {
    const response = await r.fetch();
    await r.fulfill({
      response,
      body: (await response.text()).replace(
        /"generatedAt":"[^"]+"/,
        '"generatedAt":"2021-01-01"',
      ),
    });
  });
  let count = 0;
  await page.route("**/users/*/repos?*", async (r) => {
    count++;
    await r.fulfill({
      json: [
        {
          name: "Latest",
          owner: { login: "ilhandieji" },
          private: false,
          language: "CSS",
          pushed_at: "2026-10-12T00:00:00Z",
          html_url: "https://github.com/ilhandieji/Latest",
          default_branch: "main",
        },
      ],
    });
  });
  await page.route("**/Latest/readme", (r) =>
    r.fulfill({
      body: '<p>New documentation</p><script>window.pwned=1</script><img src="docs/image.png" onerror="evil"><a href="javascript:test()">unsafe</a>',
    }),
  );
  await page.goto(base + "/projects/");
  await page.locator("[data-id=latest] summary").click();
  await page.waitForSelector(".readme p");
  assert.equal(
    await page.locator(".readme script,.readme [onerror],.readme a").count(),
    0,
  );
  await page.goto(base + "/projects/");
  await page.waitForSelector("[data-id=latest]");
  assert.equal(count, 1);
  await page.evaluate(() => localStorage.clear());
  await page.route("**/users/*/repos?*", async (r) =>
    r.fulfill({ status: 429 }),
  );
  await page.reload();
  await page.waitForSelector("[data-id=everyclinic]");
  assert.equal(await page.locator("#list>details").count(), repos.length);
  assert.deepEqual(errors, []);
  console.log(
    "Passed: seven viewport widths, both locales, navigation, motion, archive, API failures and fallbacks",
  );
} finally {
  await browser.close();
}
