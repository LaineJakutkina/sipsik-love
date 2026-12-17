// Снимки демо на iPhone-размере: вкладки, режимы тамагочи и шторки
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const BASE = "http://localhost:8080/";
mkdirSync("shots", { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  locale: "ru-RU",
  isMobile: true,
  hasTouch: true,
});
const page = await ctx.newPage();
const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name, full = true) => {
  await wait(1200);
  await page.screenshot({ path: `shots/${name}.png`, fullPage: full });
  console.log("shot", name);
};
const tap = async (text) => {
  try {
    await page.getByText(text, { exact: false }).first().click({ timeout: 3000 });
    return true;
  } catch {
    console.log("no", text);
    return false;
  }
};

await page.goto(BASE);
await page.waitForTimeout(900);
await page.screenshot({ path: "shots/00-splash-a.png" });
await page.waitForTimeout(700);
await page.screenshot({ path: "shots/00-splash-b.png" });
await wait(3500);
await tap("Пропустить");
await shot("00-start", false);

for (const [name, route] of [
  ["01-us", "#/"],
  ["02-plans", "#/plans"],
  ["03-home", "#/home"],
  ["04-games", "#/games"],
  ["05-shop", "#/shop"],
]) {
  await page.goto(BASE + route);
  await wait(2500);
  await shot(name);
}

await page.goto(BASE + "#/");
await wait(2000);
if (await tap("Понятно")) await shot("01-us-after-tips");
if (await tap("Задания дня")) await shot("01-us-tile-tasks", false);
await page.keyboard.press("Escape");
await wait(500);
if (await tap("Настроение")) await shot("01-us-tile-mood", false);
await page.keyboard.press("Escape");
await wait(500);
for (const seg of ["Воспоминания", "Спасибо"]) {
  if (await tap(seg)) await shot(`01-us-${seg === "Спасибо" ? "thanks" : "mem"}`);
}

await page.goto(BASE + "#/games");
await wait(2500);
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await shot("04-games-bottom", false);
await page.evaluate(() => window.scrollTo(0, 0));
if (await tap("Покормить")) await shot("04-games-feed", false);
if (await tap("Поиграть")) await shot("04-games-play", false);
if (await tap("Помыть")) await shot("04-games-wash", false);
await tap("Хватит");
if (await tap("Достижения")) await shot("04-games-achievements", false);
await page.keyboard.press("Escape");
await wait(600);
if (await tap("Комната")) await shot("04-games-room", false);
await page.keyboard.press("Escape");

await page.goto(BASE + "#/");
await wait(2500);
if (await tap("Смотреть")) {
  await shot("06-recap-1", false);
  for (let i = 2; i <= 4; i++) {
    await tap("Дальше");
    await shot(`06-recap-${i}`, false);
  }
}
await page.keyboard.press("Escape");
await page.goto(BASE + "#/plans");
await wait(2000);
for (const seg of ["Места", "Желания"]) if (await tap(seg)) await shot(`02-plans-${seg}`);

await page.goto(BASE + "#/");
await wait(2000);
await tap("Сброс");
await wait(800);
if (await tap("С нуля")) {
  await wait(2500);
  await shot("07-blank-start", false);
}
await browser.close();
