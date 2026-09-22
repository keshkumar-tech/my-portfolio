export default async function run(page, ui) {
  // Log in
  await page.goto("http://localhost:5199/login", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  await page.getByPlaceholder("Email").fill("skeshkumar918@gmail.com");
  await page.getByPlaceholder("Password").fill("Admin@123");
  await page.getByRole("button", { name: /^Login$/ }).click();
  await page.waitForTimeout(3000);

  // Projects page: pagination + the "New Project" CTA + card grid
  await page.goto("http://localhost:5199/admin/projects", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(2500);

  const projectsPage = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Pagination"]');
    return {
      pagerPresent: !!nav,
      numberedButtons: nav ? nav.querySelectorAll('button[aria-current], nav button').length : 0,
      pagerText: nav ? nav.innerText.replace(/\s+/g, " ").slice(0, 90) : null,
      newProjectBtn: !!document.querySelector(".btn-primary-vivid"),
      panels: document.querySelectorAll(".panel-vivid").length,
      iconActions: document.querySelectorAll(".icon-action").length,
    };
  });

  // Open the New Project modal to check the modal + inputs styling
  const newBtn = page.getByRole("button", { name: /New Project/i }).first();
  let modal = { opened: false };
  if (await newBtn.count()) {
    await newBtn.click();
    await page.waitForTimeout(1000);
    modal = await page.evaluate(() => ({
      opened: !!document.querySelector(".modal-vivid"),
      scrim: !!document.querySelector(".scrim-in"),
      inputs: document.querySelectorAll(".input-vivid").length,
      saveBtn:
        !!document.querySelector(".modal-vivid .btn-primary-vivid") ||
        !!document.querySelector(".btn-primary-vivid"),
    }));
  }

  return { projectsPage, modal };
}
