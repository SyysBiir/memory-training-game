const { chromium } = require("playwright-core");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve("dist");
const server = http.createServer((req, res) => {
  const file = path.resolve(
    root,
    "." +
      new URL(req.url, "http://localhost").pathname.replace(
        /^\/$/,
        "/index.html",
      ),
  );
  if (
    !file.startsWith(root + path.sep) ||
    !fs.existsSync(file) ||
    !fs.statSync(file).isFile()
  ) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    "content-type",
    {
      ".js": "text/javascript",
      ".wav": "audio/wav",
      ".html": "text/html",
      ".css": "text/css",
    }[path.extname(file)] || "application/octet-stream",
  );
  fs.createReadStream(file).pipe(res);
});
async function run() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 200));
    });
    page.setDefaultTimeout(6000);
    const click = (text) =>
      page.getByText(text, { exact: true }).first().click();
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await page.goto(
      process.argv.includes("--portable")
        ? require("node:url").pathToFileURL(
            path.resolve("web-build/index.html"),
          ).href
        : "http://127.0.0.1:" + server.address().port,
    );
    try {
      await page.getByText("Memory Training", { exact: true }).waitFor();
      await page.waitForTimeout(300);
      await page.screenshot({ path: "dist/home.png" });
      await button("Настройки");
      for (let i = 0; i < 9; i++) await button("Раунды −");
      await click("Готово");
      await click("Начать");
      await click("Средне  ·  5");
      await page.getByText("Запомните", { exact: true }).waitFor();
      const nums = (await page.locator("body").innerText())
        .split("Запомните")
        .pop()
        .match(/\d/g)
        .map(Number);
      assert.equal(nums.length, 5);
      await page.getByText("Сложите соседние числа", { exact: true }).waitFor();
      await page.screenshot({ path: "dist/play.png" });
      assert.ok((await page.getByRole("button",{name:"1",exact:true}).boundingBox()).width >= 48);
      for (let i = 1; i < nums.length; i++) {
        const answer = String(nums[i] + nums[i - 1]);
        if (i % 2) for (const digit of answer) await button(digit);
        else await page.keyboard.type(answer);
      }
      await click("Далее");
      await page.getByText("4 / 4 верно", { exact: true }).waitFor();
      await page.waitForTimeout(300);
      await page.reload();
      await click("Прогресс");
      await page.getByText("Без ошибок", { exact: true }).waitFor();
      await click("Классика");
      await page.getByText("4 / 4 верно", { exact: true }).waitFor();
      assert.deepEqual(errors, []);
      console.log("Browser OK");
    } catch (e) {
      console.error(await page.locator("body").innerText());
      throw e;
    }
  } finally {
    await browser.close();
  }
}
server.listen(0, "127.0.0.1", () =>
  run()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => server.close()),
);
