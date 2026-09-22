export default async function run(page, ui) {
  const result = { steps: [] };

  // Log in through the real UI so the admin routes are reachable.
  await page.goto("http://localhost:5199/login", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);

  const email = page.getByPlaceholder("Email");
  const pass = page.getByPlaceholder("Password");
  await email.fill("skeshkumar918@gmail.com");
  await pass.fill("Admin@123");
  await page.getByRole("button", { name: /^Login$/ }).click();
  await page.waitForTimeout(2500);

  result.steps.push({ afterLogin: page.url() });

  // Walk the admin routes and count the classes we introduced.
  const routes = [
    "/admin",
    "/admin/projects",
    "/admin/skills",
    "/admin/experience",
    "/admin/certificates",
    "/admin/links",
    "/admin/files",
    "/admin/notes",
    "/admin/resume",
    "/admin/profile",
    "/admin/content",
    "/admin/documents",
  ];

  const seen = [];
  for (const r of routes) {
    const errors = [];
    const onErr = (e) => errors.push(String(e));
    page.on("pageerror", onErr);

    // `networkidle` never settles on the notes/documents screens (they stream
    // PDF previews), so wait for the DOM and then give React a beat to mount.
    await page.goto(`http://localhost:5199${r}`, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });
    await page.waitForTimeout(1800);

    const info = await page.evaluate(() => ({
      panel: document.querySelectorAll(".panel-vivid").length,
      stat: document.querySelectorAll(".stat-vivid").length,
      icon: document.querySelectorAll(".icon-vivid").length,
      input: document.querySelectorAll(".input-vivid").length,
      row: document.querySelectorAll(".row-vivid").length,
      btn: document.querySelectorAll(".btn-primary-vivid").length,
      iconAction: document.querySelectorAll(".icon-action").length,
      // Any element still using the old flat hover would mean a missed spot
      heading:
        document.querySelector("h1")?.textContent?.trim().slice(0, 34) ?? null,
      bodyChars: document.body.innerText.length,
    }));

    page.off("pageerror", onErr);
    seen.push({ route: r, ...info, errors });
  }

  result.routes = seen;
  result.totalErrors = seen.reduce((n, s) => n + s.errors.length, 0);
  return result;
}
