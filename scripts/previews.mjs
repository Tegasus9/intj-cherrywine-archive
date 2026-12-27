// 可选的展示图刷新工具，独立于无依赖的 node build.mjs。
// 需要 Playwright 和 Chromium，使用本机 Edge 可传入 --edge。
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch(process.argv.includes("--edge") ? { channel: "msedge" } : {});
const captures = new Map();

async function ready(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(img => img.offsetWidth > 0).map(img => img.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "页面横向溢出");
}

async function take(page, file) {
  await ready(page);
  assert.equal(await page.locator(".revelation").count(), 0, "截图中不得出现剧透");
  captures.set(file, await page.screenshot({ animations: "disabled" }));
}

async function captureGallery(lang) {
  const suffix = lang === "zh" ? "" : "-" + lang;
  const page = await browser.newPage({
    offline: true, reducedMotion: "reduce", locale: lang, viewport: { width: 1440, height: 1050 }
  });
  try {
    const url = new URL("../index.html", import.meta.url);
    url.searchParams.set("lang", lang);
    await page.goto(url.href);
    assert((await page.locator("html").getAttribute("lang")).startsWith(lang));
    assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
    assert.equal(await page.locator("#track button[aria-pressed=true]").count(), 1);
    // 按各语言的首排卡片高度裁切，底部留白小于行距，避免露出下一排顶线。
    for (const [name, width, margin] of [["preview", 1440, 26], ["mobile", 390, 14]]) {
      await page.setViewportSize({width, height: 1050});
      await ready(page);
      if (name === "preview") {
        assert(await page.locator("#query").evaluate(input => {
          const ctx = document.createElement("canvas").getContext("2d");
          ctx.font = getComputedStyle(input, "::placeholder").font;
          return ctx.measureText(input.placeholder).width <= input.clientWidth;
        }), "搜索提示被截断");
      }
      const bottom = await page.locator(".card").first().evaluate(el => el.getBoundingClientRect().bottom);
      await page.setViewportSize({width, height: Math.ceil(bottom) + margin});
      await take(page, name + suffix + ".png");
    }
    await page.setViewportSize({width: 1280, height: 820});
    await page.locator("#theme-toggle").click();
    await page.locator("#feature-open").click();
    await page.locator('.profile-tabs [data-panel="episodes"]').click();
    await page.locator(".episode-list .reveal").first().waitFor();
    await page.mouse.move(0, 0);
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    assert(page.url().endsWith("#profile/homura/episodes"));
    assert.equal(await page.locator("#profile .motif").count(), 2);
    assert.equal(await page.locator(".mark-episode[aria-pressed=true]").count(), 0);
    await take(page, "timeline" + suffix + ".png");
  } finally {
    await page.close();
  }
}

try {
  for (const lang of ["zh", "en", "ja"]) await captureGallery(lang);
  for (const [file, png] of captures) {
    writeFileSync(new URL("../dist/" + file, import.meta.url), png);
    console.log(file, png.readUInt32BE(16), "×", png.readUInt32BE(20));
  }
} finally {
  await browser.close();
}
