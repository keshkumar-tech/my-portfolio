export default async function run(page, ui) {
  // Log in
  await page.goto("http://localhost:5199/login", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(900);
  await page.getByPlaceholder("Email").fill("skeshkumar918@gmail.com");
  await page.getByPlaceholder("Password").fill("Admin@123");
  await page.getByRole("button", { name: /^Login$/ }).click();
  await page.waitForTimeout(2500);

  // The notes screen pulls in react-pdf, so give its lazy chunk real time.
  await page.goto("http://localhost:5199/admin/notes", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(6000);

  return page.evaluate(() => ({
    heading: document.querySelector("h1")?.textContent?.trim() ?? null,
    panel: document.querySelectorAll(".panel-vivid").length,
    iconAction: document.querySelectorAll(".icon-action").length,
    btn: document.querySelectorAll(".btn-primary-vivid").length,
    anyContent: document.body.innerText.slice(0, 300),
  }));
}
