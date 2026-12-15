const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
  await p.goto("http://localhost:3170/", { waitUntil: "networkidle" });
  await p.waitForTimeout(700);
  const dots = await p.evaluate(() => document.querySelectorAll("[class*=dot]").length);
  await p.click("[aria-label='Gallery']");
  await p.waitForTimeout(900);
  await p.screenshot({ path: "C:\\Users\\Xenti\\AppData\\Local\\Temp\\opencode\\Q1.png" });
  await p.click("[aria-label='Index']");
  await p.waitForTimeout(900);
  await p.screenshot({ path: "C:\\Users\\Xenti\\AppData\\Local\\Temp\\opencode\\Q2.png" });
  console.log("slides " + dots);
  await b.close();
})();
