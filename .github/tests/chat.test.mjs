// 本地运行（需 Chrome）：npm ci --prefix .github/tests && node --test .github/tests/chat.test.mjs
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = new URL("../../", import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const scenario = json("data/scenarios/legacy_code.json");
const event = json("data/events/lc_002_freeze_delete.json");
const messages = [scenario.intro, ...event.chat.map((m) => m.text)];

let browser;
before(async () => { browser = await chromium.launch({ channel: "chrome" }); });
after(async () => { await browser?.close(); });

// 从大厅进入真实子页面。根目录没有单独的游戏页，复用子页面对照两份引擎。
async function openGame(page, engine, title) {
  const origin = "https://game.invalid";
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    let path = url.pathname.slice(1);
    if (path.endsWith("/") || !path) path += "index.html";
    if (path !== "index.html" && !/^agent-life\/(index\.html|rules\.js|engine\.js|icon\.svg|data\/[\w/-]+\.json)$/.test(path)) {
      return route.abort();
    }
    if (path === "agent-life/engine.js") path = engine;
    await route.fulfill({ path: fileURLToPath(new URL(path, root)) });
  });
  await page.addInitScript(() => { Math.random = () => 0; }); // 固定首轮事件
  await page.goto(origin);
  await page.locator('a[href="/agent-life/"]').click();
  await page.getByRole("button").filter({ hasText: title }).click();
}

for (const engine of ["agent-life/engine.js", "engine.js"]) {
  for (const width of [1280, 375]) {
    for (const skip of [false, true]) {
      test(`${engine} · ${width}px · ${skip ? "点击快进" : "逐字播放"}`, async (t) => {
        const page = await browser.newPage({ viewport: { width, height: 812 } });
        t.after(() => page.close());
        const errors = [];
        page.on("pageerror", (err) => errors.push(err.message));
        await openGame(page, engine, scenario.title);
        if (skip) await page.locator("#chat .title-row").click();
        await page.locator("#choices .choice").first().waitFor();

        const chat = page.locator("#chat");
        const stray = await chat.evaluate((el) => [...el.childNodes]
          .filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim())
          .map((n) => n.textContent));
        assert.deepEqual(stray, [], "聊天区不应有游离文本节点");
        assert.equal(await chat.locator(":scope > .msg").count(), messages.length);
        assert.deepEqual(await chat.locator(".msg .bubble > span").allTextContents(), messages);
        assert.equal(await chat.locator(".msg-text").count(), skip ? 1 : messages.length);
        assert.equal(await chat.locator(".cursor").count(), 0);
        assert.deepEqual(errors, []);
      });
    }
  }
}

test("320px 触屏快进后能点选、继续，下一回合恢复逐字播放", async (t) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true,
  });
  t.after(() => page.close());
  await openGame(page, "agent-life/engine.js", json("data/scenarios/vibe_coding.json").title);
  await page.locator("#chat .title-row").tap();
  await page.locator("#choices .choice:not(.probe)").first().tap();
  await page.locator(".continue-btn").tap();
  await page.locator("#choices .choice").first().waitFor();
  assert.match(await page.locator("#turn").textContent(), /第 2\//);
  const rows = await page.locator("#chat .msg").count();
  assert.ok(rows > 0);
  assert.equal(await page.locator("#chat .msg-text").count(), rows);
});
