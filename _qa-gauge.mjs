export default async function run(page, ui) {
  await page.goto("http://localhost:5199/login", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(900);
  await page.getByPlaceholder("Email").fill("skeshkumar918@gmail.com");
  await page.getByPlaceholder("Password").fill("Admin@123");
  await page.getByRole("button", { name: /^Login$/ }).click();
  await page.waitForTimeout(3000);

  // Assert the "completed" label really sits inside the gauge ring now.
  return page.evaluate(() => {
    const label = [...document.querySelectorAll("span")].find(
      (s) =>
        s.textContent.trim() === "completed" &&
        s.className.includes("font-mono"),
    );
    const svg = document.querySelector(".recharts-surface");
    if (!label || !svg) return { found: false };
    const l = label.getBoundingClientRect();
    const r = svg.getBoundingClientRect();
    const centered =
      l.left >= r.left &&
      l.right <= r.right &&
      l.top >= r.top &&
      l.bottom <= r.bottom;
    return {
      found: true,
      labelRect: { l: Math.round(l.left), r: Math.round(l.right) },
      ringRect: { l: Math.round(r.left), r: Math.round(r.right) },
      // true means the text is fully inside the ring's box, not spilling out
      insideRing: centered,
      overlayDisplay: getComputedStyle(label.parentElement).display,
      overlayJustify: getComputedStyle(label.parentElement).justifyContent,
    };
  });
}
