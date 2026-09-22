export default async function run(page, ui) {
  const mode = process.env.QA_MODE || "dark";
  await page.goto("http://localhost:5199/login", {
    waitUntil: "domcontentloaded",
  });
  await page.evaluate((m) => localStorage.setItem("theme", m), mode);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);

  await page.getByPlaceholder("Email").fill("skeshkumar918@gmail.com");
  await page.getByPlaceholder("Password").fill("Admin@123");
  await page.getByRole("button", { name: /^Login$/ }).click();
  await page.waitForTimeout(3000);

  // Scroll the dashboard so every Reveal-style animation has settled.
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < Math.min(h, 2200); y += 400) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(120);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(900);

  return page.evaluate(() => ({
    theme: document.documentElement.classList.contains("dark")
      ? "dark"
      : "light",
    url: location.pathname,
    statCards: document.querySelectorAll(".stat-vivid").length,
    panels: document.querySelectorAll(".panel-vivid").length,
  }));
}
